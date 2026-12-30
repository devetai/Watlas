/** The map says exactly what the state rules say: every reachable session of every real workflow, in both languages. */
import type { Workflow } from "@watlas/contracts";
import { restore, type Session, transition } from "@watlas/workflow-core";
import { describe, expect, it } from "vitest";
import { mapTexts } from "../src/map/texts";
import { diagramModel } from "../src/model";
import { graphState } from "../src/state";
import { real } from "./support/catalog";
import { generated } from "./support/graphs";
import { draw, type DrawnRow, readMap } from "./support/read-map";
import { everySession } from "./support/walk";

type Locale = "vi" | "en";
const STATE = { available: "open", active: "active", completed: "done", inactive: "skipped" } as const;
const STRENGTH = ["unavailable", "alternative", "ahead", "next", "done"];

/** Follows a connection from row to row through lines of the wanted state. `shared`: another line may lie on top of it. */
function leads(rows: DrawnRow[], from: number, to: number, state: string, shared: boolean): boolean {
  let ends = [rows[from]?.x];
  for (let r = from; r < to; r++) {
    const fits = rows[r]?.lines.filter(line => ends.includes(line.from) && (shared ? STRENGTH.indexOf(line.state) >= STRENGTH.indexOf(state) : line.state === state));
    ends = fits?.map(line => line.to) ?? [];
  }
  return ends.includes(rows[to]?.x);
}

/** Every difference between the drawing and today's model, in words. */
function differences(workflow: Workflow, session: Session | null, view: string | null, locale: Locale, shared = false): string[] {
  const text = mapTexts[locale];
  const wrong: string[] = [];
  const check = (ok: boolean, what: string) => {
    if (!ok) wrong.push(`${locale} ${workflow.id}: ${what}`);
  };
  const unplaced = { nodes: workflow.nodes.map(node => ({ node, position: { x: 0, y: 0 } })), routes: new Map() };
  const model = diagramModel(workflow, session, view, unplaced);
  const rows = readMap(draw(workflow, session, view, locale));
  const at = new Map(rows.flatMap((row, i) => (row.id ? [[row.id, i] as const] : [])));
  const stateOf = new Map(model.nodes.map(node => [node.id, node.state]));
  const labelOf = new Map(model.nodes.map(node => [node.id, node.label]));
  check(at.size === model.nodes.length, `${at.size} of ${model.nodes.length} steps`);

  for (const node of model.nodes) {
    const row = rows[at.get(node.id) ?? -1];
    if (!row) continue;
    const begin = !session && node.id === workflow.entryNode;
    const word = { active: text.here, completed: text.done, inactive: text.skipped, available: begin ? text.begin : "" }[node.state];
    check(row.state === STATE[node.state], `${node.id} is ${row.state}, not ${node.state}`);
    check(row.name === node.label && row.note.startsWith(word), `${node.id} shows "${row.seen}"`);
    check((row.note === "") === (word === "" && !row.note.includes("“")), `${node.id} shows "${row.note}" without a reason`);
    check(row.spoken.startsWith([row.name, row.note].filter(Boolean).join(", ")), `${node.id} is not spoken as it is written: "${row.spoken}"`);
    check(!node.decision || row.spoken.includes(text.decision), `${node.id} is not called a decision`);
    check(row.pressed === (view === node.id) && row.current === (node.state === "active"), `marks of ${node.id}`);
    check(row.begin === begin, `ring of ${node.id}`);
  }
  for (const edge of model.edges) {
    const [from, to] = [at.get(edge.source) ?? -1, at.get(edge.target) ?? -1];
    const [source, target] = [stateOf.get(edge.source), stateOf.get(edge.target)];
    const walked = source === "completed" && (target === "completed" || target === "active");
    const next = session ? source === "active" : edge.source === workflow.entryNode;
    const expected = edge.inactive ? (source === "completed" && edge.option ? "alternative" : "unavailable") : walked ? "done" : next ? "next" : "ahead";
    check(leads(rows, from, to, expected, shared), `line ${edge.source} > ${edge.target} ${edge.option ?? ""} is not ${expected}`);
    if (!edge.label) continue;
    // The name of a branch: at its first step, or on a row of its own when it leads straight to a later one.
    const branch = text.branch(edge.label);
    const asked = text.from(labelOf.get(edge.source) ?? "");
    const single = model.edges.filter(other => other.target === edge.target).length === 1;
    const named = single ? rows[to] : rows.find((row, r) => !row.id && row.name === branch && r > from && r < to && row.spoken.includes(asked));
    check(!!named?.seen.includes(branch), `branch "${edge.label}" has no name`);
    check(!!named?.spoken.includes(asked), `branch "${edge.label}" is not spoken with its question: "${named?.spoken}"`);
    if (single) continue;
    check(!!named?.seen.includes(text.straight(labelOf.get(edge.target) ?? "")), `branch "${edge.label}" does not say where it leads`);
    check(named?.state === (edge.inactive ? "skipped" : "open"), `branch "${edge.label}" has the wrong state`);
    check(!!named?.note.startsWith(text.skipped) === edge.inactive, `branch "${edge.label}" says "${named?.note}"`);
  }
  return wrong;
}

/** The rules in other words: a step or line is lost when no way that agrees with the choices goes through it. Only for graphs with few ways. */
function expectedStates({ entryNode, edges, nodes }: Workflow, session: Session | null) {
  const ways: Workflow["edges"][] = [];
  (function walk(id: string, seen: Workflow["edges"]) {
    const next = edges.filter(edge => edge.source === id);
    if (!next.length) ways.push(seen);
    for (const edge of next) walk(edge.target, [...seen, edge]);
  })(entryNode, []);
  const open = ways.filter(way => way.every(edge => !edge.option || (session?.decisions[edge.source] ?? edge.option) === edge.option)).flat();
  const done = session ? [entryNode, ...session.completedNodeIds, ...(session.status === "completed" ? [session.activeNodeId] : [])] : [];
  return {
    steps: nodes.map(({ id }) => {
      if (done.includes(id)) return "completed";
      if (id === session?.activeNodeId) return "active";
      return id === entryNode || open.some(edge => edge.target === id) ? "available" : "inactive";
    }),
    lines: edges.filter(edge => open.includes(edge)).map(edge => edge.id),
  };
}

it("follows the rules about sessions, checked by listing the ways", () => {
  for (const workflow of real.vi) {
    for (const session of [null, ...everySession(workflow)]) {
      const { stateOf, visibleEdges } = graphState(workflow, session);
      const lines = workflow.edges.filter(edge => visibleEdges.has(edge.id)).map(edge => edge.id);
      expect({ steps: workflow.nodes.map(node => stateOf(node.id)), lines }, workflow.id).toEqual(expectedStates(workflow, session));
    }
  }
});

describe.each(["vi", "en"] as const)("state of every real workflow, %s", locale => {
  it("equals the state rules in every reachable session", () => {
    expect(real[locale].length).toBeGreaterThan(0);
    const wrong = real[locale].flatMap(workflow => [
      ...differences(workflow, null, workflow.entryNode, locale),
      ...everySession(workflow).flatMap((session, k) => differences(workflow, session, workflow.nodes[k % workflow.nodes.length]?.id ?? null, locale)),
    ]);
    expect(wrong.slice(0, 20)).toEqual([]);
  }, 60_000);
});

it("draws saved progress and a changed choice", () => {
  const wrong = real.vi.flatMap(workflow =>
    everySession(workflow).filter(session => session.status === "completed").flatMap(session => {
      const saved = restore(workflow, JSON.parse(JSON.stringify(session)));
      const others = workflow.nodes.flatMap(node =>
        (node.options ?? []).filter(option => session.decisions[node.id] && session.decisions[node.id] !== option.id)
          .map(option => transition(workflow, session, { type: "choose", nodeId: node.id, optionId: option.id })));
      return [saved, ...others].flatMap(changed => differences(workflow, changed, null, "vi"));
    }));
  expect(wrong.slice(0, 20)).toEqual([]);
}, 60_000);

it("does with a damaged record what today's diagram does", () => {
  const attempt = (act: () => unknown) => {
    try {
      act();
      return "drawn";
    } catch {
      return "refused";
    }
  };
  for (const workflow of real.vi) {
    const good = everySession(workflow).at(-1) as Session;
    const choice = workflow.nodes.find(node => node.type === "decision")?.id ?? "nothing";
    const damaged = [
      { ...good, decisions: { [choice]: "gone" } },
      { ...good, activeNodeId: "gone" },
      { ...good, completedNodeIds: [] },
      { ...good, completedNodeIds: [...good.completedNodeIds, "gone"] },
      { ...good, decisions: {} },
      { workflowId: workflow.id } as unknown as Session,
    ];
    for (const record of damaged) {
      const today = attempt(() => diagramModel(workflow, record, null));
      expect(attempt(() => draw(workflow, record, null))).toBe(today);
      if (today === "drawn") expect(differences(workflow, record, null, "vi", true)).toEqual([]);
    }
  }
}, 60_000);

it("keeps the state in graphs that no workflow has yet", () => {
  const small = generated().filter(workflow => workflow.edges.length < 400);
  const wrong = small.flatMap(workflow => [
    ...differences(workflow, null, null, "vi", true),
    ...everySession(workflow, workflow.edges.length < 100 ? 25 : 5).flatMap(session => differences(workflow, session, null, "vi", true)),
  ]);
  expect(wrong.slice(0, 20)).toEqual([]);
}, 60_000);

it("is plain HTML without a style, a script or an address", () => {
  const html = draw(real.vi[0] as Workflow, null, null);
  expect(html).not.toMatch(/\sstyle=|<style|<script|https?:/);
  expect(html.match(/<svg(?![^>]*aria-hidden="true")/g)).toBeNull();
});
