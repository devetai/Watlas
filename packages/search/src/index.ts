import MiniSearch, { type Options } from "minisearch";
import { TAXONOMY, type DiscoveryWorkflow, type DiscoveryDocument } from "./metadata";
export { TAXONOMY, buildDiscovery, type DiscoveryWorkflow, type DiscoveryDocument, type Collection, type Guide, type DiscoveryData } from "./metadata";
type Item = { id: string; label: string };

export function normalize(term: string): string {
  return term.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

export type Filters = {
  q: string;
  domain: string;
  topic: string;
  difficulty: string;
  intent: string;
  duration: string;
  tool: string;
};

const choice = (values: readonly Item[], value: string | null) => values.some(item => item.id === value) ? value as string : "";
const tidyQuery = (query: string | null) => (query ?? "").trim().slice(0, 200);

// Treat every URL value as untrusted input. Unknown filters and mismatched domain-topic
// combinations are discarded; this produces reproducible valid links rather than hidden errors.
export function parseFilters(params: URLSearchParams): Filters {
  const domain = choice(TAXONOMY.domains, params.get("domain"));
  return {
    q: tidyQuery(params.get("q")),
    domain,
    topic: choice(TAXONOMY.topics.filter(item => !domain || item.domain === domain), params.get("topic")),
    difficulty: choice(TAXONOMY.difficulties, params.get("difficulty")),
    intent: choice(TAXONOMY.intents, params.get("intent")),
    duration: choice(TAXONOMY.durations, params.get("duration")),
    tool: choice(TAXONOMY.tools, params.get("tool")),
  };
}

export function serializeFilters(filters: Filters): URLSearchParams {
  const valid = parseFilters(new URLSearchParams(filters));
  return new URLSearchParams(Object.entries(valid).filter(([, value]) => value !== ""));
}

// Card and facet data are sufficient on Explore; keep editorial/authoring metadata
// out of its browser payload. The generic preserves extra fields when supplied.
export type ExploreWorkflow = Pick<DiscoveryWorkflow,
  "id" | "domain" | "title" | "summary" | "topic" | "secondaryTopics" |
  "difficulty" | "intents" | "tools" | "estimatedMinutes">;

export function filterWorkflows<T extends ExploreWorkflow>(workflows: readonly T[], filters: Filters, matchedIds?: readonly string[]): T[] {
  const {q, domain, topic, difficulty, intent, duration, tool} = filters;
  const available = workflows.filter(w =>
    (!domain || w.domain === domain) &&
    (!topic || w.topic === topic || w.secondaryTopics.includes(topic)) &&
    (!difficulty || w.difficulty === difficulty) &&
    (!intent || w.intents.includes(intent)) &&
    (!tool || w.tools.includes(tool)) &&
    (!duration || (duration === "up-to-30" && w.estimatedMinutes <= 30) ||
      (duration === "30-to-60" && w.estimatedMinutes > 30 && w.estimatedMinutes <= 60) ||
      (duration === "over-60" && w.estimatedMinutes > 60)));
  if (!q.trim()) return available;
  const byId = new Map(available.map(w => [w.id, w]));
  // Retain the index's relevance order, not catalog order.
  return [...new Set(matchedIds ?? [])].flatMap(id => {
    const w = byId.get(id);
    return w ? [w] : [];
  });
}

// Metadata validation guarantees unique taxonomy IDs within each field.
function overlap(source: readonly string[], candidate: readonly string[]): number {
  return source.reduce((count, id) => count + Number(candidate.includes(id)), 0);
}

type RankedWorkflow = { w: DiscoveryWorkflow; score: number[] };
function compareRank(a: RankedWorkflow, b: RankedWorkflow): number {
  for (let i = 0; i < a.score.length; i++) {
    const diff = b.score[i] - a.score[i];
    if (diff) return diff;
  }
  return a.w.id.localeCompare(b.w.id, "en");
}

export function relatedWorkflows(workflows: readonly DiscoveryWorkflow[], id: string, limit = 3): DiscoveryWorkflow[] {
  const count = Math.trunc(limit);
  if (!(count > 0)) return [];
  const byId = new Map(workflows.map(w => [w.id, w]));
  const source = byId.get(id);
  if (!source) return [];
  const explicit: DiscoveryWorkflow[] = [];
  const excluded = new Set([id]);
  for (const relatedId of source.relatedIds) {
    const w = byId.get(relatedId);
    if (!w || excluded.has(relatedId)) continue;
    explicit.push(w);
    excluded.add(relatedId);
    if (explicit.length >= count) return explicit;
  }
  const remaining = Math.min(count - explicit.length, workflows.length);
  const sourceTopics = [source.topic, ...source.secondaryTopics];
  const ranked: RankedWorkflow[] = [];
  // A small recommendation list only needs its best K candidates; avoid sorting
  // the entire corpus for every workflow page. Use one sort for larger requests.
  const smallLimit = remaining <= 16;
  for (const w of workflows) {
    if (excluded.has(w.id)) continue;
    const score = [
      overlap(sourceTopics, [w.topic, ...w.secondaryTopics]),
      overlap(source.intents, w.intents), overlap(source.tags, w.tags),
      overlap(source.tools, w.tools), Number(source.domain === w.domain),
    ];
    if (!score.some(Boolean)) continue;
    const candidate = { w, score };
    if (smallLimit) {
      const insertion = ranked.findIndex(current => compareRank(candidate, current) < 0);
      if (insertion >= 0) {
        ranked.splice(insertion, 0, candidate);
        if (ranked.length > remaining) ranked.pop();
      } else if (ranked.length < remaining) ranked.push(candidate);
    } else ranked.push(candidate);
  }
  if (!smallLimit) ranked.sort(compareRank);
  return [...explicit, ...ranked.slice(0, remaining).map(item => item.w)];
}

// Searchable aliases and taxonomy fields still contribute to the exact same
// postings, relevance weights and filters; the client never needs them as stored
// fields. Do not expose the full build-time document type as a search hit.
export type SearchDocumentResult = Pick<DiscoveryDocument, "id" | "kind" | "slug" | "title" | "summary" | "href">;
const indexOptions: Options<DiscoveryDocument> = {
  fields: ["title", "summary", "aliases", "domain", "topic", "intent", "tags", "tools"],
  storeFields: ["kind", "slug", "title", "summary", "href"],
  processTerm: normalize,
  stringifyField: value => Array.isArray(value) ? value.join(" ") : String(value),
  searchOptions: { boost: { title: 5, aliases: 3, topic: 2, intent: 2 }, prefix: true, fuzzy: 0.15, combineWith: "AND" },
};
export function buildSearchIndex(documents: readonly DiscoveryDocument[]): string {
  const index = new MiniSearch<DiscoveryDocument>(indexOptions);
  index.addAll([...documents]);
  return JSON.stringify(index);
}
export function loadSearchIndex(serialized: string): MiniSearch<DiscoveryDocument> {
  return MiniSearch.loadJSON<DiscoveryDocument>(serialized, indexOptions);
}
export function searchDocuments(index: MiniSearch<DiscoveryDocument>, query: string): SearchDocumentResult[] {
  const q = tidyQuery(query);
  if (!q) return [];
  return index.search(q).map(result => {
    const id: unknown = result.id;
    const fields = index.getStoredFields(id);
    if (!fields || typeof id !== "string") throw new Error("Malformed search result");
    const { kind, slug, title, summary, href } = fields;
    if ((kind !== "workflow" && kind !== "collection" && kind !== "guide") ||
      typeof slug !== "string" || typeof title !== "string" ||
      typeof summary !== "string" || typeof href !== "string") throw new Error("Malformed search result");
    return { id, kind, slug, title, summary, href };
  });
}

