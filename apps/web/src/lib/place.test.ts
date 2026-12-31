import { start, transition } from "@watlas/workflow-core";
import { describe, expect, it } from "vitest";
import { readCatalog } from "../catalog";
import { drawn } from "./drawn";
import { placeOf } from "./place";

describe("place of the reader", () => {
  const graph = readCatalog().find(({ id }) => id === "technical-blog");
  if (!graph) throw new Error("No sample");
  it("names the step, what follows, and the end", () => {
    let session = start(graph);
    const at = graph.nodes.findIndex(({ id }) => id === session.activeNodeId);
    expect(placeOf({ graph, session })).toEqual({ now: at, next: at + 1, ends: false });
    for (const item of graph.nodes[at]?.checklist ?? []) session = transition(graph, session, { type: "toggle", nodeId: session.activeNodeId, itemId: item.id, checked: true });
    session = transition(graph, session, { type: "complete", nodeId: session.activeNodeId });
    expect(placeOf({ graph, session }).ends).toBe(true);
  });
  it("promises nothing after a choice that is still open, for every workflow that has one", () => {
    for (const workflow of readCatalog()) {
      const choice = workflow.nodes.find(node => node.type === "decision");
      if (choice) expect(placeOf({ graph: workflow, session: { ...start(workflow), activeNodeId: choice.id } }).next, workflow.id).toBeUndefined();
    }
  });
  it("draws one state for every step and line", () => {
    for (const workflow of readCatalog()) {
      const { graph, states } = drawn({ graph: workflow, session: start(workflow) });
      expect(Object.keys(states.steps)).toHaveLength(workflow.nodes.length);
      expect(new Set(graph.edges.map(({ id }) => id)).size).toBe(Object.keys(states.lines).length);
    }
  });
});
