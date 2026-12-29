/** Demo states: sessions played through the real engine and kept in memory. Every page reads them through `box` in store.ts, never from storage. */
import { type Session, start, transition } from "@watlas/workflow-core";
import { bookmarksKey } from "../../../../apps/web/src/lib/bookmarks";
import { progressKey } from "../../../../apps/web/src/lib/progress";
import { recentKey } from "../../../../apps/web/src/lib/recent";
import { definition, type Workflow } from "./data";
import { nodeById, read } from "./route";
import { CARRIED, type Place } from "./router";
/** Ticks everything the active step asks for, or only the first part of it. */
export function tick(w: Workflow, s: Session, all = true): Session {
  const n = nodeById(w, s.activeNodeId), list = n.checklist ?? [];
  for (const i of all ? list : list.slice(0, Math.floor(list.length / 2))) s = transition(w, s, { type: "toggle", nodeId: n.id, itemId: i.id, checked: true });
  return all && n.type === "checkpoint" ? transition(w, s, { type: "confirm", nodeId: n.id, checked: true }) : s;
}
/** Works until `stop` says so, taking the given option at every choice. */
export function play(w: Workflow, stop: (s: Session) => boolean = () => false, option = richOption(w)): Session {
  let s = start(w);
  while (s.status !== "completed" && !stop(s)) {
    const n = nodeById(w, s.activeNodeId);
    s = n.type === "decision" ? transition(w, s, { type: "choose", nodeId: n.id, optionId: n.options[option]!.id }) : transition(w, tick(w, s), { type: "complete", nodeId: n.id });
  }
  return s;
}
export const at = (w: Workflow, type: string) => (s: Session) => nodeById(w, s.activeNodeId).type === type;
/** The option whose branch has a step of its own, so that a sample shows a branch. */
export const richOption = (w: Workflow) => { const d = w.nodes.find(n => n.type === "decision"); return Math.max(0, d?.options?.findIndex(o => !read(w).shared(w.edges.find(e => e.source === d.id && e.option === o.id)!.target)) ?? 0); };
/** Into the first step after the choice, or one step in if nothing divides. */
export const midway = (w: Workflow, option?: number) => play(w, s => Object.keys(s.decisions).length > 0 || (!w.nodes.some(n => n.type === "decision") && s.completedNodeIds.length > 0), option);

/** What a page needs of a Storage. */
export type Shelf = { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void; removeItem: (k: string) => void; key: (i: number) => string | null; readonly length: number };
export function shelf(entries: Iterable<[string, string]> = []): Shelf { const m = new Map(entries); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; }
const list = (key: string, workflowIds: string[]): [string, string] => [key, JSON.stringify({ storageVersion: 1, workflowIds })];

/** The one reader of the mockup, latest work first: three workflows under way, two finished. The first and the two finished ones belong to one learning path. */
export const readerSession: Record<string, (w: Workflow) => Session> = {
  "debug-reproduction": w => midway(w), "prompt-improvement": w => play(w, at(w, "decision")), "technical-tutorial": w => play(w, s => s.completedNodeIds.length === 1), "readme-first-run": w => play(w), "legacy-module-map": w => play(w),
};
export const readerEntries = (): [string, string][] => [...Object.entries(readerSession).map(([id, make]): [string, string] => [progressKey(id), JSON.stringify(make(definition("vi", id)!))]), list(recentKey, Object.keys(readerSession)), list(bookmarksKey, ["rag-design", "article-performance-review", "safe-refactoring", "debug-reproduction"])];
/** States of one workflow: ?demo=<name> on its pages. A state without a session here starts empty. */
export const demoSessions: Record<string, ((w: Workflow) => Session | string) | null> = {
  new: null, loading: null, damaged: () => "{", progress: w => tick(w, midway(w), false), decision: w => play(w, at(w, "decision")), branches: w => play(w, at(w, "decision")), checkpoint: w => tick(w, play(w, at(w, "checkpoint")), false), completed: w => play(w),
  resume: w => midway(w), preview: w => midway(w), error: w => midway(w), unavailable: w => midway(w), unsaved: w => midway(w), conflict: w => midway(w), "changed-choice": w => play(w, at(w, "checkpoint")),
};
const shelves = new Map<string, Shelf>();
/** The shelf of the demo in the address, or none. It lives until the page is loaded again, so work in a demo can be followed from page to page. */
export function demoShelf({ parts: [section, id = ""], query }: Place): Shelf | undefined {
  const demo = query.get("demo") ?? "", reader = CARRIED.includes(demo), make = section === "workflows" ? demoSessions[demo] : undefined, w = make !== undefined && !reader ? definition("vi", id) : undefined; if (!reader && !w) return;
  const name = reader ? "reader" : `${demo} ${id}`; let found = shelves.get(name);
  if (!found) { const s = w && make?.(w); found = shelf(reader ? readerEntries() : s ? [[progressKey(id), typeof s === "string" ? s : JSON.stringify(s)]] : []); shelves.set(name, found); }
  return found;
}
