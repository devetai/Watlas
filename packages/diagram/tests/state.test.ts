/** A walk through one small workflow, with every expected state written out by hand. */
import { readFileSync } from "node:fs";
import type { Workflow } from "@watlas/contracts";
import { start, transition } from "@watlas/workflow-core";
import { expect, it } from "vitest";
import { routeStates } from "../src/map/states";
import { mapTexts } from "../src/map/texts";
import { draw, readMap } from "./support/read-map";

const workflow: Workflow = JSON.parse(readFileSync(new URL("../../../experiments/phase-0/fixtures/ai-assisted-development/workflow.json", import.meta.url), "utf8"));
const select = (optionId: string) => {
  let s = start(workflow);
  for (const itemId of ["goal", "criteria"]) s = transition(workflow, s, { type: "toggle", nodeId: "requirements", itemId, checked: true });
  s = transition(workflow, s, { type: "complete", nodeId: "requirements" });
  return transition(workflow, s, { type: "choose", nodeId: "complexity", optionId });
};
/** Lines by their ends and option. */
const linesOf = (session: Parameters<typeof routeStates>[1]) => {
  const { lines } = routeStates(workflow, session);
  return Object.fromEntries(workflow.edges.map(({ id, source, target, option }) => [`${source} > ${target}${option ? ` (${option})` : ""}`, lines[id]]));
};

it("leaves every step open before a session", () => {
  const { steps, begin } = routeStates(workflow, null);
  expect(new Set(Object.values(steps))).toEqual(new Set(["open"]));
  expect(Object.keys(steps)).toHaveLength(7);
  expect(begin).toBe(true);
});

it("marks a branch not chosen, keeps the step where it meets the other, and changes no session", () => {
  const session = select("simple");
  const before = structuredClone(session);
  expect(routeStates(workflow, session).steps).toEqual({ start: "done", requirements: "done", complexity: "done", planning: "skipped", implementation: "active", review: "open", end: "open" });
  expect(linesOf(session)).toEqual({
    "start > requirements": "done",
    "requirements > complexity": "done",
    "complexity > implementation (simple)": "done",
    "complexity > planning (complex)": "alternative",
    "planning > implementation": "unavailable",
    "implementation > review": "next",
    "review > end": "ahead",
  });
  readMap(draw(workflow, session, "planning"));
  expect(session).toEqual(before);
});

it("walks only the chosen line where branches meet again", () => {
  const session = select("complex");
  expect(routeStates(workflow, session).steps).toMatchObject({ planning: "active", implementation: "open" });
  expect(linesOf(session)).toMatchObject({ "complexity > implementation (simple)": "alternative", "complexity > planning (complex)": "done", "planning > implementation": "next" });
});

it("has no active step after the end", () => {
  let s = select("simple");
  s = transition(workflow, s, { type: "toggle", nodeId: "implementation", itemId: "scope", checked: true });
  s = transition(workflow, s, { type: "complete", nodeId: "implementation" });
  s = transition(workflow, s, { type: "confirm", nodeId: "review", checked: true });
  s = transition(workflow, s, { type: "complete", nodeId: "review" });
  const { steps } = routeStates(workflow, s);
  expect(steps.end).toBe("done");
  expect(Object.values(steps)).not.toContain("active");
});

it("shows the step on screen without making it the active one", () => {
  const rows = readMap(draw(workflow, select("simple"), "planning"));
  expect(rows.filter(row => row.pressed).map(row => row.id)).toEqual(["planning"]);
  expect(rows.filter(row => row.current).map(row => row.id)).toEqual(["implementation"]);
});

it("says the same graph in the language of the page", () => {
  const plain = (locale: "vi" | "en") => readMap(draw(workflow, select("simple"), "planning", locale)).map(({ id, state, x, lines }) => ({ id, state, x, lines }));
  expect(plain("en")).toEqual(plain("vi"));
  const said = (value: unknown): string => (typeof value === "function" ? value("a") : typeof value === "object" && value ? Object.values(value).map(said).join() : String(value));
  expect(Object.keys(mapTexts.en)).toEqual(Object.keys(mapTexts.vi));
  expect(said(mapTexts.en)).not.toMatch(/[\u0103\u0111\u01A1\u01B0\u1EA0-\u1EF9]/i);
});
