/** What the engine knows about a graph and a session, for every form of the map. The only place with rules about sessions; it knows no layout. */
import { type ExecutionEdge, type ExecutionWorkflow, outgoing, selectedPath, type Session } from "@watlas/workflow-core";

/** A graph as the engine reads it, with a name for every edge. A whole workflow is one. */
export type StatedGraph = Omit<ExecutionWorkflow, "edges"> & { edges: readonly (ExecutionEdge & { id: string })[] };

export type State = "active" | "completed" | "available" | "inactive";

export function graphState(workflow: StatedGraph, session: Session | null) {
  // Before a decision, all its branches remain available. A shared descendant
  // stays available when another route still reaches it.
  const reachable = new Set([workflow.entryNode]);
  const visibleEdges = new Set<string>();
  for (const id of reachable) {
    const decision = session?.decisions[id];
    for (const edge of outgoing(workflow, id)) {
      if (!decision || decision === edge.option) {
        reachable.add(edge.target);
        visibleEdges.add(edge.id);
      }
    }
  }
  // The engine refuses a choice that this workflow does not have. Then there is no state to draw.
  if (session) selectedPath(workflow, session.decisions);
  const done = new Set(session?.completedNodeIds);
  if (session) done.add(workflow.entryNode);
  if (session?.status === "completed") done.add(session.activeNodeId);
  function stateOf(id: string): State {
    if (done.has(id)) return "completed";
    if (id === session?.activeNodeId) return "active";
    return reachable.has(id) ? "available" : "inactive";
  }
  return { stateOf, visibleEdges };
}
