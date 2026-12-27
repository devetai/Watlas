import assert from "node:assert/strict";
import { test } from "node:test";
import { addPreloads, staticImports } from "../../apps/web/preload-islands.mjs";

test("finds static imports of minified chunks and leaves dynamic ones alone", () => {
  assert.deepEqual(staticImports('import{t as e}from"./a.X1.js";import"./b.js";export{x}from"./c-d.js";const l=()=>import("./lazy.js");'),
    ["a.X1.js", "b.js", "c-d.js"]);
});

test("preloads every script an island needs once, and nothing on a page without islands", () => {
  const graph = { "w.js": ["r.js"], "client.js": ["r.js", "dom.js"], "r.js": [], "dom.js": ["r.js"] };
  const page = '<head></head><astro-island component-url="/_astro/w.js" renderer-url="/_astro/client.js"></astro-island>';
  assert.equal(addPreloads(page, name => graph[name]),
    page.replace("</head>", `${["client.js", "dom.js", "r.js", "w.js"].map(name => `<link rel="modulepreload" href="/_astro/${name}">`).join("")}</head>`));
  assert.equal(addPreloads("<head></head>", () => []), "<head></head>");
});
