/**
 * Artwork for covers: the part around the choice of the workflows that divide most, large and cut at the edges.
 * Places, branches and signs are those of the workflows.
 */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Route } from "./graph";
import { Mark } from "./marks";
import { curve, type Reading, read, round, shade, spread, trunkPath } from "./route";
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
        const xs = reading.ranks.map((_, k) => (k - from) * step);
        const half = (unit * room) / 2 - (marks ? 13 : 5);
        const middle = top + (unit * room) / 2;
        top += unit * room;
        const across = reading.strands.map(({ lanes }) => spread(lanes, half));
        return (
          <g key={id} data-field={field} transform={`translate(0 ${round(middle)})`}>
            <g className="shade">{across.length > 1 && <path d={shade(xs, across, Math.round(half / 6)).join("")} />}</g>
            {across.map((ys, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: strands have no ID and never change their order
              <path key={i} d={curve(xs, ys)} />
            ))}
            <path className="trunk" d={trunkPath(reading, xs)} />
            {marks &&
              graph.nodes.map(node => {
                const x = xs[reading.rank.get(node.id) ?? 0] ?? 0;
                return x > 0 && x < width && <Mark key={node.id} kind={node.type} at={[x, (reading.lane.get(node.id) ?? 0) * half]} scale={1.15} />;
              })}
          </g>
        );
      })}
    </Drawing>
  );
}
