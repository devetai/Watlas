import type { WorkflowProgress } from "./bookmarks";

/** Where the reader is, and what comes after it when only one step can. Positions of nodes, for their names. */
export function placeOf({ graph, session }: Pick<WorkflowProgress, "graph" | "session">) {
  const at = (id: string) => graph.nodes.findIndex(node => node.id === id);
  const ways = graph.edges.filter(edge => edge.source === session.activeNodeId);
  const [only] = ways.length === 1 ? ways : [];
  const next = only ? at(only.target) : -1;
  return { now: at(session.activeNodeId), next: next < 0 ? undefined : next, ends: graph.nodes[next]?.type === "end" };
}
