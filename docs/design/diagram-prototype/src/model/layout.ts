/**
 * Where everything stands. One row for each step, names beside the drawing, lines in columns.
 * Three rules make the drawing correct for every graph, without looking at the ways through it:
 *   1. No two steps share a row, so steps and names never overlap.
 *   2. A line runs down in a column that nothing else holds in those rows, so it never meets a foreign step.
 *   3. A line changes its column only between two rows, where no step stands.
 * The time grows with rows × lines, never with the number of ways.
 */
import type { Workflow, WorkflowNode } from "@watlas/contracts";

/** An option that leads to a step where other lines arrive too. It gets its own row, or its name would have no place. */
export type Pass = { edge: number; option: string; target: string };
export type Item = { node: WorkflowNode; pass?: undefined; column: number } | { node?: undefined; pass: Pass; column: number };
/** Part of an edge: leaves row `from`, changes the column in the space under row `turn`, arrives in row `to`. `edge` is its place in workflow.edges. */
export type Line = { edge: number; from: number; to: number; turn: number };
export type Layout = { rows: Item[]; lines: Line[]; row: Map<string, number>; min: number; max: number; unit: number };

/** Half of the least distance between two columns that are used at the same time. */
const NEAR = 2;
/** From here on, the lines that arrive at a step share one column. */
const CROWD = 4;

export function layout(workflow: Workflow): Layout {
  const { nodes, edges } = workflow;
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const arriving = new Array<number>(nodes.length).fill(0);
  const known = edges.map(edge => ({ from: index.get(edge.source) ?? -1, to: index.get(edge.target) ?? -1, option: edge.option }));
  for (const { to } of known) arriving[to] = (arriving[to] ?? 0) + 1;

  // The graph that is drawn: steps first, then the passes.
  const passes: Pass[] = [];
  const next: { to: number; edge: number }[][] = nodes.map(() => []);
  known.forEach(({ from, to, option }, edge) => {
    if (option === undefined || (arriving[to] ?? 0) < 2) { next[from]?.push({ to, edge }); return; }
    const source = nodes[from];
    const label = source?.options?.find(({ id }) => id === option)?.label ?? option;
    passes.push({ edge, option: label, target: nodes[to]?.id ?? "" });
    next[from]?.push({ to: next.push([{ to, edge }]) - 1, edge });
  });
  // Options stand in the order in which the author wrote them.
  nodes.forEach((node, i) => {
    const order = new Map(node.options?.map(({ id }, k) => [id, k]));
    if (order.size) next[i]?.sort((a, b) => (order.get(edges[a.edge]?.option ?? "") ?? 0) - (order.get(edges[b.edge]?.option ?? "") ?? 0));
  });
  const size = next.length;

  // Rank: length of the longest way to an item, in topological order.
  const open = new Array<number>(size).fill(0), rank = new Array<number>(size).fill(0);
  for (const list of next) for (const { to } of list) open[to] = (open[to] ?? 0) + 1;
  const queue = open.flatMap((n, i) => n === 0 ? [i] : []);
  for (const i of queue) for (const { to } of next[i] ?? []) {
    rank[to] = Math.max(rank[to] ?? 0, (rank[i] ?? 0) + 1);
    open[to] = (open[to] ?? 0) - 1;
    if (open[to] === 0) queue.push(to);
  }
  const levels: number[][] = [];
  for (const i of queue) { const level = rank[i] ?? 0; levels[level] ??= []; levels[level]?.push(i); }

  // Row: by rank, then by the first step that leads here, then by option.
  const row = new Array<number>(size).fill(-1), first = new Array<[number, number]>(size), order: number[] = [];
  for (const level of levels) {
    level.sort((a, b) => (first[a]?.[0] ?? 0) - (first[b]?.[0] ?? 0) || (first[a]?.[1] ?? 0) - (first[b]?.[1] ?? 0) || a - b);
    for (const i of level) {
      row[i] = order.push(i) - 1;
      next[i]?.forEach(({ to }, k) => { first[to] ??= [row[i] ?? 0, k]; });
    }
  }

  // A step that no line passes by lies on every way.
  const over = new Array<number>(order.length + 1).fill(0);
  next.forEach((list, i) => { for (const { to } of list) { over[(row[i] ?? 0) + 1] = (over[(row[i] ?? 0) + 1] ?? 0) + 1; over[row[to] ?? 0] = (over[row[to] ?? 0] ?? 0) - 1; } });
  let passing = 0;
  const shared = order.map((_, r) => { passing += over[r] ?? 0; return passing === 0; });

  const column = new Array<number | undefined>(size).fill(undefined);
  const before: number[][] = next.map(() => []);
  next.forEach((list, i) => { for (const { to } of list) before[to]?.push(i); });
  const wide = (i: number) => i < nodes.length && (arriving[i] ?? 0) > CROWD;
  let held: { column: number; from: number; to: number }[] = [];
  /** The free column nearest to the wanted one, for all rows in which the line needs it. */
  const place = (i: number, wanted: number, from: number, to: number) => {
    const taken = held.filter(h => h.from <= to && from <= h.to).map(h => h.column);
    const free = (c: number) => taken.every(t => Math.abs(t - c) >= NEAR);
    let best = Math.round(wanted);
    if (!free(best)) {
      const candidates = taken.flatMap(t => [t - NEAR, t + NEAR]).filter(free);
      best = candidates.reduce((a, b) => Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a, candidates[0] ?? 0);
    }
    column[i] = best;
    held.push({ column: best, from, to });
  };
  /** Last row in which a line of this item still runs in the column of the item. */
  const leaves = (i: number) => {
    const to = next[i]?.[0]?.to;
    return next[i]?.length !== 1 || to === undefined || wide(to) ? row[i] ?? 0 : (row[to] ?? 0) - 1;
  };
  order.forEach((i, r) => {
    held = held.filter(h => h.to >= r);
    if (column[i] === undefined) {
      const from = before[i] ?? [];
      place(i, shared[r] || !from.length ? 0 : from.reduce((sum, k) => sum + (column[k] ?? 0), 0) / from.length, r, leaves(i));
    }
    const children = next[i] ?? [], at = column[i] ?? 0;
    // A crowd gathers in the column of the step it goes to. That column is held from the first line on.
    const through = (k: number) => k >= nodes.length ? next[k]?.[0]?.to ?? -1 : k;
    for (const { to } of children) {
      const end = through(to);
      if (wide(end) && column[end] === undefined) place(end, shared[row[end] ?? 0] ? 0 : at, r + 1, Math.max(row[end] ?? 0, leaves(end)));
      if (wide(end) && to !== end) column[to] = column[end];
    }
    if (children.length > 1) {
      const left = children.filter(({ to }) => column[to] === undefined);
      const apart = left.length === 2 ? 4 : left.length === 3 ? 3 : NEAR;
      left.forEach(({ to }, k) => { place(to, at + (k - (left.length - 1) / 2) * apart, r + 1, leaves(to)); });
    }
  });

  const lines: Line[] = next.flatMap((list, i) => list.map(({ to, edge }) => {
    const from = row[i] ?? 0, end = row[to] ?? 0;
    return { edge, from, to: end, turn: list.length > 1 || wide(to) ? from : end - 1 };
  }));
  const used = column.filter(c => c !== undefined);
  const [min, max] = [Math.min(...used), Math.max(...used)];
  return {
    rows: order.map((i): Item => {
      const node = nodes[i], at = column[i] ?? 0;
      return node ? { node, column: at } : { pass: passes[i - nodes.length] as Pass, column: at };
    }),
    lines, row: new Map(nodes.map((node, i) => [node.id, row[i] ?? 0])), min, max,
    unit: max - min > 24 ? 8 : 12,
  };
}
