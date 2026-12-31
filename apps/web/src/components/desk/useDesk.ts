import { useEffect, useRef, useState } from "react";
import type { Locale } from "../../i18n/locale";
import { bookmarksChanged, type DashboardWorkflow, type MyWorkflowsData, readMyWorkflows, type WorkflowProgress } from "../../lib/bookmarks";
import { dataClient } from "../../lib/data-client";
import { createGraphLoader } from "../../lib/graph-loader";
import { claimedStatus } from "../../lib/progress";
import { readRecent, sortByRecent } from "../../lib/recent";

const unavailableStore = { getItem() { throw new Error("Storage unavailable"); } };

/** Progress whose graph is still loading. Its place is there already, so the page does not jump when the numbers arrive. */
type Waiting = Pick<WorkflowProgress, "workflow" | "status"> & { loading: true };
export type Shown = (WorkflowProgress & { loading?: never }) | Waiting;

// Reads storage at once, then again as each needed graph arrives.
export function useDesk(locale: Locale, workflows: DashboardWorkflow[], beforeUpdate: () => void) {
  const [data, setData] = useState<(Omit<MyWorkflowsData, "inProgress" | "completed"> & { inProgress: Shown[]; completed: Shown[]; retrying: boolean; retried: boolean }) | null>(null);
  const actions = useRef({ sync() {}, retry() {} });

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retried = false;
    // Replaying every session once per response would be quadratic: collect
    // responses that arrive within the same frame.
    const loader = createGraphLoader(dataClient(locale).execution, () => { timer ??= setTimeout(sync, 16); });
    const read = () => {
      try {
        const next = readMyWorkflows(workflows, window.localStorage, loader.graphs, locale);
        const recent = readRecent(window.localStorage);
        const waiting = next.pending.flatMap((workflow): Waiting[] => {
          const status = claimedStatus(workflow.id, window.localStorage);
          return status ? [{ workflow, status, loading: true }] : [];
        });
        const newest = (items: Shown[], status: Shown["status"]) =>
          sortByRecent([...items, ...waiting.filter(item => item.status === status)], item => item.workflow.id, recent);
        return { ...next, inProgress: newest(next.inProgress, "in-progress"), completed: newest(next.completed, "completed") };
      }
      catch { return readMyWorkflows(workflows, unavailableStore, loader.graphs, locale); }
    };
    function sync() {
      clearTimeout(timer);
      timer = undefined;
      const next = read();
      loader.want([...next.pending, ...next.dataUnavailable].map(workflow => workflow.id));
      if (!next.dataUnavailable.length) retried = false;
      beforeUpdate();
      setData({ ...next, retrying: loader.retrying, retried });
    }
    const retry = () => {
      retried = loader.retry() || retried;
      sync();
    };
    actions.current = { sync, retry };
    sync();
    window.addEventListener(bookmarksChanged, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("online", retry);
    return () => {
      clearTimeout(timer);
      loader.dispose();
      window.removeEventListener(bookmarksChanged, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("online", retry);
    };
  }, [locale, workflows, beforeUpdate]);

  return { data, actions };
}
