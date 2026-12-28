import type { Options } from "minisearch";
import type { DiscoveryDocument } from "./metadata";

export function normalize(term: string): string {
  return term.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

/** Words that say nothing about the task. Every word of a query has to match, so in English, unlike
 * in Vietnamese, they would hide the page someone describes in a sentence. */
const stopWords = new Set(("a an and are as at be by can do does for from how i in into is it its me my of on or our " +
  "should so that the their this to up about better get make need without before use using want we what when which who why with you your").split(" "));

/** The plural form of a word without its ending (Harman's S-stemmer). Longer endings change the meaning too often. */
function singular(word: string): string {
  if (word.length < 4 || !word.endsWith("s")) return word;
  if (/[kv]ies$/.test(word)) return word.slice(0, -1); // cookies, movies
  if (word.endsWith("ies")) return /[ae]ies$/.test(word) ? word : `${word.slice(0, -3)}y`;
  if (/(?:ss|us|is)$/.test(word)) return word;
  return word !== "caches" && /(?:ss|tus|ias|x|[cs]h)es$/.test(word) ? word.slice(0, -2) : word.slice(0, -1);
}

/** One form for "write", "writing" and "writer". The ending -er has too many other uses ("server", "number"), so it
 * is read only in the names of people who do the tasks of this library. */
function base(word: string): string {
  const doer = /^(?:review|blogg|cod|writ|test|debugg|build|mak)(?=er$)/.exec(word)?.[0];
  const doing = /^(\w*[aeiouy]\w*)ing$/.exec(word)?.[1];
  const stem = doer ?? (doing && doing.length > 2 ? doing : undefined);
  if (!stem) return word.length > 4 && word.endsWith("e") ? word.slice(0, -1) : word;
  if (/([bdgmnprt])\1$/.test(stem) && stem.length > 3) return stem.slice(0, -1);
  // Short words keep their "e": "code", "make", "name".
  return /^[^aeiou]+[aeiou][^aeiouwxy]$/.test(stem) && stem.length === 3 ? `${stem}e` : stem;
}

/** False: not indexed and not required, here and in the query. */
export function normalizeEnglish(term: string): string | false {
  const word = normalize(term);
  // The tokenizer splits at an apostrophe: "team's" and "don't" leave one letter behind.
  if (word === "s" || word === "t" || stopWords.has(word)) return false;
  // "making a video" asks for the same as "make a video".
  const root = base(singular(word));
  return !stopWords.has(root) && root;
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

/** Weights and matching are the same in every language; only the words are read differently. */
export const searchIndexOptionsFor = (locale: string): Options<DiscoveryDocument> =>
  locale === "en" ? { ...searchIndexOptions, processTerm: normalizeEnglish } : searchIndexOptions;
