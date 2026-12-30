import dagre from "@dagrejs/dagre";
import type { Workflow } from "@watlas/contracts";
import { nodeOf, type Session } from "@watlas/workflow-core";
import { graphState, texts } from "./state";
export { texts } from "./state";

export const dimensions = { width: 230, height: 84 };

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
  positions = layout(workflow), text = texts.vi) {
  const { stateOf, visibleEdges, path } = graphState(workflow, session);
  const nodes = positions.nodes.map(({node, position}) => {
    const state = stateOf(node.id);
    return {
      id: node.id,
      position,
      label: node.label,
      state,
      ariaLabel: [node.label, node.type === "decision" && text.decision, text[state]].filter(Boolean).join(" · "),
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
