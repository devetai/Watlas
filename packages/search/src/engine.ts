import type { Options } from "minisearch";
import type { DiscoveryDocument } from "./metadata";

export function normalize(term: string): string {
  return term.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

export const tidyQuery = (query: string | null) => (query ?? "").trim().slice(0, 200);

// Result cards come from the shared static catalog, not from the index.
export type SearchDocumentResult = Pick<DiscoveryDocument, "id" | "kind" | "slug" | "title" | "summary" | "href">;

export const matchOptions = { prefix: true, fuzzy: 0.15 };
// Searchable aliases and taxonomy fields contribute postings and relevance
// weights but are never needed as stored fields. Changing any value here
// changes ranking: the parity tests compare against a frozen Phase 11 copy.
export const searchIndexOptions = {
  fields: ["title", "summary", "aliases", "domain", "topic", "intent", "tags", "tools"],
  processTerm: normalize,
  stringifyField: (value: unknown) => Array.isArray(value) ? value.join(" ") : String(value),
  searchOptions: { ...matchOptions, boost: { title: 5, aliases: 3, topic: 2, intent: 2 }, combineWith: "AND" },
} satisfies Options<DiscoveryDocument>;
