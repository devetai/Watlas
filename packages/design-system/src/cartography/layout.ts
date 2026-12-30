/**
 * Where everything stands. One layout for every form of the route: the upright map takes the rows, flat drawings take the ranks.
 * Three rules keep the drawing correct for every graph, without looking at the ways through it:
 *   1. No two steps share a row, and steps of one rank never share a column.
 *   2. A line runs in a column that nothing else holds in those rows, so it never meets a foreign step.
 *   3. A line changes its column only between two rows, where no step stands.
 * The time grows with rows x lines, never with the number of ways.
 */
import type { Graph } from "./graph";

/** An option that leads to a step where other lines arrive too. It gets a place of its own, or its name would have none. */
export type Pass = { edge: number; option: string; source: string; target: string };

export type Place = {
  column: number;
  /** The column as a part of the half width: -1 to 1. */
  lane: number;
  /** Length of the longest way to this place. Steps after a join stand below every branch. */
  rank: number;
  /** On every way through the graph. */
  shared: boolean;
} & ({ id: string; pass?: undefined } | { id?: undefined; pass: Pass });

/** Part of an edge: leaves row `from`, changes the column in the space under row `turn`, arrives in row `to`. `edge` is its place in graph.edges. */
export type Line = { edge: number; from: number; to: number; turn: number };

export type Layout = {
  rows: readonly Place[];
  lines: readonly Line[];
  /** Row of every step. */
  row: ReadonlyMap<string, number>;
  /** Half width in columns; 0 when nothing divides. */
  extent: number;
  /** Most lines side by side. */
  breadth: number;
};

/** Least distance between two columns that are used at the same time. */
export const NEAR = 2;
/** From here on, the lines that arrive at a step share one column. */
const CROWD = 4;
/** Columns may be fractions: a step where some branches join stands at their mean. */
const SAME = 1e-6;

const known = new WeakMap<Graph, Layout>();

export function layout(graph: Graph): Layout {
  const old = known.get(graph);
  if (old) return old;
  const made = compute(graph);
  known.set(graph, made);
  return made;
}

function compute({ nodes, edges }: Graph): Layout {
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const ends = edges.map(edge => ({ from: index.get(edge.source) ?? -1, to: index.get(edge.target) ?? -1, option: edge.option }));
  const arriving = new Array<number>(nodes.length).fill(0);
  for (const { to } of ends) arriving[to] = (arriving[to] ?? 0) + 1;

  // The graph that is drawn: steps first, then the passes.
  const passes: Pass[] = [];
  const next: { to: number; edge: number }[][] = nodes.map(() => []);
  ends.forEach(({ from, to, option }, edge) => {
    if (option === undefined || (arriving[to] ?? 0) < 2) {
      next[from]?.push({ to, edge });
      return;
    }
    passes.push({ edge, option, source: nodes[from]?.id ?? "", target: nodes[to]?.id ?? "" });
    next[from]?.push({ to: next.push([{ to, edge }]) - 1, edge });
  });
  const size = next.length;

  // Rank in topological order, and how many ways lead to a place: they weigh the mean where branches join.
  const open = new Array<number>(size).fill(0);
  const rank = new Array<number>(size).fill(0);
  const weight = new Array<number>(size).fill(0);
  for (const list of next) for (const { to } of list) open[to] = (open[to] ?? 0) + 1;
  const queue = open.flatMap((n, i) => (n === 0 ? [i] : []));
  for (const i of queue) weight[i] = 1;
  for (const i of queue) {
    for (const { to } of next[i] ?? []) {
      rank[to] = Math.max(rank[to] ?? 0, (rank[i] ?? 0) + 1);
      weight[to] = (weight[to] ?? 0) + (weight[i] ?? 0);
      open[to] = (open[to] ?? 0) - 1;
      if (open[to] === 0) queue.push(to);
    }
  }
  const levels: number[][] = [];
  for (const i of queue) {
    const level = rank[i] ?? 0;
    levels[level] ??= [];
    levels[level]?.push(i);
  }

  // Row: by rank, then by the first step that leads here, then by option.
  const row = new Array<number>(size).fill(-1);
  const first = new Array<[number, number]>(size);
  const order: number[] = [];
  const lastOf: number[] = [];
  for (const level of levels) {
    level.sort((a, b) => (first[a]?.[0] ?? 0) - (first[b]?.[0] ?? 0) || (first[a]?.[1] ?? 0) - (first[b]?.[1] ?? 0) || a - b);
    for (const i of level) {
      row[i] = order.push(i) - 1;
      next[i]?.forEach(({ to }, k) => {
        first[to] ??= [row[i] ?? 0, k];
      });
    }
    lastOf.push(order.length - 1);
  }

  // A step that no line passes by lies on every way.
  const over = new Array<number>(order.length + 1).fill(0);
  next.forEach((list, i) => {
    for (const { to } of list) {
      const [below, end] = [(row[i] ?? 0) + 1, row[to] ?? 0];
      over[below] = (over[below] ?? 0) + 1;
      over[end] = (over[end] ?? 0) - 1;
    }
  });
  let passing = 0;
  const shared = order.map((_, r) => {
    passing += over[r] ?? 0;
    return passing === 0;
  });

  const column = new Array<number | undefined>(size).fill(undefined);
  const before: number[][] = next.map(() => []);
  next.forEach((list, i) => {
    for (const { to } of list) before[to]?.push(i);
  });
  const crowded = (i: number) => i < nodes.length && (arriving[i] ?? 0) > CROWD;
  let held: { column: number; from: number; to: number }[] = [];
  let breadth = 1;
  /** The free column nearest to the wanted one, for all rows in which the line needs it. */
  const place = (i: number, wanted: number, from: number, until: number) => {
    // To the end of the rank, because a flat drawing puts a whole rank in one place.
    const to = Math.max(until, lastOf[rank[i] ?? 0] ?? until);
    const taken = held.filter(h => h.from <= to && from <= h.to).map(h => h.column);
    const free = (c: number) => taken.every(t => Math.abs(t - c) >= NEAR - SAME);
    let best = wanted;
    if (!free(best)) {
      const candidates = taken.flatMap(t => [t - NEAR, t + NEAR]).filter(free);
      best = candidates.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) - SAME ? b : a), candidates[0] ?? 0);
    }
    column[i] = best;
    held.push({ column: best, from, to });
  };
  /** Last row in which a line of this item still runs in the column of the item. */
  const leaves = (i: number) => {
    const to = next[i]?.[0]?.to;
    return next[i]?.length !== 1 || to === undefined || crowded(to) ? (row[i] ?? 0) : (row[to] ?? 0) - 1;
  };
  order.forEach((i, r) => {
    held = held.filter(h => h.to >= r);
    if (column[i] === undefined) {
      const from = before[i] ?? [];
      const ways = from.reduce((sum, k) => sum + (weight[k] ?? 0), 0);
      const mean = from.reduce((sum, k) => sum + ((column[k] ?? 0) * (weight[k] ?? 0)) / ways, 0);
      place(i, shared[r] || !from.length ? 0 : mean, r, leaves(i));
    }
    const children = next[i] ?? [];
    const at = column[i] ?? 0;
    // A crowd gathers in the column of the step it goes to. That column is held from the first line on.
    const through = (k: number) => (k >= nodes.length ? (next[k]?.[0]?.to ?? -1) : k);
    for (const { to } of children) {
      const end = through(to);
      if (!crowded(end)) continue;
      if (column[end] === undefined) place(end, shared[row[end] ?? 0] ? 0 : at, r + 1, Math.max(row[end] ?? 0, leaves(end)));
      if (to !== end) column[to] = column[end];
    }
    if (children.length > 1) {
      const left = children.filter(({ to }) => column[to] === undefined);
      const apart = left.length === 2 ? 4 : left.length === 3 ? 3 : NEAR;
      left.forEach(({ to }, k) => {
        place(to, at + (k - (left.length - 1) / 2) * apart, r + 1, leaves(to));
      });
    }
    breadth = Math.max(breadth, held.filter(h => h.from <= r && h.to >= r).length);
  });

  const lines: Line[] = next.flatMap((list, i) =>
    list.map(({ to, edge }) => {
      const [from, end] = [row[i] ?? 0, row[to] ?? 0];
      return { edge, from, to: end, turn: list.length > 1 || crowded(to) ? from : end - 1 };
    }),
  );
  const extent = Math.max(...column.map(c => Math.abs(c ?? 0)));
  return {
    rows: order.map((i, r): Place => {
      const at = column[i] ?? 0;
      const base = { column: at, lane: extent ? at / extent : 0, rank: rank[i] ?? 0, shared: shared[r] ?? false };
      const node = nodes[i];
      return node ? { ...base, id: node.id } : { ...base, pass: passes[i - nodes.length] as Pass };
    }),
    lines,
    row: new Map(nodes.map((node, i) => [node.id, row[i] ?? 0])),
    extent,
    breadth,
  };
}
