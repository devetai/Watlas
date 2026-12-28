import type { ExploreWorkflow } from "./index";
import type { SearchDocumentResult } from "./engine";

// Display and facet data shared by search results and Explore filters. The
// position of an entry (workflows, collections, guides) is its search document
// number, so the index does not repeat IDs or text.
export const CATALOG_FORMAT = 2;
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

// On the wire every list of entries is a table of columns, which compresses
// better than repeated objects (ADR-017). Facets have few distinct values, so a
// facet column is a pair: "ai development", "0 1 1". A list cell reads "0,2".
const single = ["domain", "topic", "difficulty"] as const;
const multiple = ["secondaryTopics", "intents", "tools"] as const;
type Columns = Record<string, unknown>;

export function packCatalog({ format, revision, workflows, collections, guides }: CatalogData) {
  const table = (entries: readonly CatalogEntrySummary[]): Columns => ({
    id: entries.map(({ id }) => id), title: entries.map(({ title }) => title), summary: entries.map(({ summary }) => summary),
  });
  const facet = (rows: readonly (readonly string[])[]) => {
    const values = [...new Set(rows.flat())];
    return [values.join(" "), rows.map(row => row.map(value => values.indexOf(value)).join(",")).join(" ")];
  };
  return {
    format, revision,
    workflows: {
      ...table(workflows), estimatedMinutes: workflows.map(({ estimatedMinutes }) => estimatedMinutes),
      ...Object.fromEntries(single.map(name => [name, facet(workflows.map(workflow => [workflow[name]]))])),
      ...Object.fromEntries(multiple.map(name => [name, facet(workflows.map(workflow => workflow[name]))])),
    } as Columns,
    collections: table(collections), guides: table(guides),
  };
}

function malformed(): never { throw new Error("Malformed catalog data"); }

function unpackTable(raw: unknown, facets: boolean): Record<string, unknown>[] {
  if (!isRecord(raw) || !Array.isArray(raw.id)) malformed();
  const count = raw.id.length;
  const column = (value: unknown): unknown[] => Array.isArray(value) && value.length === count ? value : malformed();
  const facet = (value: unknown): string[][] => {
    if (!Array.isArray(value) || value.length !== 2 || !value.every(part => typeof part === "string")) malformed();
    const values = value[0].split(" ");
    const rows = count ? value[1].split(" ") : [];
    return column(rows).map(row => row === "" ? [] : (row as string).split(",").map(index =>
      /^\d+$/.test(index) && values[Number(index)] || malformed()));
  };
  const columns: Record<string, unknown[]> = { id: raw.id, title: column(raw.title), summary: column(raw.summary) };
  if (facets) {
    columns.estimatedMinutes = column(raw.estimatedMinutes);
    for (const name of single) columns[name] = facet(raw[name]).map(row => row.length === 1 ? row[0] : malformed());
    for (const name of multiple) columns[name] = facet(raw[name]);
  }
  return Array.from({ length: count }, (_, i) => Object.fromEntries(Object.entries(columns).map(([name, values]) => [name, values[i]])));
}

/** Validates fetched data at the network boundary; throws instead of letting a
 * truncated or foreign response look like a smaller library. */
export function parseCatalog(raw: unknown): CatalogData {
  if (!isRecord(raw) || raw.format !== CATALOG_FORMAT || !isText(raw.revision)) malformed();
  const data = {
    format: raw.format, revision: raw.revision, workflows: unpackTable(raw.workflows, true),
    collections: unpackTable(raw.collections, false), guides: unpackTable(raw.guides, false),
  };
  if (!uniqueList(data.workflows, isWorkflow) || !uniqueList(data.collections, isEntry) || !uniqueList(data.guides, isEntry)) malformed();
  return data as unknown as CatalogData;
}

export function catalogDocuments({ workflows, collections, guides }: CatalogData, locale = "vi"): SearchDocumentResult[] {
  const list = (kind: SearchDocumentResult["kind"], entries: readonly CatalogEntrySummary[]) =>
    entries.map(({ id, title, summary }): SearchDocumentResult =>
      ({ id: `${kind}:${id}`, kind, slug: id, title, summary, href: `/${locale}/${kind}s/${id}/` }));
  return [...list("workflow", workflows), ...list("collection", collections), ...list("guide", guides)];
}
