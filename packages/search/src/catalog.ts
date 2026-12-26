import type { ExploreWorkflow } from "./index";
import type { SearchDocumentResult } from "./engine";

// Display and facet data shared by search results and Explore filters. The
// position of an entry (workflows, collections, guides) is its search document
// number, so the index does not repeat IDs or text.
export const CATALOG_FORMAT = 1;
export type CatalogEntrySummary = { id: string; title: string; summary: string };
export type CatalogData = {
  format: number;
  revision: string;
  workflows: ExploreWorkflow[];
  collections: CatalogEntrySummary[];
  guides: CatalogEntrySummary[];
};

// Listed here to keep the taxonomy (4 KB) out of pages that only search. The type rejects a missing or unknown domain.
const domains: Record<ExploreWorkflow["domain"], true> = { ai: true, development: true, "content-creation": true };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value !== "";
const isSlug = (value: unknown): value is string => isText(value) && /^[a-z][a-z0-9-]{0,63}$/.test(value);
const isSlugs = (value: unknown) => Array.isArray(value) && value.every(isSlug);
const isEntry = (value: unknown): value is Record<string, unknown> =>
  isRecord(value) && isSlug(value.id) && isText(value.title) && isText(value.summary);
const isWorkflow = (value: unknown) => isEntry(value) &&
  isText(value.domain) && Object.hasOwn(domains, value.domain) &&
  Number.isSafeInteger(value.estimatedMinutes) && (value.estimatedMinutes as number) > 0 &&
  isSlug(value.topic) && isSlug(value.difficulty) &&
  isSlugs(value.secondaryTopics) && isSlugs(value.intents) && isSlugs(value.tools);
const uniqueList = (value: unknown, valid: (item: unknown) => boolean) =>
  Array.isArray(value) && value.every(valid) && new Set(value.map(item => item.id)).size === value.length;

/** Validates fetched data at the network boundary; throws instead of letting a
 * truncated or foreign response look like a smaller library. */
export function parseCatalog(raw: unknown): CatalogData {
  if (!isRecord(raw) || raw.format !== CATALOG_FORMAT || !isText(raw.revision) ||
      !uniqueList(raw.workflows, isWorkflow) || !uniqueList(raw.collections, isEntry) || !uniqueList(raw.guides, isEntry)) {
    throw new Error("Malformed catalog data");
  }
  return raw as CatalogData;
}

export function catalogDocuments({ workflows, collections, guides }: CatalogData): SearchDocumentResult[] {
  const list = (kind: SearchDocumentResult["kind"], entries: readonly CatalogEntrySummary[]) =>
    entries.map(({ id, title, summary }): SearchDocumentResult =>
      ({ id: `${kind}:${id}`, kind, slug: id, title, summary, href: `/vi/${kind}s/${id}/` }));
  return [...list("workflow", workflows), ...list("collection", collections), ...list("guide", guides)];
}
