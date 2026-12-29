/** What the reader has done, for lists: read from the saved data (`?demo=reader` lends the page a demo reader, see store.ts). */
import { progressSummary, type Session } from "@watlas/workflow-core";
import { sortByRecent } from "../../../../apps/web/src/lib/recent";
import { definition, type Locale, type Workflow } from "./data";
import { nodeById } from "./route";
import { recent, useStore, workflowsWithProgress } from "./store";

export type Standing = { w: Workflow; session: Session; done: number; total: string; at: string };
const describe = (w: Workflow, session: Session): Standing => { const s = progressSummary(w, session); return { w, session, done: s.completed, total: s.total === null ? s.range.join("–") : `${s.total}`, at: nodeById(w, session.activeNodeId).label }; };

/** Every workflow with usable progress, latest first, by id. */
export function useStandings(l: Locale): Map<string, Standing> {
  useStore();
  const all = sortByRecent(workflowsWithProgress(l).flatMap(({ w, read: r }) => r.session ? [describe(w, r.session)] : []), s => s.w.id, recent());
  return new Map(all.map(s => [s.w.id, s]));
}
