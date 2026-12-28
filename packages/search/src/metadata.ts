import type { Workflow } from "@watlas/contracts";
import taxonomy from "./taxonomy.json" with { type: "json" };

export const TAXONOMY = taxonomy;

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
  prerequisites: string[];
  outputs: string[];
};

/** Editorial text of one part of a page, with the workflows or collections it leads to. */
export type EditorialSection = { title: string; paragraphs: string[]; workflowIds?: string[]; collectionIds?: string[] };

export type Collection = {
  id: string;
  title: string;
  summary: string;
  aliases: string[];
  workflowIds: string[];
  /** Makes the collection a pillar page. Shown on that page only, never sent with the catalog. */
  sections?: EditorialSection[];
};

export type Guide = {
  id: string;
  title: string;
  summary: string;
  aliases: string[];
  sections: EditorialSection[];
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

const validId = (id: string) => id !== "constructor" && /^[a-z][a-z0-9-]{0,63}$/.test(id);
function fail(message: string): never {
  throw new Error(`Discovery metadata: ${message}`);
}
function record(value: unknown, context: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(`invalid object ${context}`);
  return value as Record<string, unknown>;
}
function keys(value: Record<string, unknown>, expected: string[], context: string, optional: string[] = []) {
  if (Object.keys(value).some(k => !expected.includes(k) && !optional.includes(k)) || expected.some(k => !Object.hasOwn(value, k))) fail(`invalid keys ${context}`);
}
function list(value: unknown, context: string): unknown[] {
  if (!Array.isArray(value) || value.length > 1000) fail(`invalid list ${context}`);
  return value;
}
function nonempty(value: unknown, context: string): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 2000) fail(`invalid text ${context}`);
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
/** The label lists of one language. IDs and their order are the same in every language. */
export type Taxonomy = { [Name in keyof typeof taxonomy]: { id: string; label: string; domain?: string }[] };
function labels(registry: readonly Item[], ids: string[]): string[] {
  return ids.flatMap(id => [id.replace(/-/g, " "), registry.find(item => item.id === id)?.label ?? id]);
}
/** What the search of one language finds, and where it leads. */
export function toDocuments(workflows: readonly DiscoveryWorkflow[], collections: readonly Collection[], guides: readonly Guide[], locale = "vi", names: Taxonomy = TAXONOMY): DiscoveryDocument[] {
  return [
    ...workflows.map(w => ({
      id: `workflow:${w.id}`, slug: w.id, kind: "workflow" as const,
      href: `/${locale}/workflows/${w.id}/`,
      title: w.title, summary: w.summary, aliases: w.aliases,
      domain: labels(names.domains, [w.domain]),
      topic: labels(names.topics, [w.topic, ...w.secondaryTopics]),
      intent: labels(names.intents, w.intents),
      tags: labels(names.tags, w.tags), tools: labels(names.tools, w.tools),
    })),
    ...collections.map(c => ({
      id: `collection:${c.id}`, slug: c.id, kind: "collection" as const, href: `/${locale}/collections/${c.id}/`,
      title: c.title, summary: c.summary, aliases: c.aliases,
    })),
    ...guides.map(g => ({
      id: `guide:${g.id}`, slug: g.id, kind: "guide" as const, href: `/${locale}/guides/${g.id}/`,
      title: g.title, summary: g.summary, aliases: g.aliases,
    })),
  ];
}

// Discovery metadata is separately validated; workflow graph v1 and session versions remain stable.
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
    keys(m, ["topic","secondaryTopics","difficulty","intents","audiences","tags","tools","relatedIds","prerequisites","outputs"], w.id);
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
      prerequisites: textList(m.prerequisites, `${w.id} prerequisites`, 1),
      outputs: textList(m.outputs, `${w.id} outputs`, 1),
      relatedIds,
    };
  });
  const knownCollections = list(root.collections, "collections").map(value => ({ id: String(record(value, "collection").id), label: "" }));
  const editorial = (value: unknown, context: string): EditorialSection[] => {
    const sections = list(value, context).map(value => {
      const section = record(value, context);
      keys(section, ["title","paragraphs"], context, ["workflowIds","collectionIds"]);
      return {
        title: nonempty(section.title, context), paragraphs: textList(section.paragraphs, context, 1),
        ...(section.workflowIds !== undefined && { workflowIds: refs(section.workflowIds, knownWorkflows, context, 1) }),
        ...(section.collectionIds !== undefined && { collectionIds: refs(section.collectionIds, knownCollections, context, 1) }),
      };
    });
    if (!sections.length) fail(`empty ${context}`);
    if (new Set(sections.map(({ title }) => title)).size !== sections.length) fail(`duplicate title in ${context}`);
    return sections;
  };
  const collections = list(root.collections, "collections").map(value => {
    const item = record(value, "collection");
    keys(item, ["id","title","summary","aliases","workflowIds"], "collection", ["sections"]);
    return { ...entryText(item, "collection"), workflowIds: refs(item.workflowIds, knownWorkflows, "collection workflows", 1),
      ...(item.sections !== undefined && { sections: editorial(item.sections, "collection sections") }) };
  });
  checkUniqueIds(collections, "collections");
  const guides = list(root.guides, "guides").map(value => {
    const item = record(value, "guide");
    keys(item, ["id","title","summary","aliases","sections"], "guide");
    return { ...entryText(item, "guide"), sections: editorial(item.sections, "guide sections") };
  });
  checkUniqueIds(guides, "guides");
  return { workflows, collections, guides, documents: toDocuments(workflows, collections, guides) };
}
