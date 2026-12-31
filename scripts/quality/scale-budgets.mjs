// One source of truth for release and scale-lab budgets (ADR-016). Measured
// values, headroom and rationale: docs/development/SCALE_READINESS.md.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import ts from "typescript";

const kib = 1024;

// `visit`: gzip bytes one reader downloads. `build`: size of the whole artifact.
// Limits that predate Phase 12 are never raised for the published 30 tier:
// JS/CSS totals, ordinary and dashboard HTML (18 KiB), raw total, and the 12 KiB
// first-search cap that vi/search-index.json had. CSS is counted with the CSS inside HTML (ADR-025). The owner raised the CSS limits,
// HTML of Explore, and raw total and files of the 100 tier on 31 December 2026 (ADR-027), and on the same day
// the data of one workflow, which now names its steps (ADR-017), and the
// script of My workflows from 92 to 104 KiB (ADR-027).
const visit = {
  htmlMax: 18 * kib, dashboardHtml: 18 * kib, exploreHtml: 10 * kib,
  jsHome: 92 * kib, jsExplore: 92 * kib, jsWorkflow: 200 * kib, jsDashboard: 104 * kib, cssPage: 10 * kib,
  executionMax: 1 * kib,
};
const build = { jsGzipTotal: 230 * kib, cssGzipTotal: 40 * kib };
export const tiers = [
  // No shard at all: the whole index must fit the first search.
  { workflows: 30, buildMs: 60_000,
    visit: { ...visit, firstSearch: 12 * kib, shardMax: 0, searchAll: 12 * kib, catalog: 4.75 * kib },
    build: { ...build, rawTotal: 2560 * kib, files: 120, routes: 180 } },
  { workflows: 100, buildMs: 90_000,
    visit: { ...visit, firstSearch: 26 * kib, shardMax: 2.5 * kib, searchAll: 26 * kib, catalog: 12.5 * kib },
    build: { ...build, rawTotal: 6144 * kib, files: 300, routes: 440 } },
  { workflows: 300, buildMs: 120_000,
    visit: { ...visit, firstSearch: 40 * kib, shardMax: 2.5 * kib, searchAll: 68 * kib, catalog: 34 * kib },
    build: { ...build, rawTotal: 15_000 * kib, files: 800, routes: 1200 } },
];

/** The smallest reviewed tier that holds the corpus. A larger corpus has no
 * measured budget and must not be released. */
export function tierFor(workflows) {
  if (!Number.isSafeInteger(workflows) || workflows < 1) throw new Error("Invalid workflow count");
  const tier = tiers.find(item => workflows <= item.workflows);
  if (!tier) throw new Error(`No reviewed scalability tier for ${workflows} workflows`);
  return tier;
}

export function readArtifact(dist, prefix = "") {
  return readdirSync(join(dist, prefix), { withFileTypes: true }).flatMap(entry => {
    const path = `${prefix}${entry.name}`;
    if (entry.isDirectory()) return readArtifact(dist, `${path}/`);
    if (!entry.isFile()) throw new Error(`Unexpected release artifact: ${path}`);
    const content = readFileSync(join(dist, path));
    return [{ path, raw: content.length, gzip: gzipSync(content, { level: 9 }).length, content }];
  });
}

/** Astro's island loader, as reviewed. It imports what the attributes of an island name, and pageAssets counts those from the page itself. */
const islandLoader = "xKBggZ2csD5Lp4tQr9izOLUTCZc1Nf4gged/rUHQ2+Y=";

/** Module specifiers of one built chunk. Static imports load with the page;
 * dynamic imports load on demand. */
export function moduleImports(source, name = "chunk.js") {
  const result = { static: [], dynamic: [] };
  if (createHash("sha256").update(source).digest("base64") === islandLoader) return result;
  const literal = node => {
    if (!node || !ts.isStringLiteralLike(node)) throw new Error(`Non-literal module import in ${name}`);
    return node.text;
  };
  const visitNode = node => {
    if (ts.isImportDeclaration(node) || (ts.isExportDeclaration(node) && node.moduleSpecifier)) {
      result.static.push(literal(node.moduleSpecifier));
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      result.dynamic.push(literal(node.arguments[0]));
    }
    ts.forEachChild(node, visitNode);
  };
  visitNode(ts.createSourceFile(name, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS));
  return result;
}

const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find(value => value !== undefined);
const resolvePath = (specifier, from) => {
  const url = new URL(specifier, `https://artifact.invalid/${from}`);
  if (url.origin !== "https://artifact.invalid") throw new Error(`External asset ${specifier} in ${from}`);
  return url.pathname.slice(1);
};

const packed = content => content.length ? gzipSync(content, { level: 9 }).length : 0;

/** CSS that stands in the HTML itself: style blocks and style attributes, without scripts and the data of islands. */
export function inlineCss(html) {
  const text = html.replace(/<script\b[\s\S]*?<\/script\s*>/gi, "");
  const blocks = [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map(match => match[1]);
  const attributes = [...text.replace(/<style\b[\s\S]*?<\/style\s*>/gi, "").matchAll(/<[a-z][\w-]*(?=\s)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)]
    .flatMap(([, list]) => [...list.matchAll(/([^\s=>"'\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)])
    .flatMap(([, name, ...values]) => name.toLowerCase() === "style" ? values.find(value => value !== undefined) ?? [] : []);
  return { blocks, attributes };
}

/** Style sheets that a built script names: the bundler loads them together with the chunk they belong to. */
const cssOf = source => [...source.matchAll(/["'`]\/?(_astro\/[\w./-]+\.css)["'`]/g)].map(match => match[1]);

/** Files that every visit to one built page loads, without executing it. */
export function pageAssets(page, byPath, imports = new Map()) {
  const html = page.content.toString("utf8");
  const importsOf = path => {
    if (!imports.has(path)) {
      const file = byPath.get(path);
      if (!file) throw new Error(`Missing asset ${path} for ${page.path}`);
      imports.set(path, moduleImports(file.content.toString("utf8"), path));
    }
    return imports.get(path);
  };
  const entries = [];
  const css = new Set();
  const lazyEntries = [];
  for (const [tag] of html.matchAll(/<(?:astro-island|link)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
    if (/^<link/i.test(tag)) {
      const rel = attribute(tag, "rel")?.toLowerCase().split(/\s+/) ?? [];
      if (rel.includes("stylesheet")) css.add(resolvePath(attribute(tag, "href"), page.path));
      if (rel.includes("modulepreload")) entries.push(resolvePath(attribute(tag, "href"), page.path));
    } else {
      for (const name of ["component-url", "renderer-url", "before-hydration-url"]) {
        const value = attribute(tag, name);
        if (value) entries.push(resolvePath(value, page.path));
      }
    }
  }
  for (const [, attributes, body] of html.matchAll(/<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>/gi)) {
    const src = attribute(attributes, "src");
    if (src) entries.push(resolvePath(src, page.path));
    else if (attribute(attributes, "type") === "module") {
      const inline = moduleImports(body, page.path);
      entries.push(...inline.static.map(specifier => resolvePath(specifier, page.path)));
      lazyEntries.push(...inline.dynamic.map(specifier => resolvePath(specifier, page.path)));
    }
  }
  const follow = (start, seen) => {
    const queue = [...start];
    for (let path = queue.pop(); path !== undefined; path = queue.pop()) {
      if (seen.has(path)) continue;
      seen.add(path);
      const { static: next, dynamic } = importsOf(path);
      queue.push(...next.map(specifier => resolvePath(specifier, path)));
      lazyEntries.push(...dynamic.map(specifier => resolvePath(specifier, path)));
    }
    return seen;
  };
  const js = follow(entries, new Set());
  // Chunks behind import(), including what they themselves import; never those
  // the page has already loaded.
  const lazy = new Set();
  while (lazyEntries.length) follow([lazyEntries.pop()], lazy);
  // What the first scripts bring belongs to the page. What comes only after an act of the reader is told apart, but both count.
  for (const path of js) for (const sheet of cssOf(byPath.get(path).content.toString("utf8"))) css.add(sheet);
  const lazyCss = new Set([...lazy].flatMap(path => cssOf(byPath.get(path).content.toString("utf8"))).filter(path => !css.has(path)));
  for (const path of [...css, ...lazyCss]) if (!byPath.has(path)) throw new Error(`Missing asset ${path} for ${page.path}`);
  return { js: [...js], lazy: [...lazy].filter(path => !js.has(path)), css: [...css], lazyCss: [...lazyCss], inline: inlineCss(html) };
}

/** Files and host routes of one language. The source also answers for everything that has no language: the
 * home page, the error page, scripts and styles. Together the languages hold each file and route once. */
const others = locales => locales.filter(locale => locale !== "vi");
const startsWith = (path, locale) => path?.startsWith(`/${locale}/`);
const inLocale = (path, locale, locales) => locale === "vi" ? !others(locales).some(other => startsWith(path, other)) : startsWith(path, locale);

/** One language as its readers and the host see it, so that every language meets the budgets of its own size
 * (ADR-021). `routes` comes from buildVercelConfig, the same code that deploys them. */
export function measureArtifact(all, routes, locale = "vi", locales = ["vi"]) {
  // A style sheet that brings another one would hide it from the count of a page.
  for (const file of all) if (file.path.endsWith(".css") && /@import\b/i.test(file.content.toString("utf8"))) throw new Error(`@import in ${file.path}: CSS that no page would count`);
  const files = all.filter(file => inLocale(`/${file.path}`, locale, locales));
  const byPath = new Map(all.map(file => [file.path, file]));
  const dashboardPage = `${locale}/my-workflows/index.html`;
  const sum = items => items.reduce((total, file) => total + file.gzip, 0);
  const max = items => Math.max(...items.map(file => file.gzip));
  const get = path => {
    const file = byPath.get(path);
    if (!file) throw new Error(`Missing release artifact: ${path}`);
    return file;
  };
  const pages = files.filter(file => file.path.endsWith(".html"));
  const explore = pages.filter(file => file.path.startsWith(`${locale}/explore/`));
  const imports = new Map();
  const load = group => {
    if (!group.length) throw new Error("Missing page type");
    const assets = group.map(page => pageAssets(page, byPath, imports));
    const largest = kind => Math.max(...assets.map(item => sum(item[kind].map(get))));
    return { js: largest("js"), lazy: largest("lazy") };
  };
  // CSS of a page (ADR-025): every linked or loaded file packed by itself, as it travels, and all CSS inside the HTML packed as one text. Each file once.
  const styles = pages.map(page => {
    const { css, lazyCss, inline } = pageAssets(page, byPath, imports);
    const inHtml = packed([...inline.blocks, ...inline.attributes].join("\n"));
    return { path: page.path, files: sum(css.map(get)), later: sum(lazyCss.map(get)), inHtml, blocks: inline.blocks };
  });
  const whole = page => page.files + page.later + page.inHtml;
  const heaviest = styles.reduce((a, b) => whole(b) > whole(a) ? b : a);
  // The same for a style sheet that no page and no script names in a way that is understood here.
  const claimed = new Set(all.filter(file => file.path.endsWith(".html")).flatMap(page => {
    const { css, lazyCss } = pageAssets(page, byPath, imports);
    return [...css, ...lazyCss];
  }));
  const hidden = all.filter(file => file.path.endsWith(".css") && !claimed.has(file.path)).map(({ path }) => path);
  if (hidden.length) throw new Error(`CSS that no page counts: ${hidden.join(", ")}`);
  const distinct = [...new Set(styles.flatMap(page => page.blocks))].reduce((total, block) => total + packed(block), 0);
  const types = {
    Home: load([get(locale === "vi" ? "index.html" : `${locale}/index.html`)]), Explore: load(explore),
    Workflow: load(pages.filter(file => file.path.startsWith(`${locale}/workflows/`))), Dashboard: load([get(dashboardPage)]),
  };
  const catalog = get(`${locale}/data/catalog.json`).gzip;
  const firstSearch = catalog + get(`${locale}/data/search/core.json`).gzip;
  const shards = files.filter(file => file.path.startsWith(`${locale}/data/search/terms-`));
  return {
    visit: {
      htmlMax: max(pages.filter(file => file.path !== dashboardPage)), dashboardHtml: get(dashboardPage).gzip, exploreHtml: max(explore),
      ...Object.fromEntries(Object.entries(types).map(([name, { js }]) => [`js${name}`, js])),
      cssPage: whole(heaviest), firstSearch, shardMax: shards.length ? max(shards) : 0, searchAll: firstSearch + sum(shards),
      catalog, executionMax: max(all.filter(file => file.path.startsWith("vi/data/execution/"))),
    },
    build: {
      jsGzipTotal: sum(all.filter(file => /\.[cm]?js$/.test(file.path))), cssGzipTotal: sum(all.filter(file => file.path.endsWith(".css"))) + distinct,
      rawTotal: files.reduce((total, file) => total + file.raw, 0), files: files.length,
      routes: routes.filter(route => inLocale(route.dest ?? route.headers?.Location ?? "/", locale, locales)).length,
    },
    // Reported, not budgeted: on-demand code is still bounded by jsGzipTotal.
    cssOfPages: styles.map(({ blocks: _, ...page }) => ({ ...page, all: whole(page) })).sort((a, b) => b.all - a.all),
    lazyJs: Object.fromEntries(Object.entries(types).map(([name, { lazy }]) => [name.toLowerCase(), lazy])),
  };
}

/** Every budget with its result. A metric without a finite value fails. */
export function evaluateBudgets(actual, tier) {
  return ["visit", "build"].flatMap(group => Object.entries(tier[group]).map(([metric, limit]) => {
    const value = actual[group]?.[metric];
    return { group, metric, value, limit, passed: Number.isFinite(value) && value <= limit };
  }));
}
