import { readFileSync } from "node:fs";
import type { Workflow } from "@watlas/contracts";
import { start, transition } from "@watlas/workflow-core";
import { expect, it } from "vitest";
import { diagramModel, dimensions, layout, texts } from "../src/model";

const workflow: Workflow = JSON.parse(readFileSync(
  new URL("../../../experiments/phase-0/fixtures/ai-assisted-development/workflow.json", import.meta.url), "utf8"));
const select = (optionId: string) => {
  let s = start(workflow);
  for (const itemId of ["goal","criteria"]) {
    s = transition(workflow, s, { type:"toggle",nodeId:"requirements",itemId,checked:true });
  }
  s = transition(workflow,s,{type:"complete",nodeId:"requirements"});
  return transition(workflow,s,{type:"choose",nodeId:"complexity",optionId});
};

it("lays out the full graph deterministically, independent of preview", () => {
  const model = diagramModel(workflow,null,"planning");
  expect(model.nodes).toHaveLength(7);
  expect(model.edges).toHaveLength(workflow.edges.length);
  expect(model.nodes.every(n => n.state === "available")).toBe(true);
  expect(model.nodes.map(n => n.position)).toEqual(layout(workflow).nodes.map(n => n.position));
  expect(model.nodes.every(n => Number.isFinite(n.position.x) && Number.isFinite(n.position.y))).toBe(true);
});
it("marks an inactive branch without mutating execution or hiding its merge point", () => {
  const session = select("simple");
  const before = structuredClone(session);
  const model = diagramModel(workflow,session,"planning");
  expect(model.nodes.find(n => n.id === "planning")).toMatchObject({state:"inactive", preview:true});
  expect(model.nodes.find(n => n.id === "implementation")?.state).toBe("active");
  expect(model.edges.filter(e => e.inactive)).toHaveLength(2);
  expect(model.edges.find(e => e.option === "simple")).toMatchObject({selected:true, label:"Đơn giản"});
  expect(session).toEqual(before);
});
it("highlights only the chosen edge through a converging branch", () => {
  const model = diagramModel(workflow,select("complex"),null);
  expect(model.edges.find(e => e.option === "simple")).toMatchObject({inactive:true, selected:false});
  expect(model.nodes.find(n => n.id === "planning")?.state).toBe("active");
  expect(model.nodes.find(n => n.id === "implementation")?.state).toBe("available");
});
it("marks terminal completion without leaving an active node", () => {
  let s = select("simple");
  s = transition(workflow,s,{type:"toggle",nodeId:"implementation",itemId:"scope",checked:true});
  s = transition(workflow,s,{type:"complete",nodeId:"implementation"});
  s = transition(workflow,s,{type:"confirm",nodeId:"review",checked:true});
  s = transition(workflow,s,{type:"complete",nodeId:"review"});
  const model = diagramModel(workflow,s,"end");
  expect(model.nodes.some(n => n.state === "active")).toBe(false);
  expect(model.nodes.find(n => n.id === "end")?.state).toBe("completed");
});

it("routes the direct decision edge outside the skipped planning node", () => {
  const { nodes, routes } = layout(workflow);
  const choices = diagramModel(workflow, null, null).edges.filter(e => e.source === "complexity");
  expect(choices.map(e => e.label).sort()).toEqual(["Phức tạp", "Đơn giản"]);
  const labels = choices.map(e => e.route?.[0]);
  expect(labels.every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
  expect(Math.abs((labels[0]?.x ?? 0) - (labels[1]?.x ?? 0))).toBeGreaterThan(90);
  const plan = nodes.find(n => n.node.id === "planning")?.position;
  const direct = workflow.edges.find(e => e.option === "simple");
  if (!plan || !direct) throw new Error("Missing fixture branch");
  const points = routes.get(direct.id) ?? [];
  expect(points.length).toBeGreaterThan(1);
  expect(points.every(p => p.x < plan.x || p.x > plan.x + dimensions.width)).toBe(true);
});


it("does not show preview highlight for the initial guide or active step", () => {
  const initial = diagramModel(workflow, null, workflow.entryNode);
  expect(initial.nodes.some(node => node.preview)).toBe(false);
  const session = start(workflow);
  const active = diagramModel(workflow, session, session.activeNodeId);
  expect(active.nodes.some(node => node.preview)).toBe(false);
  expect(active.nodes.find(node => node.id === session.activeNodeId)?.state).toBe("active");
});
it("says the same graph in the language of the page", () => {
  const vi = diagramModel(workflow, select("simple"), "planning");
  const en = diagramModel(workflow, select("simple"), "planning", layout(workflow), texts.en);
  expect(en.nodes.map(({ id, state, position }) => ({ id, state, position }))).toEqual(vi.nodes.map(({ id, state, position }) => ({ id, state, position })));
  expect(Object.keys(texts.en)).toEqual(Object.keys(texts.vi));
  expect(JSON.stringify({ ...texts.en, edge: texts.en.edge("a", "b") })).not.toMatch(/[\u0103\u0111\u01A1\u01B0\u1EA0-\u1EF9]/i);
});
