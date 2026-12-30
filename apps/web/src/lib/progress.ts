import { restore, start, type ExecutionWorkflow, type Session, type Workflow } from "@watlas/workflow-core";
import type { Locale } from "../i18n/locale";
import { storageTexts } from "../i18n/storage";
import { progressKey, readRawProgress } from "./stored-progress";
export * from "./stored-progress";

const key = progressKey;
const maxBytes = 2_000_000;
function checkSize(raw: string) {
  if (raw.length > maxBytes || new TextEncoder().encode(raw).length > maxBytes) {
    throw new Error("Oversized session");
  }
}

type ReadResult = { session: Session | null; warning: string | null; requiresReset: boolean };

/** Whether anything is stored, without judging it. Throws when storage is unreadable. */
export const hasStoredProgress = (id: string, store: Pick<Storage, "getItem">) => readRawProgress(id, store) !== null;

export function readProgress(w: ExecutionWorkflow, store: Pick<Storage, "getItem">, locale: Locale = "vi"): ReadResult {
  const text = storageTexts[locale];
  let raw: string | null;
  try {
    raw = store.getItem(key(w.id));
  } catch {
    return { session: null, warning: text.unreadable, requiresReset: false };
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
    return { session: null, warning: ahead ? text.newer : older ? text.outdated : text.damaged, requiresReset: true };
  }
}

/** Deletes the stored progress of one workflow. Throws when storage refuses. */
export const removeProgress = (id: string, store: Pick<Storage, "removeItem">) => store.removeItem(key(id));

export function saveProgress(w: Workflow, s: Session, store: Pick<Storage, "setItem">, locale: Locale = "vi"): string | null {
  try {
    const raw = JSON.stringify(restore(w, s));
    checkSize(raw);
    store.setItem(key(w.id), raw);
    return null;
  } catch {
    return storageTexts[locale].notSaved;
  }
}
