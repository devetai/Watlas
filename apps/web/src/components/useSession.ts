import { type Session, type Workflow, start } from "@watlas/workflow-core";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n/locale";
import { workspaceTexts } from "../i18n/workspace";
import { progressKey, readProgress, readRawProgress, saveProgress } from "../lib/progress";
import { touchRecent } from "../lib/recent";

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
  diverged: false | "changed" | "deleted";
};

/** What to tell a reader whose unsaved work meets another stored state. */
const conflicting = (raw: string | null, { deletedCopy, otherCopy }: typeof workspaceTexts[Locale]) => raw === null
  ? { warning: deletedCopy, diverged: "deleted" as const }
  : { warning: otherCopy, diverged: "changed" as const };

/** One workflow's session. Storage is shared by every open tab and by pages the
 * browser keeps for Back, so it is compared with what this page last saw before
 * each write: newer progress is shown, never overwritten. */
export function useSession(workflow: Workflow, onExternalChange: () => void, locale: Locale) {
  const text = workspaceTexts[locale];
  const { blocked, conflict, kept } = text;
  const [state, setState] = useState<State>({ session: null, requiresReset: false, warning: null, notice: null, unsaved: false, diverged: false });
  const seen = useRef<string | null>(null);
  const memoryOnly = useRef(false);
  const unsaved = useRef(false);
  const changed = useRef(onExternalChange);
  changed.current = onExternalChange;

  function load(news: string | null, first = false) {
    try {
      const saved = readProgress(workflow, localStorage, locale);
      const done = saved.session?.status === "in-progress" ? saved.session.completedNodeIds.length : 0;
      const notice = first && done ? text.resumed(done) : news;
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
    loadLatest.current(null, true);
    function sync() {
      if (memoryOnly.current) return;
      let raw: string | null;
      try { raw = readRawProgress(workflow.id, localStorage); } catch { return; }
      if (raw === seen.current) return;
      // Unsaved work on this page is not thrown away for another tab's copy.
      if (unsaved.current) {
        setState(previous => ({ ...previous, ...conflicting(raw, text) }));
        return;
      }
      loadLatest.current(text.updated);
      changed.current();
    }
    const storage = (event: StorageEvent) => { if (event.key === null || event.key === progressKey(workflow.id)) sync(); };
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", sync);
    };
  }, [workflow, text]);

  // Registered only while something would be lost: the listener disables the back/forward cache.
  useEffect(() => {
    if (!state.unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.unsaved]);

  /** False when newer progress from another tab was loaded instead. */
  function save(session: Session, notice: string | null = null): boolean {
    const show = (warning: string | null, failed: boolean, diverged: State["diverged"] = false) => {
      unsaved.current = failed;
      setState({ session, requiresReset: false, warning, notice: failed ? null : notice, unsaved: failed, diverged });
    };
    if (memoryOnly.current) { show(blocked, true); return true; }
    try {
      const raw = readRawProgress(workflow.id, localStorage);
      if (raw !== seen.current) {
        if (unsaved.current) {
          const { warning, diverged } = conflicting(raw, text);
          show(warning, true, diverged);
          return true;
        }
        load(conflict);
        return false;
      }
      const error = saveProgress(workflow, session, localStorage, locale);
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

  /** True when nothing is left unsaved. */
  function settle(write: (session: Session, notice: string) => unknown) {
    if (state.session) write(state.session, kept);
    if (unsaved.current) setState(previous => ({ ...previous, warning: `${text.stillUnsaved} ${previous.warning ?? ""}` }));
    return !unsaved.current;
  }

  return {
    ...state, save,
    canRetry: state.unsaved && !memoryOnly.current,
    retry: () => settle(save),
    keepMine: () => settle(overwrite),
    useStored: () => { load(null); return true; },
    begin: () => (state.diverged ? overwrite : save)(start(workflow)),
  };
}
