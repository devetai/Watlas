import assert from "node:assert/strict";
import { test } from "node:test";
import { packStyles, shortenProperties } from "../../apps/web/pack-styles.mjs";
import { addPreloads, shareLoader, staticImports } from "../../apps/web/preload-islands.mjs";

test("finds static imports of minified chunks and leaves dynamic ones alone", () => {
  assert.deepEqual(staticImports('import{t as e}from"./a.X1.js";import"./b.js";/* empty css */import{a}from"./after.js";export{x}from"./c-d.js";const l=()=>import("./lazy.js");'),
    ["a.X1.js", "b.js", "after.js", "c-d.js"]);
});

test("preloads every script an island needs once, and nothing on a page without islands", () => {
  const graph = { "w.js": ["r.js"], "client.js": ["r.js", "dom.js"], "r.js": [], "dom.js": ["r.js"] };
  const page = '<head></head><astro-island component-url="/_astro/w.js" renderer-url="/_astro/client.js"></astro-island>';
  assert.equal(addPreloads(page, name => graph[name]),
    page.replace("</head>", `${["client.js", "dom.js", "r.js", "w.js"].map(name => `<link rel="modulepreload" href="/_astro/${name}">`).join("")}</head>`));
  assert.equal(addPreloads("<head></head>", () => []), "<head></head>");
});

test("takes the island loader out of every page into one file, and stops when Astro changes it", () => {
  const code = "(function(){customElements.get(`astro-island`)||customElements.define(`astro-island`,o)})();";
  const files = new Map();
  const page = `<script>theme()</script><script>${code}</script><astro-island></astro-island>`;
  const [first, second] = [shareLoader(page, files), shareLoader(page, files)];
  assert.equal(first, second);
  assert.match(first, /^<script>theme\(\)<\/script><script defer fetchpriority="high" src="\/_astro\/island\.[\w-]{8}\.js"><\/script><astro-island>/);
  assert.deepEqual([...files.values()], [code]);
  assert.equal(shareLoader("<script>theme()</script>", files), "<script>theme()</script>");
  assert.throws(() => shareLoader("<script>other()</script><astro-island></astro-island>", files), /looks different/);
});

const sheet = name => `<link rel="stylesheet" href="/_astro/${name}">`;
const styles = { "Page.a.css": "p{}", "Shell.b.css": "s{}", "home.c.css": "h{}", "list.d.css": "l{}", "crumb.e.css": "c{}", "old.f.css": "o{}", "save.g.css": "v{}" };

test("packs the style sheets of an area into one, the frame first, and loses no rule", () => {
  const pages = new Map(Object.entries({
    "index.html": ["home.c.css", "Page.a.css"],
    "vi/collections/index.html": ["Page.a.css", "list.d.css"],
    "vi\\collections\\x\\index.html": ["crumb.e.css", "Page.a.css", "list.d.css"],
    "vi/about/index.html": ["Shell.b.css"],
    "vi/workflows/x/index.html": ["save.g.css", "old.f.css", "Shell.b.css"],
    "404.html": ["Shell.b.css"]
  }).map(([path, names]) => [path, `<head>${names.map(sheet).join("")}</head>`]));
  const packed = packStyles(pages, new Map(Object.entries(styles)));
  const css = path => [...packed.pages.get(path).matchAll(/href="\/_astro\/([^"]+)"/g)].map(([, name]) => packed.sheets.get(name));
  assert.deepEqual(css("index.html"), ["p{}h{}"]);
  assert.deepEqual(css("vi/collections/index.html"), ["p{}", "c{}l{}"], "each page has the whole sheet of its area");
  assert.deepEqual(css("vi\\collections\\x\\index.html"), ["p{}", "c{}l{}"]);
  assert.deepEqual(css("vi/workflows/x/index.html"), ["v{}o{}", "s{}"], "an old page keeps its order");
  assert.deepEqual(css("404.html"), ["s{}"]);
  assert.equal(packed.sheets.size, 5);
});

test("keeps the order that each page of an area had; when two disagree, the first decides", () => {
  const pack = (...orders) => packStyles(new Map(orders.map((names, i) => [`vi/x/${i}/index.html`, ["Page.a.css", ...names].map(sheet).join("")])), new Map(Object.entries(styles)));
  const packed = pack(["list.d.css"], ["crumb.e.css", "list.d.css"]);
  assert.deepEqual([...packed.sheets.values()], ["p{}", "c{}l{}"]);
  assert.deepEqual([...pack(["list.d.css", "crumb.e.css"], ["crumb.e.css", "list.d.css"]).sheets.values()], ["p{}", "l{}c{}"]);
});

test("stops when a page has no frame, two frames or a missing style sheet", () => {
  const pack = (...names) => () => packStyles(new Map([["vi/x/index.html", names.map(sheet).join("")]]), new Map(Object.entries(styles)));
  assert.throws(pack("list.d.css"), /exactly one frame/);
  assert.throws(pack("Page.a.css", "Shell.b.css"), /exactly one frame/);
  assert.throws(pack("Page.a.css", "gone.css"), /Missing style sheet/);
});

test("shortens custom properties the same way everywhere and leaves those that scripts and pages know", () => {
  const css = new Map([["a.css", ":root{--ground:#fff;--ink:#000}.a--ground{color:var(--ink);background:var(--ground)}"], ["b.css", ".b{--gap:1px;margin:var(--gap,var(--ground))}"]]);
  const short = shortenProperties(css, ['style.setProperty("--ink",x)', "i--;j--"]);
  assert.equal(short.get("a.css"), ":root{--a:#fff;--ink:#000}.a--ground{color:var(--ink);background:var(--a)}");
  assert.equal(short.get("b.css"), ".b{--b:1px;margin:var(--b,var(--a))}");
  assert.throws(() => shortenProperties(css, ["set(`--$" + "{name}`)"]), /puts the name/);
  const parts = new Map([["c.css", `.c{--route:1;--route-ai:2;--routes:3;color:var(--route-ai);content:"--routes"}`]]);
  for (const script of ['set("--route-"+id)', "set(`--route-$" + "{id}`)", '["--route",id].join("-")'])
    assert.equal(shortenProperties(parts, [script]).get("c.css"), `.c{--route:1;--route-ai:2;--a:3;color:var(--route-ai);content:"--routes"}`);
});
