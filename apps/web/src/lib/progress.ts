import { restore, type ExecutionWorkflow, type Session, type Workflow } from "@watlas/workflow-core";

const key = (id: string) => `watlas:session:v1:${id}`;
const maxBytes = 2_000_000;
function checkSize(raw: string) {
  if (raw.length > maxBytes || new TextEncoder().encode(raw).length > maxBytes) {
    throw new Error("Oversized session");
  }
}

type ReadResult = { session: Session | null; warning: string | null; requiresReset: boolean };

/** Whether anything is stored, without judging it. Throws when storage is unreadable. */
export const hasStoredProgress = (id: string, store: Pick<Storage, "getItem">) => store.getItem(key(id)) !== null;

export function readProgress(w: ExecutionWorkflow, store: Pick<Storage, "getItem">): ReadResult {
  let raw: string | null;
  try {
    raw = store.getItem(key(w.id));
  } catch {
    return { session: null, warning: "Không thể đọc bộ nhớ trình duyệt. Tiến độ chỉ được giữ trong phiên này.", requiresReset: false };
  }
  if (raw === null) return { session: null, warning: null, requiresReset: false };
  try {
    checkSize(raw);
    return { session: restore(w, JSON.parse(raw)), warning: null, requiresReset: false };
  } catch {
    return { session: null, warning: "Tiến độ đã lưu bị lỗi hoặc không tương thích. Hãy xác nhận trước khi thay thế.", requiresReset: true };
  }
}

export function saveProgress(w: Workflow, s: Session, store: Pick<Storage, "setItem">): string | null {
  try {
    const raw = JSON.stringify(restore(w, s));
    checkSize(raw);
    store.setItem(key(w.id), raw);
    return null;
  } catch {
    return "Trình duyệt không lưu được tiến độ. Phiên hiện tại vẫn hoạt động.";
  }
}
