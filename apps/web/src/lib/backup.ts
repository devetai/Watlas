import { type ExecutionWorkflow, restore } from "@watlas/workflow-core";
import { backupErrors } from "../i18n/backup";
import type { Locale } from "../i18n/locale";
import { bookmarksKey, readBookmarks } from "./bookmarks";
import { progressKey } from "./progress";
import { cleanRecent, readRecent, recentKey } from "./recent";

// A file the reader keeps. It has its own version, separate from what the
// browser stores: a later storage format must still be able to read old files.
const format = "watlas-backup";
const version = 1;
const maxBytes = 5_000_000;
const maxWorkflows = 1000;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Graphs = (id: string) => Promise<ExecutionWorkflow>;
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const validId = (id: string) => /^[a-z][a-z0-9-]{0,63}$/.test(id) && id !== "constructor";

export class BackupError extends Error {}

/** Unreadable entries are counted, never silently left out. */
export function createBackup(ids: readonly string[], store: Pick<Store, "getItem">, now: Date) {
  const sessions: Record<string, unknown> = {};
  let skipped = 0;
  for (const id of ids) {
    const raw = store.getItem(progressKey(id));
    if (raw === null) continue;
    try { sessions[id] = JSON.parse(raw); } catch { skipped++; }
  }
  const bookmarks = readBookmarks(store);
  if (bookmarks.status !== "ready") skipped++;
  return {
    text: JSON.stringify({ format, version, exportedAt: now.toISOString(), bookmarks: bookmarks.ids, recent: readRecent(store), sessions }),
    ids: Object.keys(sessions), sessions: Object.keys(sessions).length, bookmarks: bookmarks.ids.length, skipped,
  };
}

type Entry = { id: string; raw: string; current: string | null };
export type ImportPlan = {
  /** Progress that exists only in the file. */
  added: Entry[];
  /** Progress that differs from what this browser holds. */
  conflicts: Entry[];
  unchanged: number;
  /** Damaged, or made for another version of the workflow. */
  rejected: number;
  /** Not in this library. */
  unknown: number;
  /** Saved workflows of the file that this library has and this browser did not. */
  bookmarks: string[];
  recent: string[];
};

/** Reads and checks a file. Nothing is written, whatever the file holds. */
export async function planImport(file: string, known: ReadonlySet<string>, store: Pick<Store, "getItem">, graphs: Graphs, locale: Locale = "vi"): Promise<ImportPlan> {
  const text = backupErrors[locale];
  if (file.length > maxBytes) throw new BackupError(text.tooLarge);
  let data: unknown;
  try { data = JSON.parse(file); } catch { throw new BackupError(text.notBackup); }
  if (!record(data) || data.format !== format) throw new BackupError(text.notBackup);
  if (data.version !== version) throw new BackupError(text.unsupported);
  const { sessions, bookmarks } = data;
  if (!record(sessions) || !Array.isArray(bookmarks) || Object.keys(sessions).length > maxWorkflows || bookmarks.length > maxWorkflows ||
      !bookmarks.every(id => typeof id === "string" && validId(id))) throw new BackupError(text.damaged);
  const saved = readBookmarks(store);
  if (saved.status !== "ready") throw new BackupError(text.listInvalid);
  const plan: ImportPlan = { added: [], conflicts: [], unchanged: 0, rejected: 0, unknown: 0, bookmarks: [], recent: cleanRecent(data.recent) };
  const wantedBookmarks = [...new Set(bookmarks as string[])];
  const usable = wantedBookmarks.filter(id => known.has(id));
  plan.bookmarks = usable.filter(id => !saved.ids.includes(id));
  const wanted = Object.entries(sessions).filter(([id]) => known.has(id));
  plan.unknown = Object.keys(sessions).length - wanted.length + wantedBookmarks.length - usable.length;
  const loaded = await Promise.all(wanted.map(async ([id, session]) => {
    try { return { id, session, graph: await graphs(id) }; }
    catch { throw new BackupError(text.noGraph); }
  }));
  for (const { id, session, graph } of loaded) {
    let raw: string;
    // The same replay that guards stored progress: a file is no more trusted.
    try { raw = JSON.stringify(restore(graph, session)); } catch { plan.rejected++; continue; }
    const current = store.getItem(progressKey(id));
    if (current === null) { plan.added.push({ id, raw, current }); continue; }
    let same = false;
    try { same = JSON.stringify(restore(graph, JSON.parse(current))) === raw; } catch { /* Damaged here: the reader decides. */ }
    if (same) plan.unchanged++; else plan.conflicts.push({ id, raw, current });
  }
  return plan;
}

/** All or nothing: a failed write puts back everything written before it. */
export function applyImport(plan: ImportPlan, replace: boolean, store: Store, locale: Locale = "vi"): void {
  const text = backupErrors[locale];
  const writes = [...plan.added, ...(replace ? plan.conflicts : [])];
  if (writes.some(({ id, current }) => store.getItem(progressKey(id)) !== current)) {
    throw new BackupError(text.raced);
  }
  const previousBookmarks = store.getItem(bookmarksKey);
  const currentIds = readBookmarks(store);
  if (currentIds.status !== "ready") throw new BackupError(text.listUnreadable);
  // The list is read again here: a workflow removed or saved during the review stays that way.
  const workflowIds = [...new Set([...currentIds.ids, ...plan.bookmarks])];
  if (workflowIds.length > maxWorkflows) throw new BackupError(text.listFull);
  const done: [string, string | null][] = [];
  const put = (key: string, value: string, previous: string | null) => { store.setItem(key, value); done.push([key, previous]); };
  try {
    for (const { id, raw, current } of writes) put(progressKey(id), raw, current);
    if (workflowIds.length > currentIds.ids.length) put(bookmarksKey, JSON.stringify({ storageVersion: 1, workflowIds }), previousBookmarks);
    // What was worked on here comes first; the file's order follows it.
    const recent = cleanRecent([...readRecent(store), ...plan.recent]);
    if (recent.length) put(recentKey, JSON.stringify({ storageVersion: 1, workflowIds: recent }), store.getItem(recentKey));
  } catch {
    for (const [key, previous] of done.reverse()) if (previous === null) store.removeItem(key); else store.setItem(key, previous);
    throw new BackupError(text.noRoom);
  }
}
