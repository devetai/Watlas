import { progressSummary, projectExecution, type ExecutionWorkflow, type Workflow } from "@watlas/workflow-core";
import { readProgress } from "./progress";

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
const unavailableWarning = "Không thể đọc danh sách đã lưu từ trình duyệt.";
const invalidWarning = "Danh sách đã lưu bị lỗi hoặc không tương thích. Dữ liệu cũ được giữ nguyên.";
const writeWarning = "Không thể cập nhật danh sách đã lưu. Dữ liệu trước đó được giữ nguyên.";

const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(id) && id !== "constructor";

export function unavailableBookmarks(): BookmarkRead {
  return { status: "unavailable", ids: [], warning: unavailableWarning };
}

export function readBookmarks(store: Reader): BookmarkRead {
  let raw: string | null;
  try {
    raw = store.getItem(bookmarksKey);
  } catch {
    return unavailableBookmarks();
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
    return { status: "invalid", ids: [], warning: invalidWarning };
  }
}

function writeBookmarks(store: Writer, previous: BookmarkRead, ids: string[]): BookmarkWrite {
  try {
    const data: BookmarkData = { storageVersion: 1, workflowIds: ids };
    store.setItem(bookmarksKey, JSON.stringify(data));
    return { data: { status: "ready", ids, warning: null }, error: null };
  } catch {
    return { data: previous, error: writeWarning };
  }
}

// Re-read before every mutation so multiple components do not overwrite each other's changes.
// Unknown (removed from the current catalog) IDs are kept alongside known IDs.
export function setBookmark(store: Writer, id: string, saved: boolean): BookmarkWrite {
  const previous = readBookmarks(store);
  if (previous.status !== "ready") return { data: previous, error: previous.warning };
  if (!validId(id)) return { data: previous, error: "Mã workflow không hợp lệ." };
  const exists = previous.ids.includes(id);
  if (exists === saved) return { data: previous, error: null };
  const ids = saved ? [...previous.ids, id] : previous.ids.filter(value => value !== id);
  if (ids.length > maxIds) return { data: previous, error: "Danh sách đã lưu đã đạt giới hạn." };
  return writeBookmarks(store, previous, ids);
}

// The UI must obtain explicit consent before replacing corrupt data. Never replace a
// now-readable valid list or unreadable data after the confirmation dialog.
export function resetInvalidBookmarks(store: Writer): BookmarkWrite {
  const previous = readBookmarks(store);
  if (previous.status !== "invalid") {
    return { data: previous, error: "Danh sách đã thay đổi hoặc không thể đọc. Không đặt lại dữ liệu." };
  }
  return writeBookmarks(store, previous, []);
}

// Card metadata plus the validated execution projection, never all graph
// labels, file paths or search aliases. This remains entirely offline.
export type DashboardWorkflow = ExecutionWorkflow & Pick<Workflow, "title" | "summary" | "domain" | "estimatedMinutes">;
export function projectDashboardWorkflow(workflow: Workflow): DashboardWorkflow {
  return {
    ...projectExecution(workflow),
    title: workflow.title, summary: workflow.summary,
    domain: workflow.domain, estimatedMinutes: workflow.estimatedMinutes,
  };
}

export type WorkflowProgress<T extends DashboardWorkflow = DashboardWorkflow> = {
  workflow: T;
  status: "in-progress" | "completed";
  completed: number;
  total: number | null;
};

export function readMyWorkflows<T extends DashboardWorkflow>(workflows: readonly T[], store: Reader) {
  const bookmarks = readBookmarks(store);
  const knownIds = new Set(workflows.map(workflow => workflow.id));
  const savedIds = new Set(bookmarks.ids);
  const inProgress: WorkflowProgress<T>[] = [];
  const completed: WorkflowProgress<T>[] = [];
  const needsAttention: T[] = [];
  let progressUnavailable = false;
  for (const workflow of workflows) {
    const data = readProgress(workflow, store);
    if (data.requiresReset) needsAttention.push(workflow);
    else if (data.warning) progressUnavailable = true;
    if (!data.session) continue;
    const item = { workflow, status: data.session.status, ...progressSummary(workflow, data.session) };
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
    progressUnavailable,
  };
}

export type MyWorkflowsData = ReturnType<typeof readMyWorkflows>;
