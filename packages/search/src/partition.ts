import MiniSearch, { type Options } from "minisearch";
import { matchOptions, searchIndexOptions, searchIndexOptionsFor, type SearchDocumentResult } from "./engine";
import type { DiscoveryDocument } from "./metadata";
import { tidyQuery } from "./query";

// Client side of the term-partitioned search data (ADR-013). Relevance uses
// corpus-wide statistics (document count, field lengths, per-term document
// frequency), so documents are never split: that would change BM25 scores.
// Postings are split by *term* instead. The core lists every term, which tells
// the client exactly which posting shards a query needs before it can run.

// Increase when the encoding, fields or term normalization change: an open page
// keeps its old code and must reject data it would misread.
export const SEARCH_DATA_FORMAT = 2;

// Lists travel as one delimited string: with short values, JSON punctuation
// was most of the download (ADR-017). A posting reads "12aab3c": document 12 has
// the term twice in field a and once in b; document 15 has it once in c.
export const LIST_SEPARATOR = " ";
const fieldLetter = (field: number) => String.fromCharCode(97 + field);
export type SearchCore = {
  format: number;
  revision: string;
  documentCount: number;
  averageFieldLength: number[];
  // One string per field with a value per document; empty when it has no such text.
  fieldLength: string[];
  // Original insertion order: it determines ordering between equal scores.
  terms: string;
  // First term (in code-unit order) of every shard. Empty: postings are inline.
  bounds: string[];
  postings?: string;
};
export type FieldPostings = Record<string, Record<string, number>>;

const fields = searchIndexOptions.fields;
const fieldIds = Object.fromEntries(fields.map((field, id) => [field, id]));
export const byCodeUnit = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function malformed(detail: string): never {
  throw new Error(`Malformed search data: ${detail}`);
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** Build side of `decodePosting`. Field and document numbers ascend. */
export function encodePosting(data: FieldPostings): string {
  const byDocument = new Map<number, string>();
  for (const [field, documents] of Object.entries(data)) {
    for (const [id, frequency] of Object.entries(documents)) {
      byDocument.set(Number(id), (byDocument.get(Number(id)) ?? "") + fieldLetter(Number(field)).repeat(frequency));
    }
  }
  let previous = 0;
  return [...byDocument].sort(([a], [b]) => a - b).map(([id, letters]) => {
    const delta = id - previous;
    previous = id;
    return `${delta}${letters}`;
  }).join("");
}

const postingPattern = new RegExp(`^(?:\\d+[a-${fieldLetter(fields.length - 1)}]+)+$`);

function decodePosting(value: string, documentCount: number): FieldPostings {
  if (!postingPattern.test(value)) malformed("posting");
  const result: FieldPostings = {};
  let id = 0;
  for (const [index, [, delta, letters]] of [...value.matchAll(/(\d+)(\D+)/g)].entries()) {
    if (index > 0 && Number(delta) === 0) malformed("posting pair");
    id += Number(delta);
    if (!isCount(id) || id >= documentCount) malformed("posting document");
    for (const letter of letters) {
      const field = letter.charCodeAt(0) - 97;
      result[field] ??= {};
      const documents = result[field];
      documents[id] = (documents[id] ?? 0) + 1;
    }
  }
  return result;
}

type DecodedCore = Omit<SearchCore, "terms" | "fieldLength"> & { terms: string[]; fieldLength: (number | null)[][] };

function parseCore(raw: unknown, documentCount: number, revision: string): DecodedCore {
  if (!isRecord(raw) || raw.format !== SEARCH_DATA_FORMAT || typeof raw.revision !== "string" || !raw.revision) malformed("core header");
  // Compare revisions first: different deployments may also differ in size.
  if (raw.revision !== revision) throw new SearchRevisionError();
  if (raw.documentCount !== documentCount) malformed("document count");
  const { averageFieldLength, fieldLength, bounds, postings } = raw;
  if (!Array.isArray(averageFieldLength) || averageFieldLength.length !== fields.length ||
      !averageFieldLength.every(value => typeof value === "number" && Number.isFinite(value))) malformed("average field length");
  if (!Array.isArray(fieldLength) || fieldLength.length !== fields.length) malformed("field length");
  const columns = fieldLength.map(column => {
    const values = typeof column === "string" ? column.split(LIST_SEPARATOR) : [];
    if (values.length !== documentCount || !values.every(value => /^\d{0,9}$/.test(value))) malformed("field length");
    return values.map(value => value === "" ? null : Number(value));
  });
  const terms = typeof raw.terms === "string" ? raw.terms.split(LIST_SEPARATOR) : [];
  if (!terms.length || !terms.every(Boolean) || new Set(terms).size !== terms.length) malformed("terms");
  if (!Array.isArray(bounds) || !bounds.every((bound, i) => typeof bound === "string" && (i === 0 || bounds[i - 1] < bound)) ||
      (bounds.length === 0) !== (typeof postings === "string")) malformed("shard bounds");
  return {
    ...raw as SearchCore, terms,
    fieldLength: Array.from({ length: documentCount }, (_, id) => columns.map(column => column[id])),
  };
}

/** Searches a corpus whose postings arrive in shards. `search` refuses to run
 * until every shard the query depends on is present, so a caller can never
 * observe a partial or wrongly ranked result. */
export class PartitionedSearch {
  private readonly documents: readonly SearchDocumentResult[];
  private readonly core: DecodedCore;
  private readonly shardTerms: string[][];
  private readonly shardOf = new Map<string, number>();
  private readonly loaded = new Set<number>();
  private readonly postings = new Map<string, FieldPostings>();
  private readonly vocabulary: MiniSearch<{ id: number; term: string }>;
  private readonly options: Options<DiscoveryDocument>;
  private engine: MiniSearch<DiscoveryDocument> | null = null;

  /** `documents` and `revision` come from the catalog the core belongs to; `locale` is the language of both. */
  constructor(raw: unknown, documents: readonly SearchDocumentResult[], revision: string, locale = "vi") {
    this.options = searchIndexOptionsFor(locale);
    this.documents = documents;
    this.core = parseCore(raw, documents.length, revision);
    const { terms, bounds, postings } = this.core;
    const sorted = [...terms].sort(byCodeUnit);
    if (bounds.length && bounds[0] !== sorted[0]) malformed("first shard bound");
    this.shardTerms = Array.from({ length: Math.max(1, bounds.length) }, () => []);
    let shard = 0;
    for (const term of sorted) {
      while (shard + 1 < bounds.length && term >= bounds[shard + 1]) shard++;
      this.shardTerms[shard].push(term);
      this.shardOf.set(term, shard);
    }
    // One entry per term, matched by the real engine with the real options:
    // exact, prefix and fuzzy rules are not re-implemented here.
    this.vocabulary = new MiniSearch({
      fields: ["term"], tokenize: term => [term], processTerm: term => term,
      searchOptions: {
        ...matchOptions, combineWith: "OR",
        tokenize: MiniSearch.getDefault("tokenize"), processTerm: this.options.processTerm,
      },
    });
    this.vocabulary.addAll(terms.map((term, id) => ({ id, term })));
    if (postings !== undefined) this.store(0, postings);
  }

  /** Shards that must be added before `search(query)` can run. */
  missingShards(query: string): number[] {
    const needed = new Set<number>();
    for (const { id } of this.vocabulary.search(tidyQuery(query))) {
      const shard = this.shardOf.get(this.core.terms[id as number]) ?? malformed("unknown term");
      if (!this.loaded.has(shard)) needed.add(shard);
    }
    return [...needed].sort((a, b) => a - b);
  }

  addShard(shard: number, raw: unknown): void {
    if (this.loaded.has(shard)) return;
    if (!isRecord(raw) || raw.format !== SEARCH_DATA_FORMAT || raw.shard !== shard) malformed("shard header");
    if (raw.revision !== this.core.revision) throw new SearchRevisionError();
    this.store(shard, raw.postings);
  }

  search(query: string): SearchDocumentResult[] {
    if (this.missingShards(query).length) throw new Error("Search shards are not loaded");
    const q = tidyQuery(query);
    if (!q) return [];
    this.engine ??= this.buildEngine();
    return this.engine.search(q).map(({ id }) => this.documents[id as number] ?? malformed("result"));
  }

  private store(shard: number, postings: unknown) {
    const terms = this.shardTerms[shard];
    const values = typeof postings === "string" ? postings.split(LIST_SEPARATOR) : [];
    if (!terms || values.length !== terms.length) malformed("shard size");
    // Decode everything first: a malformed shard must not be half applied.
    const decoded = values.map(value => decodePosting(value, this.core.documentCount));
    for (const [i, term] of terms.entries()) this.postings.set(term, decoded[i]);
    this.loaded.add(shard);
    this.engine = null;
  }

  private buildEngine() {
    const { documentCount, averageFieldLength, fieldLength, terms } = this.core;
    const ids = Array.from({ length: documentCount }, (_, id) => [id, id]);
    // Terms without postings keep the radix tree (and so the order of equal
    // scores) identical to the complete index. missingShards() guarantees that
    // no such term can match the query being executed.
    const plain = {
      documentCount, nextId: documentCount, documentIds: Object.fromEntries(ids),
      fieldIds, fieldLength: Object.fromEntries(fieldLength.entries()), averageFieldLength,
      storedFields: {}, dirtCount: 0,
      index: terms.map(term => [term, this.postings.get(term) ?? {}]), serializationVersion: 2,
    };
    return MiniSearch.loadJSON<DiscoveryDocument>(JSON.stringify(plain), this.options);
  }
}

/** Data from two different deployments was combined; reload all of it. */
export class SearchRevisionError extends Error {
  constructor() { super("Search data revisions differ"); this.name = "SearchRevisionError"; }
}
