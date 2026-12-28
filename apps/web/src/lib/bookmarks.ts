import { progressSummary, type Workflow } from "@watlas/workflow-core";
import { storageTexts } from "../i18n/storage";
import type { Locale } from "../i18n/locale";
import type { ExecutionGraphs } from "./graph-loader";
import { hasStoredProgress, readProgress } from "./progress";

export const bookmarksKey = "watlas:bookmarks:v1";
export const bookmarksChanged = "watlas:bookmarks-changed";

type Reader = Pick<Storage, "getItem">;
type Writer = Reader & Pick<Storage, "setItem">;
type BookmarkData = { storageVersion: 1; workflowIds: string[] };
export type BookmarkRead =
  | { status: "ready"; ids: string[]; warning: null }
  | { status: "invalid" | "unavailable"; ids: []; warning: string };
type BookmarkWrite = { data: BookmarkRead; error: string | null };

const maxIds = 1000;
const maxBytes = 80_000;

const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(id) && id !== "constructor";

export function unavailableBookmarks(locale: Locale = "vi"): BookmarkRead {
  return { status: "unavailable", ids: [], warning: storageTexts[locale].listUnavailable };
}

export function readBookmarks(store: Reader, locale: Locale = "vi"): BookmarkRead {
  let raw: string | null;
  try {
    raw = store.getItem(bookmarksKey);
  } catch {
    return unavailableBookmarks(locale);
  }
  if (raw === null) return { status: "ready", ids: [], warning: null };
  try {
    if (raw.length > maxBytes || new TextEncoder().encode(raw).length > maxBytes) throw new Error("Oversized");
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data) ||
        !("storageVersion" in data) || data.storageVersion !== 1 ||
        !("workflowIds" in data) || !Array.isArray(data.workflowIds) ||
        Object.keys(data).length !== 2 || data.workflowIds.length > maxIds ||
        !data.workflowIds.every(validId) || new Set(data.workflowIds).size !== data.workflowIds.length) {
      throw new Error("Invalid bookmark format");
    }
    return { status: "ready", ids: data.workflowIds, warning: null };
  } catch {
    return { status: "invalid", ids: [], warning: storageTexts[locale].listInvalid };
  }
}

function writeBookmarks(store: Writer, previous: BookmarkRead, ids: string[], locale: Locale): BookmarkWrite {
  try {
    const data: BookmarkData = { storageVersion: 1, workflowIds: ids };
    store.setItem(bookmarksKey, JSON.stringify(data));
    return { data: { status: "ready", ids, warning: null }, error: null };
  } catch {
    return { data: previous, error: storageTexts[locale].listNotSaved };
  }
}

// Re-read before every mutation so multiple components do not overwrite each other's changes.
// Unknown (removed from the current catalog) IDs are kept alongside known IDs.
export function setBookmark(store: Writer, id: string, saved: boolean, locale: Locale = "vi"): BookmarkWrite {
  const previous = readBookmarks(store, locale);
  if (previous.status !== "ready") return { data: previous, error: previous.warning };
  if (!validId(id)) return { data: previous, error: storageTexts[locale].invalidId };
  const exists = previous.ids.includes(id);
  if (exists === saved) return { data: previous, error: null };
  const ids = saved ? [...previous.ids, id] : previous.ids.filter(value => value !== id);
  if (ids.length > maxIds) return { data: previous, error: storageTexts[locale].listFull };
  return writeBookmarks(store, previous, ids, locale);
}

// The UI must obtain explicit consent before replacing corrupt data. Never replace a
// now-readable valid list or unreadable data after the confirmation dialog.
export function resetInvalidBookmarks(store: Writer, locale: Locale = "vi"): BookmarkWrite {
  const previous = readBookmarks(store, locale);
  if (previous.status !== "invalid") {
    return { data: previous, error: storageTexts[locale].listChanged };
  }
  return writeBookmarks(store, previous, [], locale);
}

// Card metadata only. Execution graphs and summaries are fetched when needed.
export type DashboardWorkflow = Pick<Workflow, "id" | "title" | "domain" | "estimatedMinutes"> & {
  /** Language of the title and of the page, when it is not that of the dashboard. */
  lang?: Locale;
};
export function projectDashboardWorkflow({ id, title, domain, estimatedMinutes }: Workflow): DashboardWorkflow {
  return { id, title, domain, estimatedMinutes };
}

export type WorkflowProgress<T extends DashboardWorkflow = DashboardWorkflow> = {
  workflow: T;
  status: "in-progress" | "completed";
  completed: number;
  total: number | null;
  range: [number, number];
};

// Pure and read-only: `pending` lists the workflows whose stored session cannot be
// read until their graph is in `graphs`. Without a valid graph nothing is ever
// said about the session itself.
export function readMyWorkflows<T extends DashboardWorkflow>(workflows: readonly T[], store: Reader, graphs: ExecutionGraphs, locale: Locale = "vi") {
  const bookmarks = readBookmarks(store, locale);
  const knownIds = new Set(workflows.map(workflow => workflow.id));
  const savedIds = new Set(bookmarks.ids);
  const inProgress: WorkflowProgress<T>[] = [];
  const completed: WorkflowProgress<T>[] = [];
  const needsAttention: T[] = [];
  const pending: T[] = [];
  const dataUnavailable: T[] = [];
  let progressUnavailable = false;
  for (const workflow of workflows) {
    try {
      if (!hasStoredProgress(workflow.id, store)) continue;
    } catch {
      progressUnavailable = true;
      continue;
    }
    const graph = graphs.get(workflow.id);
    if (graph === undefined || graph === "failed") {
      (graph ? dataUnavailable : pending).push(workflow);
      continue;
    }
    const data = readProgress(graph, store, locale);
    if (data.requiresReset) needsAttention.push(workflow);
    else if (data.warning) progressUnavailable = true;
    if (!data.session) continue;
    const item = { workflow, status: data.session.status, ...progressSummary(graph, data.session) };
    if (item.status === "completed") completed.push(item);
    else inProgress.push(item);
  }
  return {
    bookmarks,
    saved: workflows.filter(workflow => savedIds.has(workflow.id)),
    unavailableBookmarkCount: bookmarks.ids.filter(id => !knownIds.has(id)).length,
    inProgress,
    completed,
    needsAttention,
    pending,
    dataUnavailable,
    progressUnavailable,
  };
}

export type MyWorkflowsData = ReturnType<typeof readMyWorkflows>;
