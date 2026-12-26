import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { DiscoveryData, DiscoveryDocument } from "@watlas/search";
import type { Workflow } from "@watlas/workflow-core";

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
};
// The generated catalog of the build under test, not the published one.
const catalog = JSON.parse(readFileSync(required("WATLAS_SCALE_CATALOG"), "utf8")) as
  { workflows: { definition: Workflow }[]; discovery: DiscoveryData };
export const definitions = catalog.workflows.map(entry => entry.definition);
export const { workflows, documents } = catalog.discovery;

// The web app deliberately has no direct search-engine dependency, so neither
// module nor types resolve from here. Declare only what the reference uses.
type Hit = Pick<DiscoveryDocument, "id" | "kind" | "href"> & { terms: string[] };
type Index = { addAll(documents: readonly DiscoveryDocument[]): void; search(query: string, options?: { combineWith: "OR" }): Hit[] };
type Engine = { new (options: object): Index; loadJSON(json: string, options: object): Index };
const MiniSearch = createRequire(new URL("../../../packages/search/package.json", import.meta.url))("minisearch") as Engine;

// Frozen Phase 11 index configuration, copied rather than imported: it is the
// reference that proves the partitioned search returns what one full index did.
const baselineOptions = {
  fields: ["title", "summary", "aliases", "domain", "topic", "intent", "tags", "tools"],
  storeFields: ["kind", "slug", "title", "summary", "href"],
  processTerm: (term: string) => term.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d"),
  stringifyField: (value: unknown) => Array.isArray(value) ? value.join(" ") : String(value),
  searchOptions: { boost: { title: 5, aliases: 3, topic: 2, intent: 2 }, prefix: true, fuzzy: 0.15, combineWith: "AND" },
};
const built = new MiniSearch(baselineOptions);
built.addAll(documents);
// Phase 11 readers searched the index after a JSON round trip, which fixes the
// order of equal scores. An index kept in memory orders some ties differently.
const index = MiniSearch.loadJSON(JSON.stringify(built), baselineOptions);
export const baseline = (query: string) => index.search(query);
export const baselineHrefs = (query: string) => baseline(query).map(result => result.href);

const core = JSON.parse(readFileSync(join(required("WATLAS_SCALE_DIST"), "vi/data/search/core.json"), "utf8")) as { bounds: string[] };
export const shardCount = core.bounds.length;
/** Shards holding a term that any word of the query matches, worked out from
 * the complete index instead of from the client under test. */
export function neededShards(query: string): string[] {
  const terms = new Set(index.search(query, { combineWith: "OR" }).flatMap(result => result.terms));
  const shards = new Set([...terms].map(term => core.bounds.filter(bound => bound <= term).length - 1));
  return [...shards].map(shard => `search/terms-${shard}`);
}

export function quantile(samples: readonly number[], q: number) {
  return Math.round([...samples].sort((a, b) => a - b)[Math.ceil(samples.length * q) - 1] * 10) / 10;
}
