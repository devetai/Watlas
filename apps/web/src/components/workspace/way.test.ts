import type { Workflow } from "@watlas/contracts";
import { describe, expect, it } from "vitest";
import { wayThrough } from "./way";

const node = (id: string, type = "action", options?: string[]) => ({ id, type, label: id, ...(options && { options: options.map(name => ({ id: name, label: name })) }) });
const edge = (source: string, target: string, option?: string) => ({ id: `${source}-${target}`, source, target, ...(option && { option }) });
const workflow = {
  entryNode: "start",
  nodes: [node("start", "start"), node("ask", "decision", ["short", "long"]), node("extra"), node("ask2", "decision", ["a", "b"]), node("a"), node("b"), node("end", "end")],
  edges: [edge("start", "ask"), edge("ask", "ask2", "short"), edge("ask", "extra", "long"), edge("extra", "ask2"), edge("ask2", "a", "a"), edge("ask2", "b", "b"), edge("a", "end"), edge("b", "end")],
} as unknown as Workflow;

describe("the way on which a step is read", () => {
  it("ends at the choice that is open", () => expect(wayThrough(workflow, {}, "ask")).toEqual(["start", "ask"]));
  it("is the chosen way for a step on it", () => expect(wayThrough(workflow, { ask: "long" }, "extra")).toEqual(["start", "ask", "extra", "ask2"]));
  it("leads to a step behind an open choice", () => expect(wayThrough(workflow, {}, "b")).toEqual(["start", "ask", "ask2", "b", "end"]));
  it("leads to a step that was not chosen, and changes no choice", () => {
    const decisions = { ask: "short", ask2: "a" };
    expect(wayThrough(workflow, decisions, "extra")).toEqual(["start", "ask", "extra", "ask2", "a", "end"]);
    expect(decisions).toEqual({ ask: "short", ask2: "a" });
  });
  it("is empty for a step that does not exist", () => expect(wayThrough(workflow, {}, "none")).toEqual([]));
});
