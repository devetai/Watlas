// Exact contents of a built artifact: routes, page metadata, data files and
// the absence of lab fixtures. Shared by the release gate and the scale lab.
import { deepStrictEqual } from "node:assert/strict";
import { tsImport } from "tsx/esm/api";
import { inlineHashes, structuredDataTag } from "./static-headers.mjs";
import { REDIRECTS } from "../../apps/web/src/redirects.ts";
import { pageMetadata, createRobots, createSitemap, socialImage } from "../../apps/web/src/release-site.ts";

export const SYNTHETIC_ID = "lab-workflow-";
const EXPLORE_PAGE_SIZE = 30;

// Computed here rather than imported from the app: the gate must not agree with
// a page generator merely because both share one mistake.
export function explorePaths(workflows, domains) {
  const list = (base, count) => Array.from({ length: Math.max(1, Math.ceil(count / EXPLORE_PAGE_SIZE)) },
    (_, i) => i ? `${base}page/${i + 1}/` : base);
  return [...list("/vi/explore/", workflows.length),
    ...domains.flatMap(({ id }) => list(`/vi/explore/${id}/`, workflows.filter(workflow => workflow.domain === id).length))];
}

/** No laboratory workflow may reach a release, in any file or in its source. */
export function rejectSynthetic(files, catalog) {
  if (JSON.stringify(catalog).includes(SYNTHETIC_ID)) throw new Error("Synthetic lab workflow in the release catalog");
  const file = files.find(entry => entry.path.includes(SYNTHETIC_ID) || entry.content.includes(SYNTHETIC_ID));
  if (file) throw new Error(`Synthetic lab workflow in release artifact: ${file.path}`);
}

// The only inline scripts a page may hold: the script of Shell.astro (theme, load error) and two
// parts of Astro's island loader. The CSP allows whatever hash the build contains,
// so a new inline script must fail here and be reviewed, for example after an
// Astro upgrade, before its hash is listed.
const reviewedScripts = new Set([
  "'sha256-Zzl2Ai6OsYJgJWMXNRkyW0hPoYYnHBU7k0Gh2zHo6Os='",
  "'sha256-1BvDVWLr3QCC20uHhUDi27eDFVJpk1uMQJGIWKUks2I='",
  "'sha256-xKBggZ2csD5Lp4tQr9izOLUTCZc1Nf4gged/rUHQ2+Y='"
]);

/** No script beyond the reviewed ones, in any form a browser would run. */
export function verifyMarkup(html, path) {
  const unknown = inlineHashes(html, "script").find(hash => !reviewedScripts.has(hash));
  if (unknown) throw new Error(`Unreviewed inline script ${unknown} in ${path}`);
  const markup = html.replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2\s*>/gi, "$1");
  for (const [, tag, attributes] of markup.matchAll(/<([a-z][^\s/>]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi)) {
    for (const [, name, double, single, bare] of attributes.matchAll(/([^\s"'=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
      const value = double ?? single ?? bare ?? "";
      if (/^(?:on[a-z]+|style|srcdoc)$/i.test(name)) throw new Error(`Inline ${name} attribute in ${path}`);
      if (/^(?:href|src|action|formaction)$/i.test(name) && /^\s*(?:javascript|data|vbscript):/i.test(value)) throw new Error(`Script URL in ${path}`);
      if (/^script$/i.test(tag) && /^src$/i.test(name) && !value.startsWith("/_astro/")) throw new Error(`Script from outside the build in ${path}`);
    }
  }
}

const unescapeHtml = text => text.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos));/gi, (_, decimal, hex, name) =>
  name ? { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[name.toLowerCase()] : String.fromCodePoint(decimal ? Number(decimal) : Number.parseInt(hex, 16)));
/** Two titles that differ only in case, accents or punctuation compete for the same search. */
const plain = text => unescapeHtml(text).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** JSON-LD must be readable, about this page, and point only at pages that may be indexed. */
export function verifyStructuredData(html, path, canonical, indexable) {
  const blocks = [...html.matchAll(/<script\b[^>]*ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi)];
  if (!canonical) {
    if (blocks.length) throw new Error(`Structured data on a noindex page: ${path}`);
    return;
  }
  let own = 0;
  for (const [tag, body] of blocks) {
    if (!tag.startsWith(structuredDataTag)) throw new Error(`Unexpected structured data tag in ${path}`);
    let item;
    try { item = JSON.parse(body); } catch { throw new Error(`Malformed structured data in ${path}`); }
    if (item["@context"] !== "https://schema.org" || typeof item["@type"] !== "string") throw new Error(`Incomplete structured data in ${path}`);
    const check = (value, key) => {
      if (value === null || value === undefined || value === "") throw new Error(`Empty structured data ${key} in ${path}`);
      if (typeof value === "object") for (const [name, inner] of Object.entries(value)) check(inner, name);
      else if ((key === "url" || key === "item") && !indexable.has(value)) throw new Error(`Structured data in ${path} names a page that is not indexed: ${value}`);
    };
    check(item, "item");
    const subject = item["@type"] === "BreadcrumbList" ? item.itemListElement.at(-1).item : item.url;
    if (subject !== canonical) throw new Error(`Structured data in ${path} describes another page`);
    own++;
  }
  if (!own && /^\/(?:$|vi\/(?:workflows|collections|guides)\/[^/]+\/$)/.test(path)) throw new Error(`Missing structured data in ${path}`);
}

/** Text about the software of others inside the browser scripts. Their licenses require it. */
const NOTICES = "third-party-notices.txt";

/** Every link leads straight to a page, and every page can be reached by one. */
export function verifyLinks(pages) {
  for (const [from, to] of Object.entries(REDIRECTS)) {
    if (pages.has(from) || !pages.has(to) || !/^\/(?:[a-z0-9-]+\/)+$/.test(from)) throw new Error(`Invalid redirect ${from} to ${to}`);
  }
  const reached = new Set();
  for (const [path, html] of pages) {
    for (const [, raw] of html.matchAll(/<a\b(?:[^>"']|"[^"]*"|'[^']*')*?\shref="([^"]*)"/gi)) {
      const href = unescapeHtml(raw);
      if (!href || href.startsWith("#") || /^https:\/\//.test(href)) continue;
      const target = href.replace(/[?#].*$/, "");
      if (target === `/${NOTICES}`) continue; // verifyPages requires the file
      if (!pages.has(target)) throw new Error(`Broken internal link ${href} in ${path}`);
      if (target !== path) reached.add(target);
    }
  }
  const orphan = [...pages.keys()].find(path => path !== "/404/" && !reached.has(path));
  if (orphan) throw new Error(`No page links to ${orphan}`);
}

export function verifyPages(files, catalog, taxonomy, settings) {
  const text = path => {
    const file = files.find(entry => entry.path === path);
    if (!file) throw new Error(`Missing release artifact: ${path}`);
    return file.content.toString("utf8");
  };
  const expected = new Set([
    "/", "/404/", "/vi/my-workflows/", "/vi/collections/", "/vi/guides/", "/vi/about/",
    ...explorePaths(catalog.discovery.workflows, taxonomy.domains),
    ...catalog.discovery.documents.map(document => document.href)
  ]);
  const titles = new Set();
  const summaries = new Set();
  const paths = [];
  const documents = new Map();
  const indexable = new Set([...expected].flatMap(path => pageMetadata(settings, path).canonical ?? []));
  for (const entry of files.filter(file => file.path.endsWith(".html"))) {
    const path = entry.path === "404.html" ? "/404/" : `/${entry.path.replace(/index\.html$/, "")}`;
    if (!expected.delete(path)) throw new Error(`Unexpected or duplicate route: ${path}`);
    paths.push(path);
    const html = entry.content.toString("utf8");
    verifyMarkup(html, path);
    documents.set(path, html);
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1];
    if (!head) throw new Error(`Missing head in ${path}`);
    const requireUnique = (value, seen, label) => {
      const key = plain(value ?? "");
      if (!key || seen.has(key)) throw new Error(`Missing or duplicate ${label} in ${path}`);
      seen.add(key);
    };
    if (html.match(/<html\s+lang="([^"]+)"/)?.[1] !== "vi") throw new Error(`Missing Vietnamese language in ${path}`);
    const title = head.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = head.match(/<meta name="description" content="([^"]+)"/)?.[1];
    requireUnique(title, titles, "title");
    requireUnique(description, summaries, "description");
    // The random text of the scale lab has no editor.
    if (!path.includes(SYNTHETIC_ID) && (unescapeHtml(title).length > 70 || unescapeHtml(description).length > 200)) throw new Error(`Title or description too long in ${path}`);
    if (html.match(/<h1\b/g)?.length !== 1) throw new Error(`Expected exactly one h1 in ${path}`);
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
    verifyStructuredData(html, path, meta.canonical, indexable);
    const social = Object.fromEntries([...head.matchAll(/<meta (?:property|name)="((?:og|twitter):[a-z:_]+)" content="([^"]+)"/g)].map(([, name, value]) => [name, value]));
    const image = /\/social\/([a-z-]+)\.png$/.exec(social["og:image"] ?? "")?.[1];
    if (unescapeHtml(social["og:title"] ?? "") !== unescapeHtml(title) || unescapeHtml(social["og:description"] ?? "") !== unescapeHtml(description) ||
        social["twitter:card"] !== "summary_large_image" || (social["og:url"] ?? null) !== meta.canonical ||
        !image || social["og:image"] !== socialImage(settings, image)) {
      throw new Error(`Missing or inconsistent social preview metadata in ${path}`);
    }
    const png = files.find(file => file.path === `social/${image}.png`)?.content;
    if (!png || png.toString("latin1", 1, 4) !== "PNG" || png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) {
      throw new Error(`Missing or wrong preview image for ${path}`);
    }
  }
  if (expected.size) throw new Error(`Missing routes: ${[...expected].join(", ")}`);
  verifyLinks(documents);
  if (!/^Third-party software[\s\S]*\nreact \d/.test(files.find(file => file.path === NOTICES)?.content.toString("utf8") ?? "") || !documents.get("/vi/about/")?.includes(`href="/${NOTICES}"`)) throw new Error("Missing third-party notices, or no link to them");
  if (text("robots.txt") !== createRobots(settings)) throw new Error("Incorrect robots.txt for build policy");
  if (text("sitemap.xml") !== createSitemap(settings, paths)) throw new Error("Sitemap is missing, contains unexpected URLs, or includes a noindex page");
  return paths.length;
}

/** The set of data files is exactly the one the catalog calls for, all from one
 * build: an orphan, a gap or a stale revision would break search or progress. */
export function verifyData(files, catalog) {
  const data = new Map(files.filter(file => file.path.startsWith("vi/data/") || file.path.endsWith(".json")).map(file => [file.path, file]));
  const take = path => {
    const file = data.get(path);
    if (!file) throw new Error(`Missing data file: ${path}`);
    data.delete(path);
    try { return JSON.parse(file.content.toString("utf8")); }
    catch { throw new Error(`Malformed data file: ${path}`); }
  };
  const { workflows, collections, guides, documents } = catalog.discovery;
  const ids = entries => entries.map(entry => entry.id).join();
  const published = take("vi/data/catalog.json");
  for (const [name, source] of Object.entries({ workflows, collections, guides })) {
    if (!Array.isArray(published?.[name]?.id) || published[name].id.join() !== ids(source)) throw new Error(`Static catalog differs from release catalog: ${name}`);
  }
  if (!/^[a-f0-9]{16}$/.test(published.revision)) throw new Error("Invalid data revision");
  const core = take("vi/data/search/core.json");
  if (core.documentCount !== documents.length || !Array.isArray(core.bounds) || (core.bounds.length === 0) !== (typeof core.postings === "string")) {
    throw new Error("Invalid search core");
  }
  const shards = core.bounds.map((_bound, i) => take(`vi/data/search/terms-${i}.json`));
  if (shards.some((shard, i) => shard.shard !== i)) throw new Error("Misnumbered search shard");
  if ([core, ...shards].some(part => part.revision !== published.revision)) throw new Error("Data files have different revisions");
  for (const { id } of workflows) {
    if (take(`vi/data/execution/${id}.json`).id !== id) throw new Error(`Wrong execution data: ${id}`);
  }
  if (data.size) throw new Error(`Unexpected data file: ${[...data.keys()].join(", ")}`);
  return { shards: shards.length, executions: workflows.length };
}

/** Opens the data files with the code browsers use. Structure alone does not
 * show that a file can be read, or that a graph is the one in the catalog. */
export async function verifyDataContents(files, catalog) {
  const json = path => JSON.parse(files.find(file => file.path === path).content.toString("utf8"));
  const load = path => tsImport(new URL(path, import.meta.url).href, import.meta.url);
  const { catalogDocuments, parseCatalog } = await load("../../packages/search/src/index.ts");
  const { PartitionedSearch } = await load("../../packages/search/src/partition.ts");
  const { buildSearchAssets } = await load("../../packages/search/src/build.ts");
  const { parseExecution, projectExecution, unpackExecution } = await load("../../packages/workflow-core/src/index.ts");
  const published = parseCatalog(json("vi/data/catalog.json"));
  const documents = catalogDocuments(published);
  // Every published field, facets included, has the value of its source entry.
  for (const list of ["workflows", "collections", "guides"]) {
    deepStrictEqual(published[list], published[list].map((entry, i) =>
      Object.fromEntries(Object.keys(entry).map(key => [key, catalog.discovery[list][i]?.[key]]))), `Static catalog differs from release catalog: ${list}`);
  }
  deepStrictEqual(documents, catalog.discovery.documents.map(({ id, kind, slug, title, summary, href }) => ({ id, kind, slug, title, summary, href })));
  const core = json("vi/data/search/core.json");
  // The build is deterministic: anything else than the same bytes is damage.
  const rebuilt = buildSearchAssets(catalog.discovery.documents, published.revision);
  [rebuilt.core, ...rebuilt.shards].forEach((body, i) => {
    const path = `vi/data/search/${i ? `terms-${i - 1}` : "core"}.json`;
    if (files.find(file => file.path === path)?.content.toString("utf8") !== body) throw new Error(`Search data differs from release catalog: ${path}`);
  });
  const search = new PartitionedSearch(core, documents, published.revision);
  for (const shard of core.bounds.keys()) search.addShard(shard, json(`vi/data/search/terms-${shard}.json`));
  for (const { id, title } of documents) {
    if (!search.search(title).some(result => result.id === id)) throw new Error(`Search data cannot find ${id} by its title`);
  }
  for (const { definition: workflow } of catalog.workflows) {
    deepStrictEqual(parseExecution(unpackExecution(json(`vi/data/execution/${workflow.id}.json`)), workflow.id),
      JSON.parse(JSON.stringify(projectExecution(workflow))), `Execution data differs from release catalog: ${workflow.id}`);
  }
}
