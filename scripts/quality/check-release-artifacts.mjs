import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readReleaseSettings } from "../../apps/web/src/release-site.ts";
import { buildVercelConfig } from "../release/vercel-output.mjs";
import { librariesOf, rejectSynthetic, verifyData, verifyDataContents, verifyPages } from "./release-contract.mjs";
import { evaluateBudgets, measureArtifact, readArtifact, tierFor } from "./scale-budgets.mjs";

const dist = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL("../../apps/web/dist/", import.meta.url));
const settings = readReleaseSettings(process.env);
const readJson = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const taxonomy = readJson("../../packages/search/src/taxonomy.json");
const catalog = readJson("../../generated/catalog.json");

const files = readArtifact(dist);
rejectSynthetic(files, catalog);
const pages = verifyPages(files, catalog, taxonomy, settings);
console.log(`Release artifact metadata: PASS (${pages} pages, ${settings.publicIndexing ? "public" : "private preview"} policy)`);
const data = verifyData(files, catalog);
await verifyDataContents(files, catalog);
console.log(`Release data files: PASS (catalog, core, ${data.shards} shards, ${data.executions} execution files)`);

const { routes } = await buildVercelConfig(dist, files, "public-access");
const libraries = librariesOf(catalog);
console.log(`Whole artifact: ${files.length} files, ${files.reduce((total, file) => total + file.raw, 0)} bytes, ${routes.length} host routes, languages ${[...libraries.keys()].join(", ")}`);
const failed = [];
for (const [locale, { discovery }] of libraries) {
  const tier = tierFor(discovery.workflows.length);
  const actual = measureArtifact(files, routes, locale, [...libraries.keys()]);
  for (const { group, metric, value, limit, passed } of evaluateBudgets(actual, tier)) {
    console.log(`${locale} ${group}.${metric}: ${value} / ${limit}`);
    if (!passed) failed.push(`${locale} ${metric}`);
  }
  // One line for each kind of page: the heaviest page of that kind.
  const kinds = new Map();
  for (const page of actual.cssOfPages) {
    const kind = page.path.replace(/^(?:vi|en)\//, "").replace(/^([a-z-]+)\/.+\/index\.html$/, "$1/*");
    if (!kinds.has(kind)) kinds.set(kind, page);
  }
  for (const [kind, { files: linked, later, inHtml, all }] of kinds) console.log(`${locale} css ${kind}: ${all} (files ${linked}, after an act ${later}, inside HTML ${inHtml})`);
  console.log(`${locale}: ${discovery.workflows.length} workflows, tier ${tier.workflows}; on-demand JS by page type: ${JSON.stringify(actual.lazyJs)}`);
}
if (routes.length >= 2048) failed.push("host routes per deployment");
if (failed.length) throw new Error(`Release artifact budget exceeded: ${failed.join(", ")}`);
console.log("Release artifact budgets: PASS");
