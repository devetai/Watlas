import { type ExecutionWorkflow, progressSummary, type Session, type Workflow } from "@watlas/workflow-core";
import type { Locale } from "../i18n/locale";
import { readBookmarks } from "./bookmark-list";
import type { ExecutionGraphs } from "./graph-loader";
import { hasStoredProgress, readProgress } from "./progress";
export * from "./bookmark-list";

type Reader = Pick<Storage, "getItem">;

// Card metadata only. Execution graphs are fetched when needed.
export type DashboardWorkflow = Pick<Workflow, "id" | "title" | "domain" | "estimatedMinutes"> & {
  difficulty?: "beginner" | "intermediate" | "advanced";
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
  /** What the numbers were read from: the drawings show the same. */
  graph: ExecutionWorkflow;
  session: Session;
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
    const item = { workflow, status: data.session.status, ...progressSummary(graph, data.session), graph, session: data.session };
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
