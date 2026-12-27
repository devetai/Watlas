import { type Session, type Workflow, start } from "@watlas/workflow-core";
import { useEffect, useRef, useState } from "react";
import { progressKey, readProgress, readRawProgress, saveProgress } from "../lib/progress";
import { touchRecent } from "../lib/recent";

const blocked = "Trình duyệt không cho phép lưu tiến độ. Bạn vẫn có thể tiếp tục, nhưng tiến độ sẽ mất khi tải lại hoặc rời trang.";
const updated = "Tiến độ vừa thay đổi ở tab khác. Đây là bản mới nhất.";
const conflict = "Tiến độ đã thay đổi ở tab khác nên thao tác vừa rồi chưa được áp dụng. Đây là bản mới nhất; hãy thực hiện lại nếu cần.";
const otherCopy = "Tab khác đã lưu tiến độ khác, còn phần làm ở tab này chưa được lưu. Hãy chọn bản muốn giữ.";
const kept = "Đã lưu tiến độ.";

type State = {
  session: Session | null;
  requiresReset: boolean;
  /** Something about the stored data the reader should know. */
  warning: string | null;
  /** News from another tab. */
  notice: string | null;
  /** The session on screen is newer than what is stored. */
  unsaved: boolean;
  /** Unsaved here while another tab stored something else: the reader has to choose. */
  diverged: boolean;
};

/** One workflow's session. Storage is shared by every open tab and by pages the
 * browser keeps for Back, so it is compared with what this page last saw before
 * each write: newer progress is shown, never overwritten. */
export function useSession(workflow: Workflow, onExternalChange: () => void) {
  const [state, setState] = useState<State>({ session: null, requiresReset: false, warning: null, notice: null, unsaved: false, diverged: false });
  const seen = useRef<string | null>(null);
  const memoryOnly = useRef(false);
  const unsaved = useRef(false);
  const changed = useRef(onExternalChange);
  changed.current = onExternalChange;

  function load(notice: string | null) {
    try {
      const saved = readProgress(workflow, localStorage);
      memoryOnly.current = !!saved.warning && !saved.requiresReset;
      if (!memoryOnly.current) seen.current = readRawProgress(workflow.id, localStorage);
      unsaved.current = false;
      setState({ session: saved.session, requiresReset: saved.requiresReset, warning: memoryOnly.current ? blocked : saved.warning, notice, unsaved: false, diverged: false });
    } catch {
      memoryOnly.current = true;
      setState(previous => ({ ...previous, warning: blocked, notice: null }));
    }
  }
  const loadLatest = useRef(load);
  loadLatest.current = load;

  useEffect(() => {
    loadLatest.current(null);
    function sync() {
      if (memoryOnly.current) return;
      try { if (readRawProgress(workflow.id, localStorage) === seen.current) return; } catch { return; }
      // Unsaved work on this page is not thrown away for another tab's copy.
      if (unsaved.current) {
        setState(previous => ({ ...previous, warning: otherCopy, diverged: true }));
        return;
      }
      loadLatest.current(updated);
      changed.current();
    }
    const storage = (event: StorageEvent) => { if (event.key === null || event.key === progressKey(workflow.id)) sync(); };
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", sync);
    };
  }, [workflow]);

  // Registered only while something would be lost: the listener disables the back/forward cache.
  useEffect(() => {
    if (!state.unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.unsaved]);

  /** False when newer progress from another tab was loaded instead. */
  function save(session: Session, notice: string | null = null): boolean {
    const show = (warning: string | null, failed: boolean) => {
      unsaved.current = failed;
      setState({ session, requiresReset: false, warning, notice: failed ? null : notice, unsaved: failed, diverged: warning === otherCopy });
    };
    if (memoryOnly.current) { show(blocked, true); return true; }
    try {
      if (readRawProgress(workflow.id, localStorage) !== seen.current) {
        if (unsaved.current) { show(otherCopy, true); return true; }
        load(conflict);
        return false;
      }
      const error = saveProgress(workflow, session, localStorage);
      if (!error) {
        seen.current = readRawProgress(workflow.id, localStorage);
        touchRecent(workflow.id, localStorage);
      }
      show(error, !!error);
    } catch {
      memoryOnly.current = true;
      show(blocked, true);
    }
    return true;
  }

  /** Only after the reader chose this page's copy over the stored one. */
  function overwrite(session: Session, notice: string | null = null) {
    try { seen.current = readRawProgress(workflow.id, localStorage); } catch { /* save() reports it. */ }
    save(session, notice);
  }

  return {
    ...state, save,
    canRetry: state.unsaved && !memoryOnly.current,
    retry: () => { if (state.session) save(state.session, kept); },
    keepMine: () => { if (state.session) overwrite(state.session, kept); },
    useStored: () => load(null),
    begin: () => (state.diverged ? overwrite : save)(start(workflow)),
  };
}
