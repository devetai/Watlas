import { routeStates } from "@watlas/diagram/states";
import type { WorkflowProgress } from "./bookmarks";

/** What the drawings of the design system need of a workflow with progress. */
export function drawn({ graph, session }: Pick<WorkflowProgress, "graph" | "session">) {
  // Execution data has no names for its edges. The place of an edge is one.
  const named = { ...graph, edges: graph.edges.map((edge, index) => ({ ...edge, id: String(index) })) };
  return { graph: named, states: routeStates(named, session) };
}
