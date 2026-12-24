import MiniSearch, { type Options } from "minisearch";
import type { Workflow } from "@watlas/contracts";

export const TAXONOMY = {
  domains: [
    { id: "ai", label: "AI" },
    { id: "development", label: "Development" },
    { id: "content-creation", label: "Content Creation" },
  ],
  topics: [
    { id: "prompt-engineering", label: "Kỹ thuật prompt", domain: "ai" },
    { id: "ai-automation", label: "Tự động hóa AI", domain: "ai" },
    { id: "rag", label: "Thiết kế RAG", domain: "ai" },
    { id: "feature-development", label: "Phát triển tính năng", domain: "development" },
    { id: "agent-setup", label: "Thiết lập coding agent", domain: "development" },
    { id: "code-review", label: "Review mã nguồn", domain: "development" },
    { id: "technical-writing", label: "Viết kỹ thuật", domain: "content-creation" },
    { id: "idea-research", label: "Nghiên cứu ý tưởng", domain: "content-creation" },
    { id: "build-in-public", label: "Build in public", domain: "content-creation" },
  ],
  difficulties: [
    { id: "beginner", label: "Cơ bản" },
    { id: "intermediate", label: "Trung cấp" },
    { id: "advanced", label: "Nâng cao" },
  ],
  intents: [
    { id: "implement", label: "Triển khai" },
    { id: "publish", label: "Xuất bản" },
  ],
  audiences: [
    { id: "developer", label: "Developer" },
    { id: "tech-creator", label: "Tech creator" },
  ],
  tags: [
    { id: "planning", label: "Lập kế hoạch" },
    { id: "testing", label: "Kiểm thử" },
    { id: "code-review", label: "Code review" },
    { id: "writing", label: "Viết nội dung" },
  ],
  tools: [
    { id: "ai-coding-agent", label: "AI Coding Agent" },
  ],
  durations: [
    { id: "up-to-30", label: "Tối đa 30 phút" },
    { id: "30-to-60", label: "Trên 30 đến 60 phút" },
    { id: "over-60", label: "Trên 60 phút" },
  ],
} as const;

type Item = { id: string; label: string };
export type DiscoveryWorkflow = Pick<Workflow, "id" | "title" | "summary" | "domain" | "estimatedMinutes" | "aliases"> & {
  topic: string;
  secondaryTopics: string[];
  difficulty: string;
  intents: string[];
  audiences: string[];
  tags: string[];
  tools: string[];
  relatedIds: string[];
};

export type Collection = {
  id: string;
  title: string;
  summary: string;
  aliases: string[];
  workflowIds: string[];
};

export type Guide = {
  id: string;
  title: string;
  summary: string;
  aliases: string[];
  sections: { title: string; paragraphs: string[] }[];
};

export type DiscoveryDocument = {
  id: string;
  kind: "workflow" | "collection" | "guide";
  slug: string;
  title: string;
  summary: string;
  href: string;
  aliases: string[];
  domain?: string[];
  topic?: string[];
  intent?: string[];
  tags?: string[];
  tools?: string[];
};

export type DiscoveryData = {
  workflows: DiscoveryWorkflow[];
  collections: Collection[];
  guides: Guide[];
  documents: DiscoveryDocument[];
};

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

const validId = (id: string) => id !== "constructor" && /^[a-z][a-z0-9-]{0,63}$/.test(id);
function fail(message: string): never {
  throw new Error(`Discovery metadata: ${message}`);
}
function record(value: unknown, context: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(`invalid object ${context}`);
  return value as Record<string, unknown>;
}
function keys(value: Record<string, unknown>, expected: string[], context: string) {
  if (Object.keys(value).length !== expected.length || expected.some(k => !Object.hasOwn(value, k))) fail(`invalid keys ${context}`);
}
function list(value: unknown, context: string): unknown[] {
  if (!Array.isArray(value)) fail(`invalid list ${context}`);
  return value;
}
function nonempty(value: unknown, context: string): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim()) fail(`invalid text ${context}`);
  return value;
}
function slugs(value: unknown, context: string, min = 0): string[] {
  const ids = list(value, context).map(x => nonempty(x, context));
  if (ids.length < min || ids.some(id => !validId(id)) || new Set(ids).size !== ids.length) fail(`invalid or duplicate IDs ${context}`);
  return ids;
}
function refs(value: unknown, allowed: readonly Item[], context: string, min = 0): string[] {
  const ids = slugs(value, context, min);
  if (ids.some(id => !allowed.some(item => item.id === id))) fail(`unknown registry reference ${context}`);
  return ids;
}
function oneRef(value: unknown, allowed: readonly Item[], context: string): string {
  const id = nonempty(value, context);
  if (!allowed.some(item => item.id === id)) fail(`unknown registry reference ${context}`);
  return id;
}
function textList(value: unknown, context: string, min = 0): string[] {
  const items = list(value, context).map(x => nonempty(x, context));
  if (items.length < min || new Set(items).size !== items.length) fail(`incomplete or duplicate text ${context}`);
  return items;
}
function checkUniqueIds(entries: {id: string}[], context: string) {
  if (entries.some(entry => !validId(entry.id)) || new Set(entries.map(entry => entry.id)).size !== entries.length) fail(`invalid or duplicate IDs ${context}`);
}
function entryText(item: Record<string, unknown>, context: string) {
  return {id: nonempty(item.id, context), title: nonempty(item.title, context),
    summary: nonempty(item.summary, context), aliases: textList(item.aliases, context)};
}
function labels(registry: readonly Item[], ids: string[]): string[] {
  return ids.flatMap(id => [id.replace(/-/g, " "), registry.find(item => item.id === id)?.label ?? id]);
}
function toDocuments(workflows: DiscoveryWorkflow[], collections: Collection[], guides: Guide[]): DiscoveryDocument[] {
  return [
    ...workflows.map(w => ({
      id: `workflow:${w.id}`, slug: w.id, kind: "workflow" as const,
      href: `/vi/workflows/${w.id}/`,
      title: w.title, summary: w.summary, aliases: w.aliases,
      domain: labels(TAXONOMY.domains, [w.domain]),
      topic: labels(TAXONOMY.topics, [w.topic, ...w.secondaryTopics]),
      intent: labels(TAXONOMY.intents, w.intents),
      tags: labels(TAXONOMY.tags, w.tags), tools: labels(TAXONOMY.tools, w.tools),
    })),
    ...collections.map(c => ({
      id: `collection:${c.id}`, slug: c.id, kind: "collection" as const, href: `/vi/collections/${c.id}/`,
      title: c.title, summary: c.summary, aliases: c.aliases,
    })),
    ...guides.map(g => ({
      id: `guide:${g.id}`, slug: g.id, kind: "guide" as const, href: `/vi/guides/${g.id}/`,
      title: g.title, summary: g.summary, aliases: g.aliases,
    })),
  ];
}

// A private, validated sidecar enriches the reviewed Phase 1 demo catalog. This does
// not add fields to the canonical public workflow schema or alter session versions.
// Copy only discovery fields so neither index nor filters ever retain graph/content.
export function buildDiscovery(catalog: readonly Workflow[], metadata: unknown): DiscoveryData {
  checkUniqueIds([...catalog], "catalog");
  const knownWorkflows = catalog.map(w => ({id: w.id, label: w.title}));
  const root = record(metadata, "root");
  keys(root, ["workflows", "collections", "guides"], "root");
  const sidecar = record(root.workflows, "workflows");
  keys(sidecar, catalog.map(w => w.id), "workflow registry");
  const workflows = catalog.map(w => {
    const m = record(sidecar[w.id], w.id);
    keys(m, ["topic","secondaryTopics","difficulty","intents","audiences","tags","tools","relatedIds"], w.id);
    const topics = TAXONOMY.topics.filter(t => t.domain === w.domain);
    const topic = oneRef(m.topic, topics, `${w.id} topic`);
    const secondaryTopics = refs(m.secondaryTopics, topics, `${w.id} secondary topics`);
    if (secondaryTopics.length > 2 || secondaryTopics.includes(topic)) fail(`invalid secondary topics ${w.id}`);
    const relatedIds = refs(m.relatedIds, knownWorkflows, `${w.id} related`);
    if (relatedIds.includes(w.id)) fail(`self-related workflow ${w.id}`);
    return {
      id: w.id, title: w.title, summary: w.summary, domain: w.domain, estimatedMinutes: w.estimatedMinutes, aliases: [...w.aliases],
      topic, secondaryTopics, difficulty: oneRef(m.difficulty, TAXONOMY.difficulties, `${w.id} difficulty`),
      intents: refs(m.intents, TAXONOMY.intents, `${w.id} intents`, 1),
      audiences: refs(m.audiences, TAXONOMY.audiences, `${w.id} audiences`, 1),
      tags: refs(m.tags, TAXONOMY.tags, `${w.id} tags`),
      tools: refs(m.tools, TAXONOMY.tools, `${w.id} tools`),
      relatedIds,
    };
  });
  const collections = list(root.collections, "collections").map(value => {
    const item = record(value, "collection");
    keys(item, ["id","title","summary","aliases","workflowIds"], "collection");
    return { ...entryText(item, "collection"), workflowIds: refs(item.workflowIds, knownWorkflows, "collection workflows", 1) };
  });
  checkUniqueIds(collections, "collections");
  const guides = list(root.guides, "guides").map(value => {
    const item = record(value, "guide");
    keys(item, ["id","title","summary","aliases","sections"], "guide");
    const sections = list(item.sections, "guide sections").map(value => {
      const section = record(value, "guide section");
      keys(section, ["title","paragraphs"], "guide section");
      return { title: nonempty(section.title, "guide section"), paragraphs: textList(section.paragraphs, "guide section", 1) };
    });
    if (!sections.length) fail("empty guide");
    return { ...entryText(item, "guide"), sections };
  });
  checkUniqueIds(guides, "guides");
  return { workflows, collections, guides, documents: toDocuments(workflows, collections, guides) };
}
