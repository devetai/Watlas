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

export function filterWorkflows(workflows: readonly DiscoveryWorkflow[], filters: Filters, matchedIds?: readonly string[]): DiscoveryWorkflow[] {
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

function overlap(a: string[], b: string[]): number {
  const seen = new Set(b);
  return a.filter(id => seen.has(id)).length;
}

export function relatedWorkflows(workflows: readonly DiscoveryWorkflow[], id: string, limit = 3): DiscoveryWorkflow[] {
  const source = workflows.find(w => w.id === id);
  if (!source || limit <= 0) return [];
  const explicit = source.relatedIds.flatMap(relatedId => {
    const w = workflows.find(item => item.id === relatedId && item.id !== id);
    return w ? [w] : [];
  });
  const excluded = new Set([id, ...explicit.map(w => w.id)]);
  // Compare priority dimensions lexically, so weaker overlaps cannot outweigh a
  // more relevant topic. The editorial order above stays authoritative.
  const ranked = workflows.filter(w => !excluded.has(w.id)).map(w => ({
    w, score: [
      overlap([source.topic, ...source.secondaryTopics], [w.topic, ...w.secondaryTopics]),
      overlap(source.intents, w.intents), overlap(source.tags, w.tags),
      overlap(source.tools, w.tools), Number(source.domain === w.domain),
    ],
  })).filter(item => item.score.some(Boolean)).sort((a, b) => {
    for (let i = 0; i < a.score.length; i++) {
      const diff = b.score[i] - a.score[i];
      if (diff) return diff;
    }
    return a.w.id.localeCompare(b.w.id, "en");
  });
  return [...explicit, ...ranked.map(item => item.w)].slice(0, limit);
}

const indexOptions: Options<DiscoveryDocument> = {
  fields: ["title", "summary", "aliases", "domain", "topic", "intent", "tags", "tools"],
  storeFields: ["kind", "slug", "title", "summary", "href", "aliases", "domain", "topic", "intent", "tags", "tools"],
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
export function searchDocuments(index: MiniSearch<DiscoveryDocument>, query: string): DiscoveryDocument[] {
  const q = tidyQuery(query);
  if (!q) return [];
  return index.search(q).map(result => ({
    id: result.id, ...index.getStoredFields(result.id),
  } as DiscoveryDocument));
}

