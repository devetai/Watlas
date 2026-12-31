/**
 * Geometry of all drawings. Places come from the one layout. Flat drawings (figure, chain, cover, strand, strip, wide and large route) put a whole
 * rank in one place; the upright map gives every step and branch a row of its own.
 */
import type { Graph, LineState, RouteStates, StepState } from "./graph";
import { layout, type Pass, type Place } from "./layout";
import { packed, round } from "./numbers";

export { packed, round };

/** A line from the start to the end. All strands together show every connection; no graph needs one for each way. */
export type Strand = { edges: readonly number[]; lanes: readonly number[] };
/** A connection: it leaves the place `start` in the lane `from`, runs in the lane `via`, and arrives in the lane `to`. `trunk`: all ways share it. */
export type Connection = { edge: number; start: number; end: number; from: number; via: number; to: number; trunk: boolean };
/** Piece of a connection between the place `k - 1` and the place `k`. */
export type Piece = { edge: number; k: number; from: number; to: number; trunk: boolean };

export type Reading = {
  /** IDs of the steps at each place along the route: a rank, or a row of the upright map. */
  ranks: readonly (readonly string[])[];
  rank: ReadonlyMap<string, number>;
  lane: ReadonlyMap<string, number>;
  shared(id: string): boolean;
  /** Branches that lead straight to a step where others arrive. */
  passes: readonly (Pass & { rank: number; lane: number })[];
  readonly strands: readonly Strand[];
  /** By the order of the edges. */
  connections: readonly Connection[];
  /** Most lines side by side: how wide a drawing opens. */
  breadth: number;
};

const flat = new WeakMap<Graph, Reading>();
const upright = new WeakMap<Graph, Reading>();

/** One place for each rank. */
export const read = (graph: Graph) => remembered(flat, graph, place => place.rank);
/** One place for each row, in the order of the layout. */
export const readRows = (graph: Graph) => remembered(upright, graph, (_, row) => row);

function remembered(known: WeakMap<Graph, Reading>, graph: Graph, placeOf: (place: Place, row: number) => number): Reading {
  const old = known.get(graph);
  if (old) return old;
  const made = compute(graph, placeOf);
  known.set(graph, made);
  return made;
}

function compute(graph: Graph, placeOf: (place: Place, row: number) => number): Reading {
  const { rows, lines, breadth } = layout(graph);
  const ranks: string[][] = [];
  const rank = new Map<string, number>();
  const lane = new Map<string, number>();
  const passes: Reading["passes"][number][] = [];
  const passOf = new Map<number, number>();
  for (const [row, place] of rows.entries()) {
    const at = placeOf(place, row);
    ranks[at] ??= [];
    if (place.id === undefined) {
      passes.push({ ...place.pass, rank: at, lane: place.lane });
      passOf.set(place.pass.edge, place.lane);
      continue;
    }
    ranks[at]?.push(place.id);
    rank.set(place.id, at);
    lane.set(place.id, place.lane);
  }
  const common = new Set(rows.flatMap(place => (place.shared && place.id ? [place.id] : [])));
  const shared = (id: string) => common.has(id);

  // Lane of each connection at the ranks between its two steps.
  const between = new Map<number, number>();
  for (const line of lines) {
    if (!passOf.has(line.edge)) between.set(line.edge, rows[line.turn === line.from ? line.to : line.from]?.lane ?? 0);
  }
  const laneOf = (edge: number) => passOf.get(edge) ?? between.get(edge) ?? 0;

  const connections = graph.edges.map(
    ({ source, target, option }, edge): Connection => ({
      edge,
      start: rank.get(source) ?? 0,
      end: rank.get(target) ?? 0,
      from: lane.get(source) ?? 0,
      via: laneOf(edge),
      to: lane.get(target) ?? 0,
      trunk: shared(source) && shared(target) && !option,
    }),
  );
  const strandOf = (edges: number[]): Strand => {
    const lanes = new Array<number>(ranks.length).fill(0);
    for (const edge of edges) {
      const connection = connections[edge];
      if (!connection) continue;
      lanes[connection.start] = connection.from;
      lanes[connection.end] = connection.to;
      lanes.fill(connection.via, connection.start + 1, connection.end);
    }
    return { edges, lanes };
  };
  let strands: Strand[] | undefined;
  return {
    ranks,
    rank,
    lane,
    shared,
    passes,
    connections,
    breadth,
    // Only when asked: the upright map of a large graph draws without them.
    get strands() {
      strands ??= cover(graph, rank).map(strandOf);
      return strands;
    },
  };
}

/** Few ways that together use every connection, in the order of the edges. Each new one takes at least one connection that no other has. */
function cover({ edges }: Graph, rank: ReadonlyMap<string, number>): number[][] {
  const leaving = new Map<string, number[]>();
  const arriving = new Map<string, number[]>();
  const add = (map: Map<string, number[]>, id: string, edge: number) => {
    const list = map.get(id);
    if (list) list.push(edge);
    else map.set(id, [edge]);
  };
  const depth = (edge: number) => rank.get(edges[edge]?.source ?? "") ?? 0;
  const place = edges.map((_, i) => i).sort((a, b) => depth(a) - depth(b) || a - b);
  for (const edge of place) {
    const { source = "", target = "" } = edges[edge] ?? {};
    add(leaving, source, edge);
    add(arriving, target, edge);
  }
  const used = new Set<number>();
  const pick = (list: number[] | undefined) => list?.find(edge => !used.has(edge)) ?? list?.[0];
  const ways: number[][] = [];
  for (const edge of place) {
    if (used.has(edge)) continue;
    const way = [edge];
    for (let e = pick(arriving.get(edges[edge]?.source ?? "")); e !== undefined; e = pick(arriving.get(edges[e]?.source ?? ""))) way.unshift(e);
    for (let e = pick(leaving.get(edges[edge]?.target ?? "")); e !== undefined; e = pick(leaving.get(edges[e]?.target ?? ""))) way.push(e);
    for (const e of way) used.add(e);
    ways.push(way);
  }
  const at = new Map(place.map((edge, i) => [edge, i]));
  return ways.sort((a, b) => {
    const k = a.findIndex((edge, i) => edge !== b[i]);
    return (at.get(a[k] ?? 0) ?? 0) - (at.get(b[k] ?? 0) ?? 0);
  });
}

/** A line through points. It bends only where the lane changes. `upright` runs down instead of to the right. */
export function curve(along: readonly number[], across: readonly number[], upright = false): string {
  const point = (a: number, b: number) => (upright ? `${round(b)} ${round(a)}` : `${round(a)} ${round(b)}`);
  let d = `M${point(along[0] ?? 0, across[0] ?? 0)}`;
  for (let i = 1; i < along.length; i++) {
    const [a, b, last] = [along[i] ?? 0, across[i] ?? 0, across[i - 1] ?? 0];
    const middle = ((along[i - 1] ?? 0) + a) / 2;
    d += b === last ? `L${point(a, b)}` : `C${point(middle, last)} ${point(middle, b)} ${point(a, b)}`;
  }
  return d;
}

/**
 * Writes pieces between neighboring places as one short path. The same bends as `curve`. A piece that comes twice is drawn once.
 * `near`: a bend may begin as the mirror of one that is so much longer or shorter. For fine lines, where nobody sees it.
 * `k` is the place at the end of the piece, `from` and `to` are its two ends across. A piece that begins where the last one ended goes on from there.
 */
function pen(along: readonly number[], upright: boolean, near = 0) {
  const point = (a: number, b: number) => (upright ? [b, a] : [a, b]);
  const drawn = new Set<string>();
  let d = "";
  let at: readonly [number, number] | undefined;
  let straight = 0;
  // Length of the bend just drawn. The next one of that length begins as its mirror, which `s` leaves unsaid.
  let bend = 0;
  const finish = () => {
    if (straight) d += (upright ? "v" : "h") + packed(straight);
    straight = 0;
  };
  return {
    /** `apart`: begins anew, so that the dashes of a line begin at every place. `back`: drawn from its end to its beginning. */
    piece(k: number, from: number, to: number, apart = false, back = false) {
      const ends = [[round(along[k - 1] ?? 0), round(from)], [round(along[k] ?? 0), round(to)]] as const;
      const [[a, b], [x, y]] = back ? [ends[1], ends[0]] : ends;
      const key = `${k} ${ends[0][1]} ${ends[1][1]}`;
      if (drawn.has(key)) return;
      drawn.add(key);
      if (apart || at?.[0] !== a || at[1] !== b) {
        finish();
        d += `M${packed(...point(a, b))}`;
        bend = 0;
      }
      if (b === y) {
        straight = round(straight + x - a);
        bend = 0;
      } else {
        finish();
        const [long, wide] = [x - a, y - b];
        const end = [...point(long / 2, wide), ...point(long, wide)];
        d += bend && Math.abs(round(long) - bend) <= near ? `s${packed(...end)}` : `c${packed(...point(long / 2, 0), ...end)}`;
        bend = round(long);
      }
      at = [x, y];
    },
    /** Whether the path has arrived at the place `k`, in this lane. */
    isAt: (k: number, lane: number) => at?.[0] === round(along[k] ?? 0) && at[1] === round(lane),
    path() {
      finish();
      return d;
    },
  };
}

/**
 * Several lines through points as one short path, for drawings that stand in the HTML of many pages. `shown` leaves out pieces between the
 * places `k - 1` and `k`.
 */
export function track(along: readonly number[], lines: readonly (readonly number[])[], { upright = false, shown = () => true }: { upright?: boolean; shown?: (k: number) => boolean } = {}): string {
  const { piece, path } = pen(along, upright);
  for (const line of lines) for (let k = 1; k < along.length; k++) if (shown(k)) piece(k, line[k - 1] ?? 0, line[k] ?? 0);
  return path();
}

/** Lines with a state for a flat drawing: one path for each state and weight, the strongest last. */
export function statedPaths(graph: Graph, reading: Reading, states: RouteStates, along: readonly number[], half: number) {
  const groups = new Map<string, { state: LineState; trunk: boolean; pieces: Piece[] }>();
  for (const { state, ...piece } of statedPieces(graph, reading, states)) {
    const key = `${state} ${piece.trunk}`;
    const group = groups.get(key);
    if (group) group.pieces.push(piece);
    else groups.set(key, { state, trunk: piece.trunk, pieces: [piece] });
  }
  return [...groups.values()].map(({ state, trunk, pieces }) => {
    const { piece, path } = pen(along, false);
    const dashed = state === "alternative" || state === "unavailable";
    // From piece to piece along the line, as a hand would draw it.
    const next = new Map<string, Piece[]>();
    for (const one of [...pieces].sort((a, b) => a.k - b.k)) {
      const key = `${one.k} ${one.from}`;
      const list = next.get(key);
      if (list) list.push(one);
      else next.set(key, [one]);
    }
    for (const list of next.values()) {
      while (list.length) {
        for (let one = list.shift(); one; one = next.get(`${one.k + 1} ${one.to}`)?.shift()) piece(one.k, one.from * half, one.to * half, dashed);
      }
    }
    return { state, trunk, d: path() };
  });
}

/**
 * Fine lines between the open branches of a flat drawing, all in one path. `count`: about how many lie in the whole opening. `unit`: the lanes are
 * written in units of this size; without it they are whole numbers, because nobody sees the rest of a fine line.
 */
export function shadePath(graph: Graph, reading: Reading, states: RouteStates, along: readonly number[], half: number, count: number, unit?: number): string {
  const bandAt = openBands(graph, reading, states, half);
  const gaps = along.map((_, k) => {
    const band = k ? bandAt(k) : [];
    return band.length ? shadeLanes(band, count) : [];
  });
  const { piece, isAt, path } = pen(along, false, 2);
  const lane = (at = 0) => (unit ? round(at / unit) : Math.round(at));
  const most = Math.max(...gaps.map(lines => lines.length));
  for (let i = 0; i < most; i++) {
    const line = gaps.flatMap((lines, k) => (lines[i] ? [{ k, from: lane(lines[i][0]), to: lane(lines[i][1]) }] : []));
    const last = line.at(-1);
    // Lines that open and close at the same places are drawn to and fro.
    if (last && isAt(last.k, last.to)) for (const { k, from, to } of line.reverse()) piece(k, from, to, false, true);
    else for (const { k, from, to } of line) piece(k, from, to);
  }
  return path();
}

/** Lanes times the half width of the opening. */
export const spread = (lanes: readonly number[], half: number) => lanes.map(lane => lane * half);

/** Every strand as path data. */
export const strandPaths = ({ strands }: Reading, along: readonly number[], half: number, upright = false) =>
  strands.map(({ lanes }) => curve(along, spread(lanes, half), upright));

/** The pieces that all ways share. Drawn a little heavier over the strands, so that the part before a choice reads as one line. */
export const trunkPath = ({ ranks, shared }: Reading, along: readonly number[], upright = false) =>
  ranks
    .slice(1)
    .map((ids, k) => (ids.some(shared) && ranks[k]?.some(shared) ? curve([along[k] ?? 0, along[k + 1] ?? 0], [0, 0], upright) : ""))
    .join("");

/** Whether all ways share the piece before the place `k`. */
export const isTrunk = ({ ranks, shared }: Reading, k: number) => !!ranks[k]?.some(shared) && !!ranks[k - 1]?.some(shared);

/** Fine lines between neighbors. Shading only: they carry no data. */
export const shade = (along: readonly number[], across: readonly (readonly number[])[], count: number, upright = false): string[] =>
  shadeLanes(across, count).map(line => curve(along, line, upright));

export function shadeLanes(across: readonly (readonly number[])[], count: number): number[][] {
  const each = Math.max(1, Math.round(count / (across.length - 1)));
  return across.slice(1).flatMap((low, k) =>
    Array.from({ length: each }, (_, j) => {
      const part = (j + 1) / (each + 1);
      return low.map((y, i) => (across[k]?.[i] ?? 0) * (1 - part) + y * part);
    }),
  );
}

/** The weakest first. */
const STRENGTH = ["unavailable", "alternative", "ahead", "next", "done"] as const;

/**
 * Pieces with their state, the strongest last, so that it lies on top. Where lines share a piece only the strongest is drawn. Lines to the same step
 * share their lane up to that step, so a weaker one ends where a stronger one is there already: the time does not grow with lines x places.
 */
export function statedPieces(graph: Graph, { connections }: Reading, states: RouteStates = {}) {
  const strengthOf = graph.edges.map(edge => STRENGTH.indexOf(states.lines?.[edge.id] ?? "ahead"));
  const strongest = [...connections].sort((a, b) => (strengthOf[b.edge] ?? 0) - (strengthOf[a.edge] ?? 0) || a.edge - b.edge);
  const drawn = new Set<string>();
  const filled = new Map<string, number>();
  const pieces: Piece[] = [];
  const add = ({ edge, trunk }: Connection, k: number, from: number, to: number) => {
    const key = `${k} ${from} ${to}`;
    if (drawn.has(key)) return;
    drawn.add(key);
    pieces.push({ edge, k, from, to, trunk });
  };
  for (const connection of strongest) {
    const { start, end, from, via, to } = connection;
    if (end === start + 1) {
      add(connection, end, from, to);
      continue;
    }
    add(connection, start + 1, from, via);
    const column = `${end} ${to} ${via}`;
    const until = filled.get(column) ?? end;
    for (let k = start + 2; k < until; k++) add(connection, k, via, via);
    filled.set(column, Math.min(until, start + 2));
    add(connection, end, via, to);
  }
  return pieces
    .map(piece => ({ ...piece, strength: strengthOf[piece.edge] ?? 0 }))
    .sort((a, b) => a.strength - b.strength || a.edge - b.edge || a.k - b.k)
    .map(({ strength, ...piece }) => ({ ...piece, state: STRENGTH[strength] ?? ("ahead" as const) }));
}

/** With more branches than this side by side the lines alone fill the drawing. */
const SHADED = 8;

/** Finds the lanes of the open strands before and after a place, where they stand far enough apart to be shaded. */
export function openBands(graph: Graph, reading: Reading, states: RouteStates, half: number): (k: number) => number[][] {
  if (reading.breadth < 2 || reading.breadth > SHADED) return () => [];
  const dead = (edge: number) => ["alternative", "unavailable"].includes(states.lines?.[graph.edges[edge]?.id ?? ""] ?? "");
  const open = reading.strands.filter(({ edges }) => !edges.some(dead));
  return k => {
    const band = open.map(({ lanes }) => [(lanes[k - 1] ?? 0) * half, (lanes[k] ?? 0) * half]);
    const apart = band.some((now, i) => {
      const last = band[i - 1];
      return last && Math.abs((now[1] ?? 0) - (last[1] ?? 0)) + Math.abs((now[0] ?? 0) - (last[0] ?? 0)) > 12;
    });
    return apart ? band : [];
  };
}

export const stateOf = (states: RouteStates | undefined, id: string): StepState => states?.steps?.[id] ?? "open";

/** The connection that brings the name of a branch to this step. A branch that shares its step with other lines is named at its pass. */
export function branchInto(graph: Graph, { shared, passes }: Reading, id: string) {
  if (shared(id) || passes.some(pass => pass.target === id)) return undefined;
  return graph.edges.find(edge => edge.target === id && edge.option !== undefined);
}

/** One rule for counting: steps on a way without start and end; two numbers when the ways differ. */
export function stepRange(graph: Graph): [least: number, most: number] {
  const { rank } = read(graph);
  const least = new Map([[graph.entryNode, 0]]);
  for (const { source, target } of byRank(graph, rank)) {
    least.set(target, Math.min(least.get(target) ?? Number.POSITIVE_INFINITY, (least.get(source) ?? 0) + 1));
  }
  const longest = new Map([[graph.entryNode, 0]]);
  for (const { source, target } of byRank(graph, rank)) longest.set(target, Math.max(longest.get(target) ?? 0, (longest.get(source) ?? 0) + 1));
  const ends = graph.nodes.filter(node => !graph.edges.some(edge => edge.source === node.id)).map(node => node.id);
  return [Math.min(...ends.map(id => least.get(id) ?? 0)) - 1, Math.max(...ends.map(id => longest.get(id) ?? 0)) - 1];
}

/** Number of ways from the start to an end. */
export function wayCount(graph: Graph): number {
  const { rank } = read(graph);
  const ways = new Map([[graph.entryNode, 1]]);
  for (const { source, target } of byRank(graph, rank)) ways.set(target, (ways.get(target) ?? 0) + (ways.get(source) ?? 0));
  return graph.nodes.filter(node => !graph.edges.some(edge => edge.source === node.id)).reduce((sum, node) => sum + (ways.get(node.id) ?? 0), 0);
}

const byRank = (graph: Graph, rank: ReadonlyMap<string, number>) => [...graph.edges].sort((a, b) => (rank.get(a.source) ?? 0) - (rank.get(b.source) ?? 0));
