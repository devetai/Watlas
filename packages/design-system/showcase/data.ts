import type { Graph, LineState, Route, RouteStates, StepState } from "../src/cartography/graph";
import type { FieldId } from "../src/primitives/sign";
import fixture from "./fixture.json";

export type Locale = "vi" | "en";
export type Workflow = { id: string; field: FieldId; graph: Graph; title: string; summary?: string; minutes: number; difficulty: string; topic?: string; first?: string; lang?: string };
export type Collection = { id: string; title: string; summary: string; workflowIds: string[]; lang?: string };
type Texts = {
  names: Record<string, string>;
  workflows: Record<string, { title: string; summary?: string; minutes: number; difficulty: string; topic?: string; first?: string; lang?: string }>;
  collections: Collection[];
  samples: { id: string; steps: Record<string, string>; options: Record<string, string> }[];
  steps: {
    nodes: { id: string; label: string; checklist?: { id: string; label: string; required: boolean }[]; options?: { id: string; label: string }[] }[];
    outputs: string[];
  };
};
const graphs = fixture.graphs as unknown as Record<string, { field: FieldId; graph: Graph }>;
const texts = { vi: fixture.vi, en: fixture.en } as unknown as Record<Locale, Texts>;

export const routeOf = (id: string): Route => {
  const found = graphs[id];
  if (!found) throw new Error(`not in the fixture: ${id}`);
  return { id, ...found };
};
export const workflow = (locale: Locale, id: string): Workflow => {
  const text = texts[locale].workflows[id];
  if (!text) throw new Error(`not in the fixture: ${id}`);
  return { ...routeOf(id), ...text };
};
export const collections = (locale: Locale) => texts[locale].collections;
export const collection = (locale: Locale, place: number): Collection => {
  const found = collections(locale)[place];
  if (!found) throw new Error(`no collection ${place}`);
  return found;
};
export const nameOf = (locale: Locale, id: string) => texts[locale].names[id] ?? id;
/** Workflows for the head of Home that this language has. */
export const samplesOf = (locale: Locale) => texts[locale].samples;
export const stepsOf = (locale: Locale) => texts[locale].steps;
export const stepOf = (locale: Locale, id: string) => {
  const found = stepsOf(locale).nodes.find(node => node.id === id);
  if (!found) throw new Error(`no step ${id}`);
  return found;
};

/** States as the engine would give them after the way `done`, with the reader at `active`. */
export function statesAt(graph: Graph, done: readonly string[], active?: string): RouteStates {
  const steps: Record<string, StepState> = {};
  const lines: Record<string, LineState> = {};
  const reached = (id: string) => done.includes(id) || id === active;
  const reachable = new Set<string>();
  const walk = (id: string) => {
    if (reachable.has(id)) return;
    reachable.add(id);
    for (const edge of graph.edges) if (edge.source === id) walk(edge.target);
  };
  if (active) walk(active);
  for (const node of graph.nodes) {
    steps[node.id] = node.id === active ? "active" : done.includes(node.id) ? "done" : reachable.has(node.id) || !active ? "open" : "skipped";
  }
  for (const edge of graph.edges) {
    const from = done.includes(edge.source);
    lines[edge.id] = from && reached(edge.target) ? "done"
      : edge.source === active ? "next"
      : from ? "alternative"
      : reachable.has(edge.source) ? "ahead"
      : "unavailable";
  }
  return { steps, lines };
}
/** In the middle of the workflow that the step parts show: the choice is made. */
export const MIDWAY = { done: ["start", "capture", "reproducible"], active: "isolate" } as const;
