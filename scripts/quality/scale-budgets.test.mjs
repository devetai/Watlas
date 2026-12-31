// Fixtures only: proves that the release gate rejects each defect it claims to.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRobots, createSitemap, socialImage } from "../../apps/web/src/release-site.ts";
import { tsImport } from "tsx/esm/api";
import { explorePaths, rejectSynthetic, verifyData, verifyDataContents, verifyLanguage, verifyLinks, verifyMarkup, verifyPages, verifyStructuredData } from "./release-contract.mjs";
import { gzipSync } from "node:zlib";
import { evaluateBudgets, inlineCss, measureArtifact, moduleImports, pageAssets, tierFor, tiers } from "./scale-budgets.mjs";

const revision = "0123456789abcdef";
const file = (path, content) => {
  const bytes = Buffer.from(typeof content === "string" ? content : JSON.stringify(content));
  return { path, content: bytes, raw: bytes.length, gzip: bytes.length };
};
const workflows = Array.from({ length: 31 }, (_, i) => ({ id: `w${i}`, domain: i ? "ai" : "development" }));
const catalog = { discovery: { workflows, collections: [{ id: "c" }], guides: [],
  documents: [...workflows.map(({ id }) => ({ href: `/vi/workflows/${id}/` })), { href: "/vi/collections/c/" }] } };
const columns = entries => ({ revision, workflows: { id: entries.map(({ id }) => id) }, collections: { id: ["c"] }, guides: { id: [] } });
const dataFiles = (changes = {}) => Object.entries({
  "vi/data/catalog.json": columns(workflows),
  "vi/data/search/core.json": { revision, documentCount: 32, bounds: ["a", "m"] },
  "vi/data/search/terms-0.json": { revision, shard: 0 }, "vi/data/search/terms-1.json": { revision, shard: 1 },
  ...Object.fromEntries(workflows.map(({ id }) => [`vi/data/execution/${id}.json`, { id }])), ...changes,
}).filter(([, value]) => value !== undefined).map(([path, value]) => file(path, value));

test("tier follows the corpus size; an unreviewed size has no budget", () => {
  assert.deepEqual([1, 30, 31, 100, 101, 300].map(count => tierFor(count).workflows), [30, 30, 100, 100, 300, 300]);
  for (const count of [0, -1, 1.5, Number.NaN, 301]) assert.throws(() => tierFor(count));
});

test("no limit that predates Phase 12 is raised for the published corpus", () => {
  const [{ visit, build }] = tiers;
  for (const [actual, cap] of [[visit.htmlMax, 18], [visit.dashboardHtml, 18], [visit.firstSearch, 12],
    [build.jsGzipTotal, 230], // Raised by the owner on 29 December 2026 (ADR-022), in exchange for counting CSS inside HTML, and twice on 31 December 2026 (ADR-025, ADR-027).
    [visit.cssPage, 10], [build.cssGzipTotal, 40], [build.rawTotal, 2560]]) assert.ok(actual <= cap * 1024);
  for (const { build: { routes } } of tiers) assert.ok(routes < 2048, "Vercel routes per deployment");
});

test("budgets fail when exceeded and when a metric is missing", () => {
  const [tier] = tiers;
  const failures = actual => evaluateBudgets(actual, tier).filter(item => !item.passed).map(item => item.metric);
  assert.deepEqual(failures(tier), []);
  assert.deepEqual(failures({ ...tier, build: { ...tier.build, routes: tier.build.routes + 1 } }), ["routes"]);
  const { catalog: _omitted, ...visit } = tier.visit;
  assert.deepEqual(failures({ ...tier, visit }), ["catalog"]);
});

test("JavaScript per page follows static imports and separates on-demand chunks", () => {
  assert.deepEqual(moduleImports('import{a}from"./a.js";export*from"./b.js";const s="import(\'./no.js\')";import("./c.js")'),
    { static: ["./a.js", "./b.js"], dynamic: ["./c.js"] });
  assert.throws(() => moduleImports("import(name)"), /Non-literal/);
  const page = file("vi/p/index.html", `<link rel="stylesheet" href="/_astro/s.css"><link rel="icon" href="data:,">
    <astro-island component-url="/_astro/c.js" renderer-url="/_astro/r.js" before-hydration-url="/_astro/h.js" props="{&quot;a&quot;:&quot;>&quot;}"></astro-island>
    <script>import("not-a-module")</script><script type="module" src="/_astro/m.js"></script><script type="module">import "/_astro/i.js";</script>`);
  const files = [page, file("_astro/s.css", ""), file("_astro/c.js", 'import"./shared.js";import("./lazy.js")'), file("_astro/r.js", 'import"./shared.js"'),
    file("_astro/h.js", ""), file("_astro/m.js", ""), file("_astro/i.js", ""), file("_astro/shared.js", 'import"./c.js"'),
    file("_astro/lazy.js", 'import"./shared.js";import"./deep.js"'), file("_astro/deep.js", ""), file("_astro/unused.js", "")];
  const assets = pageAssets(page, new Map(files.map(item => [item.path, item])));
  const names = paths => paths.map(path => path.replace("_astro/", "")).sort();
  assert.deepEqual(names(assets.js), ["c.js", "h.js", "i.js", "m.js", "r.js", "shared.js"]);
  assert.deepEqual(names(assets.lazy), ["deep.js", "lazy.js"]);
  assert.deepEqual(names(assets.css), ["s.css"]);
  assert.throws(() => pageAssets(page, new Map([[page.path, page]])), /Missing asset/);
});

test("CSS inside the HTML is found, whatever its form, and text that only looks like it is not", () => {
  const html = `<style>a{color:red}</style><STYLE media="print">b{}</STYLE ><p style="top:1px" title="style=no">x</p><i data-style="no" STYLE='left:2px'></i>
    <script>const no = '<style>no{}</style><b style="no:1">';</script><astro-island props="{&quot;x&quot;:&quot;<i style='no:2'>&quot;}"></astro-island>`;
  assert.deepEqual(inlineCss(html), { blocks: ["a{color:red}", "b{}"], attributes: ["top:1px", "left:2px"] });
});

test("CSS of a page counts linked files, files that scripts load, and CSS inside the HTML, each once", () => {
  const packed = text => gzipSync(text, { level: 9 }).length;
  const block = ".x{color:red}";
  const page = `<link rel="stylesheet" href="/_astro/a.css"><link rel="stylesheet" href="/_astro/a.css"><style>${block}</style><b style="top:0"></b><astro-island component-url="/_astro/c.js"></astro-island>`;
  const others = ["vi/explore/index.html", "vi/workflows/w0/index.html", "vi/my-workflows/index.html"].map(path => file(path, `<style>${block}</style>`));
  const assets = [file("_astro/a.css", "x".repeat(100)), file("_astro/b.css", "x".repeat(30)), file("_astro/later.css", "x".repeat(7)),
    file("_astro/c.js", 'const deps=["_astro/a.css","_astro/b.css"];import("./lazy.js")'), file("_astro/lazy.js", 'const deps=["_astro/later.css","_astro/b.css"]')];
  const data = [file("vi/data/catalog.json", "x"), file("vi/data/search/core.json", "x"), file("vi/data/execution/w0.json", "x")];
  const { visit, build, cssOfPages } = measureArtifact([file("index.html", page), ...others, ...assets, ...data], []);
  assert.deepEqual(cssOfPages[0], { path: "index.html", files: 130, later: 7, inHtml: packed(`${block}\ntop:0`), all: 137 + packed(`${block}\ntop:0`) });
  assert.equal(visit.cssPage, cssOfPages[0].all);
  // The same block on four pages is one piece of CSS of the site.
  assert.equal(build.cssGzipTotal, 137 + packed(block));
  const measure = (...more) => () => measureArtifact([file("index.html", page), ...others, ...assets, ...data, ...more], []);
  assert.throws(measure(file("_astro/hidden.css", "x")), /no page counts: _astro\/hidden\.css/);
  assert.throws(measure(file("_astro/z.css", '@import "a.css";')), /@import/);
  assert.throws(() => measureArtifact([file("index.html", page), ...others, ...assets.filter(({ path }) => path !== "_astro/later.css"), ...data], []), /Missing asset/);
});

test("measurement separates first search, one shard and all shards", () => {
  const files = [...["index.html", "vi/explore/index.html", "vi/workflows/w0/index.html", "vi/my-workflows/index.html"].map(path => file(path, "<html>")),
    file("vi/data/catalog.json", "x".repeat(10)), file("vi/data/search/core.json", "x".repeat(20)), file("vi/data/search/terms-0.json", "x".repeat(3)),
    file("vi/data/search/terms-1.json", "x".repeat(5)), file("vi/data/execution/w0.json", "x".repeat(7))];
  const { visit, build } = measureArtifact(files, Array.from({ length: 9 }, () => ({ dest: "/vi/" })));
  assert.deepEqual([visit.catalog, visit.firstSearch, visit.shardMax, visit.searchAll, visit.executionMax, visit.jsHome, build.routes, build.files], [10, 30, 5, 38, 7, 0, 9, 9]);
});

test("each language meets the budgets of its own size, and together they hold every file once", () => {
  const pages = ["index.html", "en/index.html", ...["vi", "en"].flatMap(locale => ["explore", "workflows/w0", "my-workflows"].map(page => `${locale}/${page}/index.html`))];
  const files = [...pages.map(path => file(path, "<html>")), file("_astro/a.js", "x".repeat(50)), file("vi/data/execution/w0.json", "x".repeat(7)),
    ...["vi", "en"].flatMap((locale, i) => [file(`${locale}/data/catalog.json`, "x".repeat(10 + i)), file(`${locale}/data/search/core.json`, "x".repeat(20))])];
  const routes = [...files.map(({ path }) => ({ dest: `/${path}` })), { headers: { Location: "/en/explore/" } }, { headers: { Location: "/vi/explore/" } }, { headers: {} }];
  const [vi, en] = ["vi", "en"].map(locale => measureArtifact(files, routes, locale, ["vi", "en"]));
  assert.deepEqual([vi.visit.catalog, en.visit.catalog, vi.build.jsGzipTotal, en.build.jsGzipTotal, en.visit.executionMax], [10, 11, 50, 50, 7]);
  assert.deepEqual([vi.build.files, en.build.files, vi.build.routes, en.build.routes], [8, 6, 10, 7]);
  assert.equal(vi.build.rawTotal + en.build.rawTotal, files.reduce((total, { raw }) => total + raw, 0));
});

test("a page in English shows no Vietnamese that is not marked", () => {
  verifyLanguage('<a href="/" hreflang="vi" lang="vi">Tiếng Việt</a><p>Café résumé, naïve façade: Zoë, José and voilà.</p>', "/en/");
  for (const html of ["<p>Bước tiếp</p>", "<p>Hoàn thành</p>", "<li>Không</li>", "<p>Có, là</p>", '<img alt="Sơ đồ">', "<title>Quy tr&#7883;nh</title>", '<a href="/">Tiếng Việt</a>', '<astro-island props="{&quot;title&quot;:&quot;Gỡ lỗi&quot;}">']) assert.throws(() => verifyLanguage(html, "/en/"), /Vietnamese text/, html);
  verifyLanguage('<astro-island uid="1" props="{&quot;title&quot;:&quot;Gỡ lỗi&quot;}"><p>Loading</p></astro-island>', "/en/my-workflows/", true);
  assert.throws(() => verifyLanguage('<astro-island props="x"><p>Đang tải</p></astro-island>', "/en/my-workflows/", true), /Vietnamese text/);
});

test("page contract covers every language, its switch and its hreflang", () => {
  const settings = { publicIndexing: true, origin: "https://watlas.devet.dev" };
  const taxonomy = { domains: [{ id: "ai" }] };
  const discovery = (locale, ids) => ({ workflows: ids.map(id => ({ id, domain: "ai" })), collections: [], guides: [], documents: ids.map(id => ({ href: `/${locale}/workflows/${id}/` })) });
  const bilingual = { discovery: discovery("vi", ["a", "b"]), translations: { en: { discovery: discovery("en", ["a"]) } } };
  const own = locale => [locale === "vi" ? "/" : "/en/", ...["my-workflows", "collections", "guides", "about", "explore", "explore/ai", "workflows/a"].map(page => `/${locale}/${page}/`)];
  const paths = [...own("vi"), "/vi/workflows/b/", "/404/", ...own("en")];
  const pairs = path => {
    const rest = path === "/" ? "" : path.replace(/^\/(?:vi|en)\//, "");
    return ["/404/", "/vi/workflows/b/"].includes(path) ? null : [rest ? `/vi/${rest}` : "/", `/en/${rest}`];
  };
  const page = (path, change = html => html) => {
    const locale = path.startsWith("/en/") ? "en" : "vi";
    const url = `${settings.origin}${path}`;
    const closed = path === "/404/" || path.endsWith("/my-workflows/");
    const alternates = closed || !pairs(path) ? "" : [["vi", 0], ["en", 1], ["x-default", 0]].map(([lang, i]) => `<link rel="alternate" hreflang="${lang}" href="${settings.origin}${pairs(path)[i]}">`).join("");
    const other = locale === "vi" ? "en" : "vi";
    const target = pairs(path)?.[other === "vi" ? 0 : 1] ?? "/en/explore/";
    return file(path === "/404/" ? "404.html" : `${path.slice(1)}index.html`, change(`<html lang="${locale}"><head><title>Page ${path}</title><meta name="description" content="Page ${path}">
      <meta name="robots" content="${closed ? "noindex,follow" : "index,follow"}">${closed ? "" : `<link rel="canonical" href="${url}">`}${alternates}
      <meta property="og:title" content="Page ${path}"><meta property="og:description" content="Page ${path}">${closed ? "" : `<meta property="og:url" content="${url}">`}
      <meta property="og:image" content="${socialImage(settings, "ai")}"><meta name="twitter:card" content="summary_large_image">
      ${closed ? "" : `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", url })}</script>`}</head>
      <body><h1>x</h1><a href="${target}" hreflang="${other}">x</a>${paths.filter(item => item !== "/404/").map(item => `<a href="${item}">x</a>`).join("")}<a href="/third-party-notices.txt">x</a></body></html>`));
  };
  const png = Buffer.alloc(24);
  png.write("PNG", 1, "latin1");
  png.writeUInt32BE(1200, 16);
  png.writeUInt32BE(630, 20);
  const rest = [file("third-party-notices.txt", "Third-party software\n\nreact 19.0.0 (MIT)\n"), { path: "social/ai.png", content: png, raw: 24, gzip: 24 },
    file("robots.txt", createRobots(settings)), file("sitemap.xml", createSitemap(settings, paths))];
  const verify = (path, change) => verifyPages([...paths.map(item => page(item, item === path ? change : undefined)), ...rest], bilingual, taxonomy, settings);
  assert.equal(verify(), paths.length);
  assert.equal(verify("/vi/about/", html => html.replace(/(<a href="\/en\/about\/") hreflang/, "$1 hrefLang")), paths.length);
  for (const [path, change, error] of [
    ["/en/about/", html => html.replace('lang="en"', 'lang="vi"'), /language in \/en\/about/],
    ["/en/about/", html => html.replace("<h1>x", "<h1>Giới thiệu"), /Vietnamese text/],
    ["/vi/about/", html => html.replace(/<link rel="alternate" hreflang="en"[^>]*>/, ""), /hreflang/],
    ["/vi/workflows/b/", html => html.replace("</head>", `<link rel="alternate" hreflang="en" href="${settings.origin}/en/workflows/b/"></head>`), /hreflang/],
    ["/vi/my-workflows/", html => html.replace("</head>", `<link rel="alternate" hreflang="en" href="${settings.origin}/en/my-workflows/"></head>`), /hreflang/],
    ["/vi/about/", html => html.replace('<a href="/en/about/" hreflang="en">', '<a href="/en/explore/" hreflang="en">'), /Language switch/],
    ["/vi/workflows/b/", html => html.replace(' hreflang="en">x', ">x"), /Language switch/],
    ["/en/about/", html => html.replace('href="/third-party-notices.txt"', 'href="/"'), /third-party notices/],
  ]) assert.throws(() => verify(path, change), error);
  assert.throws(() => verifyPages([...paths.filter(path => path !== "/en/explore/ai/").map(path => page(path, html => html.replaceAll('<a href="/en/explore/ai/">x</a>', ""))), ...rest], bilingual, taxonomy, settings), /Language switch|Missing routes/);
});

test("Explore paths cover 30 entries per page and exist only when needed", () => {
  assert.deepEqual(explorePaths(workflows, [{ id: "ai" }, { id: "development" }]),
    ["/vi/explore/", "/vi/explore/page/2/", "/vi/explore/ai/", "/vi/explore/development/"]);
  assert.deepEqual(explorePaths([], [{ id: "ai" }]), ["/vi/explore/", "/vi/explore/ai/"]);
});

test("data files must be exactly the set of one build", () => {
  assert.deepEqual(verifyData(dataFiles(), catalog), { shards: 2, executions: 31 });
  const inline = { "vi/data/search/core.json": { revision, documentCount: 32, bounds: [], postings: "" } };
  const none = { "vi/data/search/terms-0.json": undefined, "vi/data/search/terms-1.json": undefined };
  assert.equal(verifyData(dataFiles({ ...inline, ...none }), catalog).shards, 0);
  for (const [changes, error] of [
    [{ "vi/data/execution/w3.json": undefined }, /Missing data file/],
    [{ "vi/data/execution/w3.json": { id: "w4" } }, /Wrong execution data/],
    [{ "vi/data/execution/extra.json": { id: "extra" } }, /Unexpected data file/],
    [{ "vi/data/search/terms-1.json": undefined }, /Missing data file/],
    [{ "vi/data/search/terms-2.json": { revision, shard: 2 } }, /Unexpected data file/],
    [{ "vi/data/search/terms-1.json": { revision, shard: 0 } }, /Misnumbered/],
    [{ "vi/data/search/terms-1.json": { revision: "f".repeat(16), shard: 1 } }, /different revisions/],
    [{ "vi/data/search/core.json": { revision: "f".repeat(16), documentCount: 32, bounds: ["a", "m"] } }, /different revisions/],
    [{ "vi/data/search/core.json": { revision, documentCount: 31, bounds: ["a", "m"] } }, /Invalid search core/],
    [{ ...inline }, /Unexpected data file/],
    [{ "vi/data/catalog.json": columns(workflows.slice(1)) }, /differs from release catalog/],
    [{ "vi/data/catalog.json": "{" }, /Malformed data file/],
    [{ "vi/search-index.json": {} }, /Unexpected data file/],
  ]) assert.throws(() => verifyData(dataFiles(changes), catalog), error);
});

test("data files a browser could not use are rejected", async () => {
  const { buildSearchAssets } = await tsImport("../../packages/search/src/build.ts", import.meta.url);
  const { CATALOG_FORMAT, packCatalog } = await tsImport("../../packages/search/src/index.ts", import.meta.url);
  const { packExecution } = await tsImport("../../packages/workflow-core/src/index.ts", import.meta.url);
  const published = entry => packCatalog({ format: CATALOG_FORMAT, revision, workflows: [entry], collections: [], guides: [] });
  const definition = { id: "demo", schemaVersion: 1, version: "1.0.0", progressVersion: 1, entryNode: "start",
    nodes: [{ id: "start", type: "start", label: "Bắt đầu" }, { id: "end", type: "end", label: "Xong" }], edges: [{ id: "edge", source: "start", target: "end" }] };
  const entry = { id: "demo", title: "Kiểm thử", summary: "Tóm tắt" };
  const workflow = { ...entry, domain: "ai", estimatedMinutes: 5, topic: "t", difficulty: "beginner", secondaryTopics: [], intents: [], tools: [] };
  const document = { ...entry, id: "workflow:demo", slug: "demo", kind: "workflow", href: "/vi/workflows/demo/", aliases: ["mẫu"] };
  const source = { workflows: [{ definition }], discovery: { workflows: [workflow], collections: [], guides: [], documents: [document] } };
  const { core, shards } = buildSearchAssets([document], revision);
  assert.equal(shards.length, 0);
  const names = { vi: ["Bắt đầu", "Xong"] };
  const execution = { ...packExecution(definition), names };
  const files = (changes = {}) => Object.entries({
    "vi/data/catalog.json": published(workflow),
    "vi/data/search/core.json": JSON.parse(core),
    "vi/data/execution/demo.json": execution, ...changes,
  }).map(([path, value]) => file(path, value));
  await verifyDataContents(files(), source);
  for (const [path, value, error] of [
    ["vi/data/catalog.json", published({ ...workflow, title: "Khác" }), /Static catalog differs/],
    ["vi/data/catalog.json", published({ ...workflow, difficulty: "advanced" }), /Static catalog differs/],
    ["vi/data/search/core.json", { ...JSON.parse(core), format: 9 }, /Search data differs/],
    ["vi/data/search/core.json", { ...JSON.parse(core), postings: JSON.parse(core).postings.split(" ").toReversed().join(" ") }, /Search data differs/],
    ["vi/data/execution/demo.json", { id: "demo" }, /Malformed execution/],
    ["vi/data/execution/demo.json", { ...execution, progressVersion: 2 }, /differs from release catalog/],
    ["vi/data/execution/demo.json", { ...execution, names: { vi: ["Bắt đầu", "Khác"] } }, /Names of steps differ/],
    ["vi/data/execution/demo.json", { ...execution, names: undefined }, /Names of steps differ/],
  ]) await assert.rejects(verifyDataContents(files({ [path]: value }), source), error, path);
});

test("a synthetic workflow is rejected in the catalog, a path or any file content", () => {
  rejectSynthetic(dataFiles(), catalog);
  assert.throws(() => rejectSynthetic([], { workflows: [{ id: "lab-workflow-31" }] }), /release catalog/);
  assert.throws(() => rejectSynthetic([file("vi/workflows/lab-workflow-31/index.html", "")], catalog), /release artifact/);
  assert.throws(() => rejectSynthetic([file("index.html", '<a href="/vi/workflows/lab-workflow-31/">')], catalog), /release artifact/);
});

test("page contract rejects missing Explore pages, orphans and repeated titles", () => {
  const settings = { publicIndexing: false, origin: null };
  const taxonomy = { domains: [{ id: "ai" }, { id: "development" }] };
  const paths = ["/", "/404/", "/vi/my-workflows/", "/vi/collections/", "/vi/guides/", "/vi/about/",
    ...explorePaths(workflows, taxonomy.domains), ...catalog.discovery.documents.map(document => document.href)];
  const all = paths.map(path => `<a href="${path}">x</a>`).join("") + '<a href="/third-party-notices.txt">x</a>';
  const page = (path, title = `Trang ${path}`, change = html => html) => file(path === "/404/" ? "404.html" : `${path.slice(1)}index.html`, change(`<html lang="vi"><head><title>${title}</title>
    <meta name="description" content="${title}"><meta name="robots" content="noindex,nofollow">
    <meta property="og:title" content="${title}"><meta property="og:description" content="${title}">
    <meta property="og:image" content="${socialImage(settings, "ai")}"><meta name="twitter:card" content="summary_large_image"></head>
    <body><h1>x</h1>${all}</body></html>`));
  const png = Buffer.alloc(24);
  png.write("PNG", 1, "latin1");
  png.writeUInt32BE(1200, 16);
  png.writeUInt32BE(630, 20);
  const notices = file("third-party-notices.txt", "Third-party software\n\nreact 19.0.0 (MIT)\n");
  const rest = [notices, { path: "social/ai.png", content: png, raw: 24, gzip: 24 }, file("robots.txt", createRobots(settings)), file("sitemap.xml", createSitemap(settings, []))];
  const verify = pages => verifyPages([...pages, ...rest], catalog, taxonomy, settings);
  const pages = paths.map(path => page(path));
  assert.equal(verify(pages), paths.length);
  assert.throws(() => verifyPages([...pages, ...rest.filter(item => item !== notices)], catalog, taxonomy, settings), /third-party notices/);
  const second = "vi/explore/page/2/index.html";
  const unlinked = pages.map(item => page(item.path === "404.html" ? "/404/" : `/${item.path.replace(/index\.html$/, "")}`, undefined, html => html.replaceAll('<a href="/vi/explore/page/2/">x</a>', "")));
  assert.throws(() => verify(unlinked), /No page links to \/vi\/explore\/page\/2\//);
  assert.throws(() => verify(unlinked.filter(item => item.path !== second)), /Missing routes: \/vi\/explore\/page\/2\//);
  assert.throws(() => verify([...pages, page("/vi/explore/page/3/")]), /Unexpected or duplicate route/);
  assert.throws(() => verify(pages.map(item => item.path === second ? page("/vi/explore/page/2/", "Trang /vi/explore/") : item)), /duplicate title/);
  // The same words with other accents, case and punctuation still compete with each other.
  assert.throws(() => verify(pages.map(item => item.path === second ? page("/vi/explore/page/2/", "TRÁNG – ví, Explore!") : item)), /duplicate title/);
  for (const [change, error] of [
    [html => html.replace("<h1>x</h1>", ""), /exactly one h1/], [html => html.replace("</h1>", "</h1><h1>y</h1>"), /exactly one h1/],
    [html => html.replace('og:title" content="', 'og:title" content="Other '), /social preview/], [html => html.replace("/social/ai.png", "/social/none.png"), /preview image/],
    [html => html.replace("https://watlas.devet.dev/social", "/social"), /social preview/], [html => html.replace("</head>", '<meta property="og:url" content="https://example.com/"></head>'), /social preview/],
    [html => html.replace("</head>", '<script type="application/ld+json">{}</script></head>'), /noindex page/], [html => html.replace("</body>", '<a href="/vi/gone/">x</a></body>'), /Broken internal link/]
  ]) assert.throws(() => verify(pages.map(item => item.path === second ? page("/vi/explore/page/2/", undefined, change) : item)), error);
});

test("links must lead straight to pages, and every page needs one", () => {
  const site = links => new Map([["/", links], ["/vi/explore/", '<a href="/">x</a><a href="/vi/explore/?topic=rag#x">x</a><a href="https://example.com/">x</a>'], ["/404/", ""]]);
  verifyLinks(site('<a class="a>b" href="/vi/explore/?topic=rag">x</a>'));
  assert.throws(() => verifyLinks(site("")), /No page links to \/vi\/explore\//);
  assert.throws(() => verifyLinks(site('<a href="/vi/explore">x</a>')), /Broken internal link/);
  assert.throws(() => verifyLinks(site('<a href="/vi/explore/">x</a><a href="/vi/">x</a>')), /Broken internal link/);
});

test("structured data describes this page and only pages that may be indexed", () => {
  const canonical = "https://example.com/vi/collections/c/";
  const pages = new Set([canonical]);
  const page = (item, tag = '<script type="application/ld+json">') => `${tag}${typeof item === "string" ? item : JSON.stringify({ "@context": "https://schema.org", "@type": "CollectionPage", url: canonical, ...item })}</script>`;
  const check = html => verifyStructuredData(html, "/vi/collections/c/", canonical, pages);
  check(page({}));
  for (const [html, error] of [["", /Missing structured data/], [page("{"), /Malformed/], [page({ url: "https://example.com/" }), /not indexed/],
    [page({ mainEntity: { item: "https://other.example/" } }), /not indexed/], [page({ name: "" }), /Empty/], [page({ "@context": "x" }), /Incomplete/],
    [page({}, '<script id="a" type="application/ld+json">'), /Unexpected structured data tag/]]) assert.throws(() => check(html), error);
});

test("a page with a script nobody reviewed is rejected, whatever form it takes", () => {
  const page = body => `<!doctype html><html><body>${body}</body></html>`;
  verifyMarkup(page('<a href="/vi/">Về <b>onload=</b></a><script src="/_astro/a.js"></script><p title="style=x onclick=y">x</p><style>a{}</style>'), "/");
  for (const [body, error] of [
    ["<script>fetch('/x')</script>", /Unreviewed inline script/], ["<SCRIPT type=module>x()</SCRIPT >", /Unreviewed inline script/],
    ['<script src="https://evil.example/a.js"></script>', /outside the build/], ['<script src=//evil.example/a.js></script>', /outside the build/],
    ['<p onclick="x()">', /onclick/], ['<svg/onload=x()>', /onload/], ['<p style="color:red">', /style/], ['<iframe srcdoc="x">', /srcdoc/],
    ['<a href=" javascript:x()">', /Script URL/], ["<a title='>' href='javascript:x()'>", /Script URL/]
  ]) assert.throws(() => verifyMarkup(page(body), "/"), error, body);
});
