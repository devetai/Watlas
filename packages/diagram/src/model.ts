import dagre from "@dagrejs/dagre";
import type { Workflow } from "@watlas/contracts";
import { nodeOf, outgoing, selectedPath, type Session } from "@watlas/workflow-core";

export const dimensions = { width: 230, height: 84 };
export const labels = {
  active: "Đang làm",
  completed: "Đã hoàn thành",
  available: "Có thể xem",
  inactive: "Nhánh không chọn",
};

export function layout(workflow: Workflow) {
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: "TB", nodesep: 36, ranksep: 36, marginx: 12, marginy: 12 });
  for (const node of workflow.nodes) graph.setNode(node.id, { ...dimensions });
  for (const edge of workflow.edges) graph.setEdge(edge.source, edge.target, {});
  dagre.layout(graph);
  const nodes = workflow.nodes.map(node => {
    const { x, y } = graph.node(node.id);
    return {
      node,
      position: { x: x - dimensions.width / 2, y: y - dimensions.height / 2 },
    };
  }).sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  const routes = new Map<string, { x: number; y: number }[]>(workflow.edges.map(edge => [
    edge.id, graph.edge(edge.source, edge.target).points.slice(1, -1),
  ]));
  return { nodes, routes };
}

export function diagramModel(workflow: Workflow, session: Session | null, view: string | null,
  positions = layout(workflow)) {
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
  const path = session ? selectedPath(workflow, session.decisions) : [];
  const done = new Set(session?.completedNodeIds);
  if (session) done.add(workflow.entryNode);
  if (session?.status === "completed") done.add(session.activeNodeId);
  function stateOf(id: string): keyof typeof labels {
    if (done.has(id)) return "completed";
    if (id === session?.activeNodeId) return "active";
    return reachable.has(id) ? "available" : "inactive";
  }
  const nodes = positions.nodes.map(({node, position}) => {
    const state = stateOf(node.id);
    return {
      id: node.id,
      position,
      label: node.label,
      state,
      ariaLabel: [node.label, node.type === "decision" && "Quyết định", labels[state]].filter(Boolean).join(" · "),
      decision: node.type === "decision",
      terminal: node.type === "start" || node.type === "end",
      preview: view === node.id && view !== (session?.activeNodeId ?? workflow.entryNode),
    };
  });
  const edges = workflow.edges.map(edge => {
    const index = path.indexOf(edge.source);
    return {
      ...edge,
      route: positions.routes.get(edge.id),
      label: nodeOf(workflow, edge.source).options?.find(option => option.id === edge.option)?.label,
      selected: index !== -1 && path[index + 1] === edge.target,
      inactive: !visibleEdges.has(edge.id),
    };
  });
  return { nodes, edges };
}
