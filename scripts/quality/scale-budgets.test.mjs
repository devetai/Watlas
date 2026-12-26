// Fixtures only: proves that the release gate rejects each defect it claims to.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRobots, createSitemap } from "../../apps/web/src/release-site.ts";
import { explorePaths, rejectSynthetic, verifyData, verifyPages } from "./release-contract.mjs";
import { evaluateBudgets, measureArtifact, moduleImports, pageAssets, tierFor, tiers } from "./scale-budgets.mjs";

const revision = "0123456789abcdef";
const file = (path, content) => {
  const bytes = Buffer.from(typeof content === "string" ? content : JSON.stringify(content));
  return { path, content: bytes, raw: bytes.length, gzip: bytes.length };
};
const workflows = Array.from({ length: 31 }, (_, i) => ({ id: `w${i}`, domain: i ? "ai" : "development" }));
const catalog = { discovery: { workflows, collections: [{ id: "c" }], guides: [],
  documents: [...workflows.map(({ id }) => ({ href: `/vi/workflows/${id}/` })), { href: "/vi/collections/c/" }] } };
const dataFiles = (changes = {}) => Object.entries({
  "vi/data/catalog.json": { revision, workflows, collections: [{ id: "c" }], guides: [] },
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
    [build.jsGzipTotal, 230], [build.cssGzipTotal, 12], [build.rawTotal, 2560]]) assert.ok(actual <= cap * 1024);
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

test("measurement separates first search, one shard and all shards", () => {
  const files = [...["index.html", "vi/explore/index.html", "vi/workflows/w0/index.html", "vi/my-workflows/index.html"].map(path => file(path, "<html>")),
    file("vi/data/catalog.json", "x".repeat(10)), file("vi/data/search/core.json", "x".repeat(20)), file("vi/data/search/terms-0.json", "x".repeat(3)),
    file("vi/data/search/terms-1.json", "x".repeat(5)), file("vi/data/execution/w0.json", "x".repeat(7))];
  const { visit, build } = measureArtifact(files, 9);
  assert.deepEqual([visit.catalog, visit.firstSearch, visit.shardMax, visit.searchAll, visit.executionMax, visit.jsHome, build.routes, build.files], [10, 30, 5, 38, 7, 0, 9, 9]);
});

test("Explore paths cover 30 entries per page and exist only when needed", () => {
  assert.deepEqual(explorePaths(workflows, [{ id: "ai" }, { id: "development" }]),
    ["/vi/explore/", "/vi/explore/page/2/", "/vi/explore/ai/", "/vi/explore/development/"]);
  assert.deepEqual(explorePaths([], [{ id: "ai" }]), ["/vi/explore/", "/vi/explore/ai/"]);
});

test("data files must be exactly the set of one build", () => {
  assert.deepEqual(verifyData(dataFiles(), catalog), { shards: 2, executions: 31 });
  const inline = { "vi/data/search/core.json": { revision, documentCount: 32, bounds: [], postings: [] } };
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
    [{ "vi/data/catalog.json": { revision, workflows: workflows.slice(1), collections: [{ id: "c" }], guides: [] } }, /differs from release catalog/],
    [{ "vi/data/catalog.json": "{" }, /Malformed data file/],
    [{ "vi/search-index.json": {} }, /Unexpected data file/],
  ]) assert.throws(() => verifyData(dataFiles(changes), catalog), error);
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
  const page = (path, title = path) => file(path === "/404/" ? "404.html" : `${path.slice(1)}index.html`, `<html lang="vi"><head><title>${title}</title>
    <meta name="description" content="${title}"><meta name="robots" content="noindex,nofollow">
    <meta property="og:title" content="x"><meta property="og:description" content="x"></head></html>`);
  const rest = [file("robots.txt", createRobots(settings)), file("sitemap.xml", createSitemap(settings, []))];
  const verify = pages => verifyPages([...pages, ...rest], catalog, taxonomy, settings);
  const pages = paths.map(path => page(path));
  assert.equal(verify(pages), paths.length);
  const second = "vi/explore/page/2/index.html";
  assert.throws(() => verify(pages.filter(item => item.path !== second)), /Missing routes: \/vi\/explore\/page\/2\//);
  assert.throws(() => verify([...pages, page("/vi/explore/page/3/")]), /Unexpected or duplicate route/);
  assert.throws(() => verify(pages.map(item => item.path === second ? page("/vi/explore/page/2/", "/vi/explore/") : item)), /duplicate title/);
});
