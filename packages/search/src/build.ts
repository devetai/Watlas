import MiniSearch, { type AsPlainObject } from "minisearch";
import { searchIndexOptions } from "./engine";
import type { DiscoveryDocument } from "./metadata";
import { byCodeUnit, SEARCH_DATA_FORMAT, type FieldPostings, type Posting, type SearchCore } from "./partition";

// Build-time side of the term-partitioned search data (ADR-013).

// Below this raw size an extra round trip costs more than it saves: keep all
// postings inside the core. See the measurements in SCALE_READINESS.md.
export const INLINE_POSTINGS_BYTES = 49_152;
export const SHARD_TARGET_BYTES = 8_192;
export type SearchAssets = { core: string; shards: string[] };

const fields = searchIndexOptions.fields;

function encodePosting(data: FieldPostings): Posting {
  return Object.entries(data).flatMap(([field, documents]) => {
    let previous = 0;
    return [Number(field), Object.entries(documents).flatMap(([id, frequency]) => {
      const delta = Number(id) - previous;
      previous = Number(id);
      return [delta, frequency];
    })];
  });
}

export function buildSearchAssets(documents: readonly DiscoveryDocument[], revision: string,
  limits = { inline: INLINE_POSTINGS_BYTES, shard: SHARD_TARGET_BYTES }): SearchAssets {
  const index = new MiniSearch<DiscoveryDocument>(searchIndexOptions);
  index.addAll([...documents]);
  // Integer-keyed objects in the serialized form fix the document/field order.
  const plain: AsPlainObject = JSON.parse(JSON.stringify(index));
  const postings = new Map(plain.index.map(([term, data]) => [term, encodePosting(data as FieldPostings)]));
  const terms = plain.index.map(([term]) => term);
  const sorted = [...terms].sort(byCodeUnit);
  const core: SearchCore = {
    format: SEARCH_DATA_FORMAT, revision,
    documentCount: plain.documentCount,
    // A field no document uses has no average (and can never be matched).
    averageFieldLength: fields.map((_field, id) => plain.averageFieldLength[id] ?? 0),
    fieldLength: documents.map((_document, id) =>
      fields.map((_field, field) => plain.fieldLength[id]?.[field as never] ?? null)),
    terms, bounds: [],
  };
  const encoded = sorted.map(term => JSON.stringify(postings.get(term)));
  const total = encoded.reduce((sum, value) => sum + value.length + 1, 0);
  if (total <= limits.inline) {
    return { core: JSON.stringify({ ...core, postings: sorted.map(term => postings.get(term)) }), shards: [] };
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
      `{"format":${SEARCH_DATA_FORMAT},"revision":${JSON.stringify(revision)},"shard":${shard},"postings":[${group.join(",")}]}`),
  };
}
