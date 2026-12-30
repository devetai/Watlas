/**
 * Artwork for covers: the part around the choice of the workflows that divide most, large and cut at the edges.
 * Places, branches and signs are those of the workflows.
 */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Route, StepKind } from "./graph";
import { isTrunk, packed, type Reading, read, shadeLanes, spread, track } from "./route";
import "./marks.css";
import "./cover.css";

export type CoverProps = Omit<DrawingProps, "children" | "width" | "height"> & {
  routes: readonly Route[];
  /** How many workflows are drawn. */
  rows?: number;
  /** Shape of the drawing in its own units; on the page it fills its place. */
  width?: number;
  height?: number;
  /** Signs of the steps, for large covers. */
  marks?: boolean;
  /** `field`: the ground has the full color of the field, so the lines are light. */
  on?: "surface" | "field";
};

type Row = { route: Route; reading: Reading; place: number; split: number; join: number; room: number };

/** Share of the height, by the number of branches. */
const ROOM = [0.5, 1, 1.45, 1.9];

function choose(routes: readonly Route[], count: number): Row[] {
  const all = routes.map((route, place): Row => {
    const reading = read(route.graph);
    const parted = reading.ranks.map(ids => !ids.some(reading.shared));
    const split = parted.indexOf(true);
    const join = parted.findIndex((apart, k) => k > split && !apart);
    return { route, reading, place, split, join, room: ROOM[Math.min(reading.breadth, ROOM.length) - 1] ?? 1 };
  });
  const ranked = [...all].sort((a, b) => b.reading.breadth - a.reading.breadth || a.place - b.place);
  // One of each shape before a shape comes twice, so that covers differ as their workflows do.
  const seen = new Set<string>();
  const fresh = ranked.filter(({ reading, split, join }) => {
    const shape = `${reading.breadth} ${split} ${join}`;
    return !seen.has(shape) && seen.add(shape);
  });
  const again = ranked.filter(row => !fresh.includes(row));
  return [...fresh, ...again].slice(0, count).sort((a, b) => a.place - b.place);
}

/** The signs of marks.tsx, a little larger, as path data from their middle: all steps of a route are one path. */
const SIGNS: Record<StepKind, string> = {
  start: "m-7 0a7 7 0 1 0 14 0 7 7 0 1 0-14 0",
  action: "m-3-6.5h6q3.5 0 3.5 3.5v6q0 3.5-3.5 3.5h-6q-3.5 0-3.5-3.5v-6q0-3.5 3.5-3.5z",
  decision: "m0-10 10 10-10 10-10-10z",
  checkpoint: "m0-9 10 16.5h-20z",
  end: "m-8.5 0a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0",
};
const CORE = "m-3.5 0a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0";

export function Cover({ routes, rows = 3, width = 740, height = 300, marks = false, on = "surface", label, className, ...rest }: CoverProps) {
  const chosen = choose(routes, rows);
  const parted = chosen.filter(row => row.split >= 0);
  // Without any choice the whole route is shown.
  const longest = Math.max(1, ...chosen.map(row => row.reading.ranks.length - 1));
  const from = (parted.length ? Math.min(...parted.map(row => row.split - 1)) : 0) - 0.75;
  const to = (parted.length ? Math.max(...parted.map(row => row.join)) : longest) + 0.75;
  const step = width / (to - from);
  const unit = height / chosen.reduce((sum, row) => sum + row.room, 0);
  let top = 0;
  return (
    <Drawing label={label} className={classNames("cover-art", className)} data-on={on === "field" ? on : undefined} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" {...rest}>
      {chosen.map(({ route: { id, field, graph }, reading, room }) => {
        // Whole numbers: nobody sees the rest, and a cover is the longest text of its page.
        const xs = reading.ranks.map((_, k) => Math.round((k - from) * step));
        const half = Math.round((unit * room) / 2) - (marks ? 13 : 5);
        const middle = Math.round(top + (unit * room) / 2);
        top += unit * room;
        const across = reading.strands.map(({ lanes }) => spread(lanes, half));
        // Nothing for the parts that the edges cut off.
        const seen = (k: number) => (xs[k] ?? 0) > 0 && (xs[k - 1] ?? 0) < width;
        const placed = marks ? graph.nodes.map(({ id, type }) => ({ type, x: xs[reading.rank.get(id) ?? 0] ?? 0, y: (reading.lane.get(id) ?? 0) * half })).filter(({ x }) => x > 0 && x < width) : [];
        const signs = placed.map(({ type, x, y }) => `M${packed(x, y)}${SIGNS[type]}`).join("");
        const core = placed.filter(({ type }) => type === "end").map(({ x, y }) => `M${packed(x, y)}${CORE}`).join("");
        return (
          <g key={id} data-field={field} transform={`translate(0 ${middle})`}>
            {across.length > 1 && <path className="shade" d={track(xs, shadeLanes(across, Math.round(half / 6)).map(line => line.map(Math.round)), { shown: k => seen(k) && !isTrunk(reading, k) })} />}
            <path d={track(xs, across, { shown: seen })} />
            <path className="trunk" d={track(xs, [xs.map(() => 0)], { shown: k => seen(k) && isTrunk(reading, k) })} />
            {signs && <g className="node"><path d={signs} />{core && <path className="core" d={core} />}</g>}
          </g>
        );
      })}
    </Drawing>
  );
}
