import MiniSearch, { type Options } from "minisearch";
import { buildSearchAssets } from "../../src/build";
import { PartitionedSearch } from "../../src/partition";
import { normalize, normalizeEnglish, type DiscoveryDocument, type SearchDocumentResult } from "../../src/index";

export const toResult = ({ id, kind, slug, title, summary, href }: DiscoveryDocument): SearchDocumentResult =>
  ({ id, kind, slug, title, summary, href });

type Assets = ReturnType<typeof buildSearchAssets>;
export const openPartitioned = (documents: readonly DiscoveryDocument[], limits?: { inline: number; shard: number }, locale = "vi") =>
  openClient(documents, buildSearchAssets(documents, "test-revision", limits, locale), locale);

/** A cold client over built assets. Loads shards on demand exactly like the browser data client. */
export function openClient(documents: readonly DiscoveryDocument[], assets: Assets, locale = "vi") {
  const engine = new PartitionedSearch(JSON.parse(assets.core), documents.map(toResult), "test-revision", locale);
  const loaded = new Set<number>();
  const search = (query: string) => {
    for (const shard of engine.missingShards(query)) {
      engine.addShard(shard, JSON.parse(assets.shards[shard]));
      loaded.add(shard);
    }
    return engine.search(query);
  };
  return { assets, engine, loaded, search };
}

// Frozen copy of the Phase 11 production index configuration. Do not derive it
// from src: it is the reference that proves ranking has not changed.
const baselineOptions: Options<DiscoveryDocument> = {
  fields: ["title", "summary", "aliases", "domain", "topic", "intent", "tags", "tools"],
  storeFields: ["kind", "slug", "title", "summary", "href"],
  processTerm: normalize,
  stringifyField: value => Array.isArray(value) ? value.join(" ") : String(value),
  searchOptions: { boost: { title: 5, aliases: 3, topic: 2, intent: 2 }, prefix: true, fuzzy: 0.15, combineWith: "AND" },
};
export function openBaseline(documents: readonly DiscoveryDocument[], locale = "vi") {
  const options = locale === "en" ? { ...baselineOptions, processTerm: normalizeEnglish } : baselineOptions;
  const index = new MiniSearch<DiscoveryDocument>(options);
  index.addAll([...documents]);
  const serialized = JSON.stringify(index);
  const loaded = MiniSearch.loadJSON<DiscoveryDocument>(serialized, options);
  const search = (query: string) => {
    const q = query.trim().slice(0, 200);
    return q ? loaded.search(q).map(({ id, kind, slug, title, summary, href }) => ({ id, kind, slug, title, summary, href })) : [];
  };
  return { serialized, search };
}
