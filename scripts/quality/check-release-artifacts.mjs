import { readFileSync, readdirSync } from "node:fs";
import { resolve, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { readReleaseSettings, pageMetadata, createRobots, createSitemap } from "../../apps/web/src/release-site.ts";

const dist = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL("../../apps/web/dist/", import.meta.url));
const settings = readReleaseSettings(process.env);
const kib = 1024;
const limits = {
  // Initial corpus Phase 4 measured: all JS 188 KiB gz, CSS 6.5 KiB gz,
  // largest HTML 9.9 KiB gz, search index 4.7 KiB gz; measured using gzip.
  // Retain the original JS, CSS, ordinary-page and search limits.
  // Phase 10 has 30 workflow pages and 9 collections; My Workflows needs the
  // complete graph definitions to validate and restore local progress offline.
  // Measured aggregate page 23,179 B gzip; total static output 2,214,145 B.
  // Narrow exception for that page only and bounded total artifact growth.
  jsGzipTotal: 230 * kib,
  cssGzipTotal: 12 * kib,
  htmlGzipMax: 18 * kib,
  myWorkflowsGzip: 24 * kib,
  searchGzip: 12 * kib,
  rawTotal: 2560 * kib
};

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const filename = resolve(dir, entry.name);
    if (entry.isDirectory()) return walk(filename);
    if (!entry.isFile()) throw new Error(`Unexpected release artifact: ${filename}`);
    const content = readFileSync(filename);
    return [{ path: relative(dist, filename).replaceAll("\\", "/"), raw: content.length,
      compressed: gzipSync(content, { level: 9 }).length, content }];
  });
}

const files = walk(dist);
function file(path) {
  const result = files.find(entry => entry.path === path);
  if (!result) throw new Error(`Missing release artifact: ${path}`);
  return result.content.toString("utf8");
}
const pages = files.filter(entry => entry.path.endsWith(".html"));
const taxonomy = JSON.parse(readFileSync(new URL("../../packages/search/src/taxonomy.json", import.meta.url), "utf8"));
const catalog = JSON.parse(readFileSync(new URL("../../generated/catalog.json", import.meta.url), "utf8"));
const expectedRoutes = new Set([
  "/", "/404/", "/vi/my-workflows/", "/vi/explore/", "/vi/collections/", "/vi/guides/", "/vi/about/",
  ...taxonomy.domains.map(domain => `/vi/explore/${domain.id}/`),
  ...catalog.discovery.documents.map(document => document.href)
]);
const titles = new Set();
const summaries = new Set();
const paths = [];
for (const entry of pages) {
  const path = entry.path === "404.html" ? "/404/" : `/${entry.path.replace(/index\.html$/, "")}`;
  if (!expectedRoutes.delete(path)) throw new Error(`Unexpected or duplicate route: ${path}`);
  paths.push(path);
  const head = entry.content.toString("utf8").match(/<head>([\s\S]*?)<\/head>/)?.[1];
  if (!head) throw new Error(`Missing head in ${path}`);
  const requireUnique = (text, seen, label) => {
    if (!text || seen.has(text)) throw new Error(`Missing or duplicate ${label} in ${path}`);
    seen.add(text);
  };
  const lang = entry.content.toString("utf8").match(/<html\s+lang="([^"]+)"/)?.[1];
  if (lang !== "vi") throw new Error(`Missing Vietnamese language in ${path}`);
  requireUnique(head.match(/<title>([^<]+)<\/title>/)?.[1], titles, "title");
  requireUnique(head.match(/<meta name="description" content="([^"]+)"/)?.[1], summaries, "description");
  const meta = pageMetadata(settings, path);
  const robots = head.match(/<meta name="robots" content="([^"]+)"/g) ?? [];
  if (robots.length !== 1 || robots[0] !== `<meta name="robots" content="${meta.robots}"`) {
    // Astro's HTML output uses unclosed void tags; compare prefix match, not serializer line breaks.
    throw new Error(`Incorrect robots metadata in ${path}`);
  }
  const canonical = [...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(match => match[1]);
  if (canonical.length !== (meta.canonical ? 1 : 0) || (meta.canonical && canonical[0] !== meta.canonical)) {
    throw new Error(`Incorrect canonical in ${path}`);
  }
  if (!/<meta property="og:title" content="[^"]+"/.test(head) ||
      !/<meta property="og:description" content="[^"]+"/.test(head)) {
    throw new Error(`Missing social preview metadata in ${path}`);
  }
}
if (expectedRoutes.size) throw new Error(`Missing routes: ${[...expectedRoutes].join(", ")}`);
if (file("robots.txt") !== createRobots(settings)) throw new Error("Incorrect robots.txt for build policy");
if (file("sitemap.xml") !== createSitemap(settings, paths)) throw new Error("Sitemap is missing, contains unexpected URLs, or includes a noindex page");

const total = entries => entries.reduce((sum, entry) => sum + entry.compressed, 0);
const actual = {
  jsGzipTotal: total(files.filter(entry => /\.[cm]?js$/.test(entry.path))),
  cssGzipTotal: total(files.filter(entry => entry.path.endsWith(".css"))),
  htmlGzipMax: Math.max(...pages.filter(entry => entry.path !== "vi/my-workflows/index.html").map(entry => entry.compressed)),
  myWorkflowsGzip: pages.find(entry => entry.path === "vi/my-workflows/index.html")?.compressed,
  searchGzip: files.find(entry => entry.path === "vi/search-index.json")?.compressed,
  rawTotal: files.reduce((sum, entry) => sum + entry.raw, 0)
};
console.log(`Release artifact metadata: PASS (${pages.length} pages, ${settings.publicIndexing ? "public" : "private preview"} policy)`);
for (const [key, cap] of Object.entries(limits)) {
  if (!Number.isFinite(actual[key])) throw new Error(`Missing release metric: ${key}`);
  console.log(`${key}: ${actual[key]} bytes / ${cap} bytes`);
  if (actual[key] > cap) throw new Error(`Release artifact budget exceeded: ${key}`);
}
console.log("Release artifact budgets: PASS");
