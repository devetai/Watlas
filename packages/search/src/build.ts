import MiniSearch, { type AsPlainObject } from "minisearch";
import { searchIndexOptions, searchIndexOptionsFor } from "./engine";
import type { DiscoveryDocument } from "./metadata";
import { byCodeUnit, encodePosting, LIST_SEPARATOR, SEARCH_DATA_FORMAT, type FieldPostings, type SearchCore } from "./partition";

// Build-time side of the term-partitioned search data (ADR-013).

// Below this raw size an extra round trip costs more than it saves: keep all
// postings inside the core. See the measurements in SCALE_READINESS.md.
export const INLINE_POSTINGS_BYTES = 16_384;
export const SHARD_TARGET_BYTES = 4_096;
export type SearchAssets = { core: string; shards: string[] };

const fields = searchIndexOptions.fields;

export function buildSearchAssets(documents: readonly DiscoveryDocument[], revision: string,
  limits = { inline: INLINE_POSTINGS_BYTES, shard: SHARD_TARGET_BYTES }, locale = "vi"): SearchAssets {
  const index = new MiniSearch<DiscoveryDocument>(searchIndexOptionsFor(locale));
  index.addAll([...documents]);
  // Integer-keyed objects in the serialized form fix the document/field order.
  const plain: AsPlainObject = JSON.parse(JSON.stringify(index));
  const postings = new Map(plain.index.map(([term, data]) => [term, encodePosting(data as FieldPostings)]));
  const terms = plain.index.map(([term]) => term);
  if (terms.some(term => term.includes(LIST_SEPARATOR))) throw new Error("A search term contains the list separator");
  const sorted = [...terms].sort(byCodeUnit);
  const core: SearchCore = {
    format: SEARCH_DATA_FORMAT, revision,
    documentCount: plain.documentCount,
    // A field no document uses has no average (and can never be matched).
    averageFieldLength: fields.map((_field, id) => plain.averageFieldLength[id] ?? 0),
    fieldLength: fields.map((_field, field) =>
      documents.map((_document, id) => plain.fieldLength[id]?.[field as never] ?? "").join(LIST_SEPARATOR)),
    terms: terms.join(LIST_SEPARATOR), bounds: [],
  };
  const encoded = sorted.map(term => postings.get(term) as string);
  const total = encoded.reduce((sum, value) => sum + value.length + 1, 0);
  if (total <= limits.inline) {
    return { core: JSON.stringify({ ...core, postings: encoded.join(LIST_SEPARATOR) }), shards: [] };
  }
  const groups: string[][] = [];
  let size = Number.POSITIVE_INFINITY;
  for (const [position, value] of encoded.entries()) {
    if (size + value.length + 1 > limits.shard) {
      groups.push([]);
      core.bounds.push(sorted[position]);
      size = 0;
    }
    groups[groups.length - 1].push(value);
    size += value.length + 1;
  }
  return {
    core: JSON.stringify(core),
    shards: groups.map((group, shard) =>
      JSON.stringify({ format: SEARCH_DATA_FORMAT, revision, shard, postings: group.join(LIST_SEPARATOR) })),
  };
}
