import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readReleaseSettings } from "../../apps/web/src/release-site.ts";
import { buildVercelConfig } from "../release/vercel-output.mjs";
import { rejectSynthetic, verifyData, verifyDataContents, verifyPages } from "./release-contract.mjs";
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

const tier = tierFor(catalog.discovery.workflows.length);
const { routes } = await buildVercelConfig(dist, files, "public-access");
const actual = measureArtifact(files, routes.length);
const results = evaluateBudgets(actual, tier);
for (const { group, metric, value, limit } of results) console.log(`${group}.${metric}: ${value} / ${limit}`);
console.log(`On-demand JS by page type: ${JSON.stringify(actual.lazyJs)}`);
const failed = results.filter(result => !result.passed);
if (failed.length) throw new Error(`Release artifact budget exceeded: ${failed.map(result => result.metric).join(", ")}`);
console.log(`Release artifact budgets: PASS (tier ${tier.workflows})`);
