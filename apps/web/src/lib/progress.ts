import { restore, start, type ExecutionWorkflow, type Session, type Workflow } from "@watlas/workflow-core";

export const progressKey = (id: string) => `watlas:session:v1:${id}`;
const key = progressKey;
const maxBytes = 2_000_000;
const damaged = "Tiến độ đã lưu bị lỗi hoặc không tương thích. Hãy xác nhận trước khi thay thế.";
const outdated = "Workflow đã được cập nhật nên tiến độ cũ không còn khớp. Dữ liệu cũ được giữ nguyên cho đến khi bạn đặt lại.";
const newer = "Tiến độ này được lưu bằng bản workflow mới hơn bản đang mở, nên chưa dùng được. Dữ liệu được giữ nguyên và có thể dùng lại sau; chỉ đặt lại nếu bạn muốn làm lại từ đầu.";
function checkSize(raw: string) {
  if (raw.length > maxBytes || new TextEncoder().encode(raw).length > maxBytes) {
    throw new Error("Oversized session");
  }
}

type ReadResult = { session: Session | null; warning: string | null; requiresReset: boolean };

/** The stored text itself, to notice that another tab changed it. */
export const readRawProgress = (id: string, store: Pick<Storage, "getItem">) => store.getItem(key(id));

/** Whether anything is stored, without judging it. Throws when storage is unreadable. */
export const hasStoredProgress = (id: string, store: Pick<Storage, "getItem">) => readRawProgress(id, store) !== null;

export function readProgress(w: ExecutionWorkflow, store: Pick<Storage, "getItem">): ReadResult {
  let raw: string | null;
  try {
    raw = store.getItem(key(w.id));
  } catch {
    return { session: null, warning: "Không thể đọc bộ nhớ trình duyệt. Tiến độ chỉ được giữ trong phiên này.", requiresReset: false };
  }
  if (raw === null) return { session: null, warning: null, requiresReset: false };
  let data: Partial<Session> | null = null;
  try {
    checkSize(raw);
    data = JSON.parse(raw);
    return { session: restore(w, data), warning: null, requiresReset: false };
  } catch {
    // Intact, but saved for an earlier shape of this workflow: not the reader's fault.
    const older = data?.storageVersion === 1 && data.workflowId === w.id &&
      (data.progressVersion !== w.progressVersion || data.graphSignature !== start(w).graphSignature);
    // The site went back to an earlier release: this progress is ahead, not behind.
    const ahead = older && Number(data?.progressVersion) > w.progressVersion;
    return { session: null, warning: ahead ? newer : older ? outdated : damaged, requiresReset: true };
  }
}

/** Workflows with stored progress, whether or not the library still has them. */
export function storedProgressIds(store: Pick<Storage, "key" | "length">): string[] {
  const prefix = key("");
  return Array.from({ length: store.length }, (_, index) => store.key(index) ?? "")
    .filter(name => name.startsWith(prefix) && name.length > prefix.length).map(name => name.slice(prefix.length));
}

/** What the stored progress says about itself. Only for pointing to it: the
 * workflow page itself decides whether the progress is usable. */
export function claimedStatus(id: string, store: Pick<Storage, "getItem">): Session["status"] | null {
  try {
    const status = JSON.parse(readRawProgress(id, store) ?? "null")?.status;
    return status === "in-progress" || status === "completed" ? status : null;
  } catch { return null; }
}

/** Workflows that say they are under way. */
export const unfinishedIds = (store: Pick<Storage, "key" | "length" | "getItem">): string[] =>
  storedProgressIds(store).filter(id => claimedStatus(id, store) === "in-progress");

/** Deletes the stored progress of one workflow. Throws when storage refuses. */
export const removeProgress = (id: string, store: Pick<Storage, "removeItem">) => store.removeItem(key(id));

export function saveProgress(w: Workflow, s: Session, store: Pick<Storage, "setItem">): string | null {
  try {
    const raw = JSON.stringify(restore(w, s));
    checkSize(raw);
    store.setItem(key(w.id), raw);
    return null;
  } catch {
    return "Trình duyệt không lưu được tiến độ mới. Bạn vẫn có thể làm tiếp, nhưng phần chưa lưu sẽ mất khi tải lại hoặc rời trang.";
  }
}
