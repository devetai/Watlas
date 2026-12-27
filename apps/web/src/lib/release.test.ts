import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readEntries } from "../catalog";
import { canComplete, nodeOf, progressSummary, restore, start, transition, type Session, type Workflow } from "@watlas/workflow-core";

function runPaths(workflow: Workflow, state = start(workflow)): Session[] {
  expect(restore(workflow, JSON.parse(JSON.stringify(state)))).toEqual(state);
  if (state.status === "completed") {
    const progress = progressSummary(workflow,state);
    expect(progress.completed).toBe(progress.total);
    return [state];
  }
  const node = nodeOf(workflow,state.activeNodeId);
  if (node.type === "decision") return node.options.flatMap(option => runPaths(workflow,transition(workflow,state,{type:"choose",nodeId:node.id,optionId:option.id})));
  expect(["action","checkpoint"]).toContain(node.type);
  if (node.checklist?.some(item => item.required) || node.type === "checkpoint") {
    expect(canComplete(workflow,state,node.id)).toBe(false);
    expect(() => transition(workflow,state,{type:"complete",nodeId:node.id})).toThrow();
  }
  for (const item of node.checklist ?? []) {
    if (item.required) state = transition(workflow,state,{type:"toggle",nodeId:node.id,itemId:item.id,checked:true});
  }
  if (node.type === "checkpoint") {
    expect(canComplete(workflow,state,node.id)).toBe(false);
    state = transition(workflow,state,{type:"confirm",nodeId:node.id,checked:true});
  }
  expect(canComplete(workflow,state,node.id)).toBe(true);
  return runPaths(workflow,transition(workflow,state,{type:"complete",nodeId:node.id}));
}

function expectedPaths(workflow: Workflow, nodeId = workflow.entryNode): number {
  const edges = workflow.edges.filter(edge => edge.source === nodeId);
  return edges.length ? edges.reduce((count, edge) => count + expectedPaths(workflow, edge.target), 0) : 1;
}

const entries = readEntries();
describe("reviewed release workflow paths", () => {
  it("contains the complete reviewed corpus", () => expect(entries.map(entry => entry.definition.id)).toEqual(
    readdirSync(new URL("../../../../content-release/", import.meta.url), { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort()));
  it.each(entries.map(entry => [entry.definition.id,entry.definition] as const))("%s completes every decision path with canonical restore", (_id,workflow) => {
    const paths = runPaths(workflow);
    expect(paths).toHaveLength(expectedPaths(workflow));
    const reached = new Set([workflow.entryNode, ...paths.flatMap(state => [...state.completedNodeIds, state.activeNodeId])]);
    expect(reached).toEqual(new Set(workflow.nodes.map(node => node.id)));
  });
  it.each(["technical-blog","ai-assisted-development"])("preserves legacy %s stored sessions", id => {
    const old = JSON.parse(readFileSync(new URL(`../../../../experiments/phase-0/fixtures/${id}/workflow.json`,import.meta.url),"utf8")) as Workflow;
    const next = entries.find(entry => entry.definition.id === id)?.definition;
    expect(next).toBeDefined();
    if (!next) throw new Error("Missing workflow");
    for (const saved of [start(old),...runPaths(old)]) {
      expect(restore(next,saved)).toEqual({...saved,workflowVersion:next.version});
    }
  });
});
