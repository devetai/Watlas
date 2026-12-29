/** Geometry of the route. One line for each way through a workflow: together where the ways are shared, apart where they are not. */
import type { Workflow, WorkflowNode } from "@watlas/contracts";
export type Way = string[];
export type Reading = { ways: Way[]; row: Record<string, number>; rows: string[][]; lane: Record<string, number>; shared: (id: string) => boolean; offsets: (places: string[][], amp: number, gap: number) => number[][] };
const cache = new WeakMap<Workflow, Reading>();
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export const r1 = (n: number) => Math.round(n * 10) / 10;

export function read(w: Workflow): Reading {
  const known = cache.get(w); if (known) return known;
  const ways: Way[] = [], row: Record<string, number> = {};
  (function walk(id: string, seen: Way) {
    const way = [...seen, id], next = w.edges.filter(e => e.source === id);
    row[id] = Math.max(row[id] ?? 0, way.length - 1);
    if (next.length) for (const e of next) walk(e.target, way); else ways.push(way);
  })(w.entryNode, []);
  // The longest way decides the row of a step, so steps after a join stand below every branch.
  const n = ways.length, t = ways.map((_, i) => n > 1 ? -1 + 2 * i / (n - 1) : 0);
  const on = (id: string) => ways.flatMap((way, i) => way.includes(id) ? [i] : []), shared = (id: string) => on(id).length === n;
  const lane = Object.fromEntries(w.nodes.map(x => [x.id, shared(x.id) ? 0 : mean(on(x.id).map(i => t[i]!))]));
  const rows = Array.from({ length: Math.max(...Object.values(row)) + 1 }, (_, r) => w.nodes.filter(x => row[x.id] === r).map(x => x.id)).filter(ids => ids.length);
  rows.forEach((ids, i) => { for (const id of ids) row[id] = i; });
  /** Sideways offset of every way at every place. amp: half width of the opening; gap: distance of the lines where they run together. */
  const offsets = (places: string[][], amp: number, gap: number) => ways.map((way, i) => places.map((ids, k) => {
    const part = (id?: string): id is string => !!id && !shared(id), at = (list: string[][]) => list.flat().find(id => way.includes(id));
    const own = at([ids]), before = at(places.slice(0, k).reverse()), after = at(places.slice(k + 1));
    const held = own ?? (part(before) && part(after) && on(before).length > 1 ? before : undefined);
    if (part(held)) return lane[held]! * amp + (i - mean(on(held))) * gap;
    return ids.some(shared) ? (i - (n - 1) / 2) * gap : t[i]! * amp;
  }));
  const reading = { ways, row, rows, lane, shared, offsets }; cache.set(w, reading); return reading;
}
/** A line through points. It bends only where the offset changes. `flip` draws it upright. */
export function curve(xs: number[], ys: number[], flip = false) {
  const p = (a: number, b: number) => flip ? `${r1(b)} ${r1(a)}` : `${r1(a)} ${r1(b)}`;
  let d = `M${p(xs[0]!, ys[0]!)}`;
  for (let i = 1; i < xs.length; i++) { const x = xs[i]!, y = ys[i]!, y0 = ys[i - 1]!, mid = (xs[i - 1]! + x) / 2; d += y === y0 ? `L${p(x, y)}` : `C${p(mid, y0)} ${p(mid, y)} ${p(x, y)}`; }
  return d;
}
/** Fine lines between neighboring ways. Shading only: they carry no data. */
export const shade = (xs: number[], ys: number[][], lines: number, flip = false) => ys.slice(1).flatMap((b, k) => { const per = Math.max(1, Math.round(lines / (ys.length - 1))); return Array.from({ length: per }, (_, j) => { const f = (j + 1) / (per + 1); return curve(xs, b.map((y, i) => ys[k]![i]! * (1 - f) + y * f), flip); }); });
/** One rule for counting: steps on a way without start and end; a range when the ways differ. */
export const stepRange = (w: Workflow, ways = read(w).ways): [number, number] => { const n = ways.map(way => way.length - 2); return [Math.min(...n), Math.max(...n)]; };
export const nodeById = (w: Workflow, id: string): WorkflowNode => w.nodes.find(n => n.id === id)!;
/** Reading order of the upright map: by row, branches one under another. */
export const inOrder = (w: Workflow) => { const g = read(w); return [...w.nodes].sort((a, b) => g.row[a.id]! - g.row[b.id]! || g.lane[a.id]! - g.lane[b.id]!); };
/** The option that leads into a step, if the step begins a branch. */
export const optionInto = (w: Workflow, id: string) => { const e = w.edges.find(e => e.target === id && e.option); const from = e && nodeById(w, e.source); return !read(w).shared(id) && from?.type === "decision" ? from.options.find(o => o.id === e!.option)?.label : undefined; };
