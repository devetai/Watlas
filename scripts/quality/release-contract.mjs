// Exact contents of a built artifact: routes, page metadata, data files and
// the absence of lab fixtures. Shared by the release gate and the scale lab.
import { deepStrictEqual } from "node:assert/strict";
import { tsImport } from "tsx/esm/api";
import { inlineHashes, structuredDataTag } from "./static-headers.mjs";
import { REDIRECTS } from "../../apps/web/src/redirects.ts";
import { pageMetadata, createRobots, createSitemap, socialImage } from "../../apps/web/src/release-site.ts";

export const SYNTHETIC_ID = "lab-workflow-";
const EXPLORE_PAGE_SIZE = 30;

/** The library of every published language: Vietnamese, and what the catalog holds in translation (ADR-021). */
export const librariesOf = catalog => new Map([["vi", catalog], ...Object.entries(catalog.translations ?? {})]);
const homeOf = locale => locale === "vi" ? "/" : `/${locale}/`;
const localeOf = path => /^\/(en)\//.exec(path)?.[1] ?? "vi";
/** The same page in another language, unless it is one part of a longer list. Written here again on purpose. */
const counterpart = (path, locale) => /\/page\/\d+\/$/.test(path) ? null
  : path === homeOf(localeOf(path)) ? homeOf(locale) : `/${locale}/${path.split("/").slice(2).join("/")}`;

// Computed here rather than imported from the app: the gate must not agree with
// a page generator merely because both share one mistake.
export function explorePaths(workflows, domains, locale = "vi") {
  const list = (base, count) => Array.from({ length: Math.max(1, Math.ceil(count / EXPLORE_PAGE_SIZE)) },
    (_, i) => i ? `${base}page/${i + 1}/` : base);
  return [...list(`/${locale}/explore/`, workflows.length),
    ...domains.flatMap(({ id }) => list(`/${locale}/explore/${id}/`, workflows.filter(workflow => workflow.domain === id).length))];
}

/** No laboratory workflow may reach a release, in any file or in its source. */
export function rejectSynthetic(files, catalog) {
  if (JSON.stringify(catalog).includes(SYNTHETIC_ID)) throw new Error("Synthetic lab workflow in the release catalog");
  const file = files.find(entry => entry.path.includes(SYNTHETIC_ID) || entry.content.includes(SYNTHETIC_ID));
  if (file) throw new Error(`Synthetic lab workflow in release artifact: ${file.path}`);
}

// The only inline scripts a page may hold: the script of Head.astro (theme, view, load error) and the
// start signal of Astro's islands; their loader is a file. The CSP allows whatever hash the build contains,
// so a new inline script must fail here and be reviewed, for example after an
// Astro upgrade, before its hash is listed.
const reviewedScripts = new Set([
  "'sha256-xhZNvBPecsMVnoCrTBNZBhdrG5RU4J0XzPErdwgzRsc='",
  "'sha256-1BvDVWLr3QCC20uHhUDi27eDFVJpk1uMQJGIWKUks2I='"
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
  if (!own && /^\/(?:$|en\/$|(?:vi|en)\/(?:workflows|collections|guides)\/[^/]+\/$)/.test(path)) throw new Error(`Missing structured data in ${path}`);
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

/** Letters that only Vietnamese uses. */
const VIETNAMESE = /[\u0103\u0111\u0129\u0169\u01A1\u01B0\u1EA0-\u1EF9]|(?<!\p{L})(?!née(?!\p{L})|à(?:-| la ))(?=\p{L}*[àáâãèéêìíòóôõùúý])(?:ngh?|nh|gh|gi|kh|ph|qu|th|tr|ch|[bcdghklmnpqrstvx])?[aeiouyàáâãèéêìíòóôõùúý]{1,3}(?:ch|ng|nh|[cmnpt])?(?!\p{L})/iu;
/** A page in another language shows no Vietnamese, except where it says so with `lang="vi"`. */
export function verifyLanguage(html, path, dashboard = false) {
  const marked = html.normalize("NFC").replace(/<(a|p|span)\b[^>]*\slang="vi"[^>]*>[\s\S]*?<\/\1>/g, "");
  // My workflows also knows the titles without a translation: a reader may have saved them.
  const text = unescapeHtml(dashboard ? marked.replace(/<astro-island\b(?:[^>"']|"[^"]*"|'[^']*')*>/g, "") : marked);
  const found = VIETNAMESE.exec(text);
  if (found) throw new Error(`Vietnamese text in ${path}: "${text.slice(Math.max(0, found.index - 30), found.index + 30)}"`);
}

/** Every page names its own language and, when both may be indexed, exactly its counterparts. */
function verifyLocales(html, head, path, expected, locales, settings) {
  const own = localeOf(path);
  if (html.match(/<html\s+lang="([^"]+)"/)?.[1] !== own) throw new Error(`Wrong or missing language in ${path}`);
  if (own !== "vi") verifyLanguage(html, path, path === `/${own}/my-workflows/`);
  const canonical = page => page && expected.has(page) ? pageMetadata(settings, page).canonical : null;
  const pairs = path === "/404/" ? [] : locales.map(locale => [locale, canonical(locale === own ? path : counterpart(path, locale))]).filter(([, url]) => url);
  const wanted = canonical(path) && pairs.length > 1 ? [...pairs, ["x-default", pairs[0][1]]] : [];
  const links = [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(match => [match[1], match[2]]);
  if (JSON.stringify(links) !== JSON.stringify(wanted)) throw new Error(`Incorrect hreflang in ${path}`);
  if (path !== "/404/") for (const locale of locales) if (locale !== own) {
    // React writes hrefLang; HTML does not tell the two apart.
    const target = html.match(new RegExp(`<a\\b[^>]*\\shref="([^"]*)" href[Ll]ang="${locale}"`))?.[1];
    const same = counterpart(path, locale);
    if (!target || (same && expected.has(same) && target !== same)) throw new Error(`Language switch of ${path} does not lead to ${locale}`);
  }
}

export function verifyPages(files, catalog, taxonomy, settings) {
  const text = path => {
    const file = files.find(entry => entry.path === path);
    if (!file) throw new Error(`Missing release artifact: ${path}`);
    return file.content.toString("utf8");
  };
  const libraries = librariesOf(catalog);
  const locales = [...libraries.keys()];
  const all = new Set(["/404/", ...[...libraries].flatMap(([locale, { discovery }]) => [
    homeOf(locale), ...["my-workflows", "collections", "guides", "about"].map(page => `/${locale}/${page}/`),
    ...explorePaths(discovery.workflows, taxonomy.domains, locale),
    ...discovery.documents.map(document => document.href)
  ])]);
  const expected = new Set(all);
  // Two languages do not compete for the same search.
  const seen = new Map(locales.map(locale => [locale, { titles: new Set(), summaries: new Set() }]));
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
    const requireUnique = (value, known, label) => {
      const key = plain(value ?? "");
      if (!key || known.has(key)) throw new Error(`Missing or duplicate ${label} in ${path}`);
      known.add(key);
    };
    verifyLocales(html, head, path, all, locales, settings);
    const { titles, summaries } = seen.get(localeOf(path));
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
  if (!/^Third-party software[\s\S]*\nreact \d/.test(files.find(file => file.path === NOTICES)?.content.toString("utf8") ?? "") || locales.some(locale => !documents.get(`/${locale}/about/`)?.includes(`href="/${NOTICES}"`))) throw new Error("Missing third-party notices, or no link to them");
  if (text("robots.txt") !== createRobots(settings)) throw new Error("Incorrect robots.txt for build policy");
  if (text("sitemap.xml") !== createSitemap(settings, paths)) throw new Error("Sitemap is missing, contains unexpected URLs, or includes a noindex page");
  return paths.length;
}

/** The set of data files is exactly the one the catalog calls for, all from one
 * build: an orphan, a gap or a stale revision would break search or progress. */
export function verifyData(files, catalog) {
  const data = new Map(files.filter(file => /^[^/]+\/data\//.test(file.path) || file.path.endsWith(".json")).map(file => [file.path, file]));
  const take = path => {
    const file = data.get(path);
    if (!file) throw new Error(`Missing data file: ${path}`);
    data.delete(path);
    try { return JSON.parse(file.content.toString("utf8")); }
    catch { throw new Error(`Malformed data file: ${path}`); }
  };
  const ids = entries => entries.map(entry => entry.id).join();
  let shards = 0;
  for (const [locale, { discovery }] of librariesOf(catalog)) shards += verifyLibrary(locale, discovery, take, ids);
  // One graph for every language: progress cannot depend on the language of a page.
  for (const { id } of catalog.discovery.workflows) {
    if (take(`vi/data/execution/${id}.json`).id !== id) throw new Error(`Wrong execution data: ${id}`);
  }
  if (data.size) throw new Error(`Unexpected data file: ${[...data.keys()].join(", ")}`);
  return { shards, executions: catalog.discovery.workflows.length };
}

function verifyLibrary(locale, { workflows, collections, guides, documents }, take, ids) {
  const published = take(`${locale}/data/catalog.json`);
  for (const [name, source] of Object.entries({ workflows, collections, guides })) {
    if (!Array.isArray(published?.[name]?.id) || published[name].id.join() !== ids(source)) throw new Error(`Static catalog differs from release catalog: ${name}`);
  }
  if (!/^[a-f0-9]{16}$/.test(published.revision)) throw new Error("Invalid data revision");
  const core = take(`${locale}/data/search/core.json`);
  if (core.documentCount !== documents.length || !Array.isArray(core.bounds) || (core.bounds.length === 0) !== (typeof core.postings === "string")) {
    throw new Error("Invalid search core");
  }
  const shards = core.bounds.map((_bound, i) => take(`${locale}/data/search/terms-${i}.json`));
  if (shards.some((shard, i) => shard.shard !== i)) throw new Error("Misnumbered search shard");
  if ([core, ...shards].some(part => part.revision !== published.revision)) throw new Error("Data files have different revisions");
  return shards.length;
}

/** Opens the data files with the code browsers use. Structure alone does not
 * show that a file can be read, or that a graph is the one in the catalog. */
export async function verifyDataContents(files, catalog) {
  const json = path => JSON.parse(files.find(file => file.path === path).content.toString("utf8"));
  const load = path => tsImport(new URL(path, import.meta.url).href, import.meta.url);
  const { catalogDocuments, parseCatalog } = await load("../../packages/search/src/index.ts");
  const { PartitionedSearch } = await load("../../packages/search/src/partition.ts");
  const { buildSearchAssets } = await load("../../packages/search/src/build.ts");
  const { parseExecution, projectExecution, stepNames, unpackExecution } = await load("../../packages/workflow-core/src/index.ts");
  for (const [locale, { discovery }] of librariesOf(catalog)) {
    const at = path => `${locale}/data/${path}`;
    const published = parseCatalog(json(at("catalog.json")));
    const documents = catalogDocuments(published, locale);
    // Every published field, facets included, has the value of its source entry.
    for (const list of ["workflows", "collections", "guides"]) {
      deepStrictEqual(published[list], published[list].map((entry, i) =>
        Object.fromEntries(Object.keys(entry).map(key => [key, discovery[list][i]?.[key]]))), `Static catalog differs from release catalog: ${list}`);
    }
    deepStrictEqual(documents, discovery.documents.map(({ id, kind, slug, title, summary, href }) => ({ id, kind, slug, title, summary, href })));
    const core = json(at("search/core.json"));
    // The build is deterministic: anything else than the same bytes is damage.
    const rebuilt = buildSearchAssets(discovery.documents, published.revision, undefined, locale);
    [rebuilt.core, ...rebuilt.shards].forEach((body, i) => {
      const path = at(`search/${i ? `terms-${i - 1}` : "core"}.json`);
      if (files.find(file => file.path === path)?.content.toString("utf8") !== body) throw new Error(`Search data differs from release catalog: ${path}`);
    });
    const search = new PartitionedSearch(core, documents, published.revision, locale);
    for (const shard of core.bounds.keys()) search.addShard(shard, json(at(`search/terms-${shard}.json`)));
    for (const { id, title } of documents) {
      if (!search.search(title).some(result => result.id === id)) throw new Error(`Search data cannot find ${id} by its title in ${locale}`);
    }
  }
  const graphs = new Map(catalog.workflows.map(({ definition }) => [definition.id, projectExecution(definition)]));
  for (const [locale, { workflows }] of librariesOf(catalog)) for (const { definition } of workflows) {
    deepStrictEqual(projectExecution(definition), graphs.get(definition.id), `The translation to ${locale} changes the graph of ${definition.id}`);
  }
  for (const { definition: workflow } of catalog.workflows) {
    deepStrictEqual(parseExecution(unpackExecution(json(`vi/data/execution/${workflow.id}.json`)), workflow.id),
      JSON.parse(JSON.stringify(projectExecution(workflow))), `Execution data differs from release catalog: ${workflow.id}`);
    const names = Object.fromEntries([...librariesOf(catalog)].flatMap(([locale, { workflows }]) => {
      const own = workflows.find(({ definition }) => definition.id === workflow.id)?.definition;
      return own ? [[locale, workflow.nodes.map(({ id }) => own.nodes.find(node => node.id === id).label)]] : [];
    }));
    deepStrictEqual(stepNames(json(`vi/data/execution/${workflow.id}.json`)), names, `Names of steps differ from release catalog: ${workflow.id}`);
  }
}
