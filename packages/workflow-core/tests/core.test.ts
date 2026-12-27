import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  type ExecutionWorkflow, type Session, type Workflow, canComplete, nodeOf, packExecution, parseExecution, progressSummary, restore,
  selectedPath, start, transition, wouldInvalidate, unpackExecution,
} from "../src/index.ts";

function fixture(id = "ai-assisted-development"): Workflow {
  const path = new URL(`../../../experiments/phase-0/fixtures/${id}/workflow.json`, import.meta.url);
  return JSON.parse(readFileSync(path, "utf8"));
}

const w = fixture();
function check(s: Session, itemId: string) {
  return transition(w, s, { type: "toggle", nodeId: s.activeNodeId, itemId, checked: true });
}
function complete(s: Session) {
  return transition(w, s, { type: "complete", nodeId: s.activeNodeId });
}
function choose(s: Session, optionId: string) {
  return transition(w, s, { type: "choose", nodeId: "complexity", optionId });
}
const first = start(w);
const decision = complete(check(check(first, "goal"), "criteria"));
const complex = choose(decision, "complex");
const implementation = complete(check(complex, "plan"));
const review = complete(check(implementation, "scope"));
const confirmed = transition(w, review, { type: "confirm", nodeId: "review", checked: true });
const done = complete(confirmed);

describe("guided execution", () => {
  it("completes the linear fixture", () => {
    const blog = fixture("technical-blog");
    const s = start(blog);
    expect(progressSummary(blog, s)).toEqual({ completed: 0, total: 2, range: [2, 2] });
    const checked = transition(blog, s, { type: "toggle", nodeId: "outline", itemId: "outline", checked: true });
    const draft = transition(blog, checked, { type: "complete", nodeId: "outline" });
    const end = transition(blog, draft, { type: "complete", nodeId: "draft" });
    expect(end.status).toBe("completed");
    expect(restore(blog, end)).toEqual(end);
  });
  it("counts only selected actionable nodes", () => {
    expect(progressSummary(w, decision)).toEqual({ completed: 1, total: null, range: [4, 5] });
    expect(progressSummary(w, choose(decision, "simple"))).toEqual({ completed: 2, total: 4, range: [4, 4] });
    expect(progressSummary(w, done)).toEqual({ completed: 5, total: 5, range: [5, 5] });
    expect(selectedPath(w, { complexity: "simple" })).not.toContain("planning");
  });
  it("knows the total before a decision when every branch is equally long", () => {
    const node = (id: string, type: string) => type === "decision"
      ? { id, type, options: [{ id: "a" }, { id: "b" }] } : { id, type };
    const even = {
      ...w, id: "even", entryNode: "s",
      nodes: [node("s", "start"), node("d", "decision"), node("x", "action"), node("y", "action"), node("e", "end")],
      edges: [{ source: "s", target: "d" }, { source: "d", target: "x", option: "a" }, { source: "d", target: "y", option: "b" },
        { source: "x", target: "e" }, { source: "y", target: "e" }],
    } as unknown as ExecutionWorkflow;
    expect(progressSummary(even, start(even))).toEqual({ completed: 0, total: 2, range: [2, 2] });
  });
  it("enforces active nodes and required gates", () => {
    expect(canComplete(w, first, "requirements")).toBe(false);
    expect(() => complete(first)).toThrow();
    expect(() => complete(review)).toThrow();
    expect(() => complete(decision)).toThrow();
    expect(() => complete(done)).toThrow();
    expect(() => check(first, "unknown")).toThrow();
    expect(() => choose(first, "simple")).toThrow();
    expect(() => choose(decision, "other")).toThrow();
    expect(() => transition(w, first, { type: "complete", nodeId: "review" })).toThrow();
    expect(() => transition(w, first, { type: "confirm", nodeId: "requirements", checked: true })).toThrow();
  });
  it("preserves upstream state and invalidates even shared descendants", () => {
    const original = structuredClone(done);
    expect(choose(done, "complex")).toBe(done);
    const next = choose(done, "simple");
    expect(next).toEqual(choose(decision, "simple"));
    expect(next.checklist).toEqual(decision.checklist);
    expect(next.checkpoints).toEqual({});
    expect(next.activeNodeId).toBe("implementation");
    expect(next.status).toBe("in-progress");
    expect(done).toEqual(original);
    expect(first.checklist).toEqual({});
  });
  it("requests confirmation only when a changed choice invalidates progress", () => {
    expect(wouldInvalidate(w, complex, "complexity", "simple")).toBe(false);
    expect(wouldInvalidate(w, check(complex, "plan"), "complexity", "simple")).toBe(true);
    expect(wouldInvalidate(w, done, "complexity", "complex")).toBe(false);
    expect(wouldInvalidate(w, implementation, "complexity", "simple")).toBe(true);
  });
  it("discards downstream decisions after changing an earlier decision", () => {
    const nested = fixture();
    nested.nodes.push({ type: "decision", id: "second", label: "Second", contentFile: "second.mdx",
      options: [{ id: "via", label: "Via" }, { id: "skip", label: "Skip" }] });
    nested.edges = nested.edges.map(e => e.source === "planning" ? { ...e, target: "second" } : e);
    nested.edges.push({ id: "a", source: "second", target: "implementation", option: "via" },
      { id: "b", source: "second", target: "review", option: "skip" });
    let s = start(nested);
    for (const itemId of ["goal", "criteria"]) s = transition(nested, s, { type: "toggle", nodeId: "requirements", itemId, checked: true });
    s = transition(nested, s, { type: "complete", nodeId: "requirements" });
    s = transition(nested, s, { type: "choose", nodeId: "complexity", optionId: "complex" });
    s = transition(nested, s, { type: "toggle", nodeId: "planning", itemId: "plan", checked: true });
    s = transition(nested, s, { type: "complete", nodeId: "planning" });
    s = transition(nested, s, { type: "choose", nodeId: "second", optionId: "skip" });
    expect(restore(nested, s)).toEqual(s);
    const changed = transition(nested, s, { type: "choose", nodeId: "complexity", optionId: "simple" });
    expect(changed.decisions).toEqual({ complexity: "simple" });
  });
});

describe("replay", () => {
  it.each([first, decision, complex, implementation, review, confirmed, done])("round trips %#", s => {
    const restored = restore(w, { ...s, secret: "not kept" });
    expect(restored).toEqual(s);
    expect(restored.checklist).not.toBe(s.checklist);
  });
  it("supports compatible text updates and definition reordering", () => {
    const edited = fixture();
    edited.version = "0.1.0";
    nodeOf(edited, "requirements").label = "Đã cập nhật";
    edited.edges.reverse();
    expect(restore(edited, done)).toEqual({ ...done, workflowVersion: edited.version });
  });
  it("rejects structural changes even without a progressVersion bump", () => {
    const edited = fixture();
    edited.edges = edited.edges.map(e => e.option === "simple" ? { ...e, target: "review" } : e);
    expect(() => restore(edited, first)).toThrow(/graph/);
  });
  it.each([
    { storageVersion: 2 }, { workflowId: "other" }, { progressVersion: 2 }, { workflowVersion: "abc" },
    { completedNodeIds: ["implementation"] }, { activeNodeId: "planning" }, { status: "in-progress" },
    { checklist: {} }, { checklist: { ...done.checklist, "requirements.criteria": 1 } },
    { checkpoints: { review: false } }, { checkpoints: { review: true, start: true } },
    { decisions: { complexity: "simple" } }, { decisions: { ...done.decisions, ghost: "x" } },
    { decisions: [] }, { checklist: null }, { graphSignature: undefined },
  ])("rejects invalid saved fields %#", patch => {
    expect(() => restore(w, { ...done, ...patch })).toThrow();
  });
  it("rejects premature and off-path state", () => {
    expect(() => restore(w, { ...first, decisions: done.decisions })).toThrow();
    expect(() => restore(w, { ...first, checklist: { "planning.plan": true } })).toThrow();
    expect(() => restore(w, { ...first, checkpoints: { review: true } })).toThrow();
  });
});

describe("parseExecution", () => {
  const graph = () => ({
    id: "demo", schemaVersion: 1, version: "1.0.0", progressVersion: 1, entryNode: "start",
    nodes: [
      { id: "start", type: "start" }, { id: "pick", type: "decision", options: [{ id: "a" }, { id: "b" }] },
      { id: "work", type: "action", checklist: [{ id: "item", required: true }] }, { id: "check", type: "checkpoint" }, { id: "end", type: "end" },
    ],
    edges: [
      { source: "start", target: "pick" }, { source: "pick", target: "work", option: "a" }, { source: "pick", target: "check", option: "b" },
      { source: "work", target: "check" }, { source: "check", target: "end" },
    ],
  });
  type Graph = ReturnType<typeof graph>;
  it("accepts a valid projection unchanged", () => {
    expect(parseExecution(JSON.parse(JSON.stringify(graph())), "demo")).toEqual(graph());
  });
  it("survives the compact file format, including optional and empty checklists", () => {
    const source = graph() as ExecutionWorkflow;
    const nodes = source.nodes.map(node => node.type === "action" ? { ...node, checklist: [{ id: "item", required: true }, { id: "extra", required: false }] }
      : node.type === "checkpoint" ? { ...node, checklist: [] } : node);
    for (const execution of [source, { ...source, nodes }]) {
      expect(parseExecution(unpackExecution(JSON.parse(JSON.stringify(packExecution(execution)))), "demo")).toEqual(execution);
    }
  });
  it.each<[string, (packed: { nodes: unknown[][]; edges: unknown[][] }) => unknown]>([
    ["non-object", () => null], ["object nodes", () => graph()], ["edge outside the graph", p => ({ ...p, edges: [[0, 99], ...p.edges.slice(1)] })],
    ["text position", p => ({ ...p, edges: [["length", 1], ...p.edges.slice(1)] })], ["null items", p => ({ ...p, nodes: p.nodes.map(([id, type]) => [id, type, null]) })],
    ["unnamed item", p => ({ ...p, nodes: p.nodes.map(n => n[1] === "action" ? ["work", "action", ["?"]] : n) })],
  ])("rejects a packed %s", (_name, change) => {
    expect(() => parseExecution(unpackExecution(change(JSON.parse(JSON.stringify(packExecution(graph() as ExecutionWorkflow))))), "demo")).toThrow(/execution/i);
  });
  it.each<[string, (g: Graph) => unknown]>([
    ["non-object", () => null], ["other workflow", g => ({ ...g, id: "other" })], ["schema version", g => ({ ...g, schemaVersion: 2 })],
    ["progress version", g => ({ ...g, progressVersion: "1" })], ["progress version zero", g => ({ ...g, progressVersion: 0 })],
    ["null checklist", g => ({ ...g, nodes: g.nodes.map(n => n.id === "work" ? { ...n, checklist: null } : n) })], ["no nodes", g => ({ ...g, nodes: [] })], ["no edges", g => ({ ...g, edges: undefined })],
    ["truncated nodes", g => ({ ...g, nodes: g.nodes.slice(0, 3) })], ["truncated edges", g => ({ ...g, edges: g.edges.slice(1) })],
    ["duplicate node", g => ({ ...g, nodes: [...g.nodes, g.nodes[0]] })], ["unknown type", g => ({ ...g, nodes: [{ id: "x", type: "loop" }, ...g.nodes] })],
    ["decision without options", g => ({ ...g, nodes: g.nodes.map(n => n.type === "decision" ? { id: n.id, type: n.type } : n) })],
    ["untyped checklist", g => ({ ...g, nodes: g.nodes.map(n => n.id === "work" ? { ...n, checklist: [{ id: "item" }] } : n) })],
    ["wrong entry", g => ({ ...g, entryNode: "work" })], ["unknown option", g => ({ ...g, edges: g.edges.map(e => e.option === "a" ? { ...e, option: "z" } : e) })],
    ["cycle", g => ({ ...g, edges: g.edges.map(e => e.source === "check" ? { ...e, target: "work" } : e) })],
  ])("rejects %s", (_name, change) => {
    expect(() => parseExecution(change(graph()), "demo")).toThrow(/execution/i);
  });
});
