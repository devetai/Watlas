/** The route lying down, without names: the state at a glance. Hidden from screen readers unless it has a name, because words beside it say the same. */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Field, Graph, RouteStates } from "./graph";
import { Marks } from "./placed-marks";
import { read, round, shadePath, statedPaths, stateOf } from "./route";
import { RouteLine } from "./route-line";
import "./strip.css";

export type StripProps = Omit<DrawingProps, "children" | "width" | "height"> & {
  graph: Graph;
  field: Field;
  states?: RouteStates;
  /** Length in the units of the drawing; on the page it takes the whole width. */
  width?: number;
  /** Size of the signs. */
  scale?: number;
};

/** Distance of two branches for signs of full size: the ring of the step where the reader is, a gap, and the sign beside it. */
const APART = 25;
/** Room for that ring above and below the outer branches. */
const RING = 14;
/** The same before the first and behind the last step. */
const EDGE = 16;

export function Strip({ graph, field, states = {}, width = 350, scale = 0.8, label, className, ...rest }: StripProps) {
  const reading = read(graph);
  const { ranks, rank, lane, breadth } = reading;
  // The signs have their natural size and the drawing has room for them: so all signs of one state can be one path.
  const half = (APART * (breadth - 1)) / 2;
  const high = round(Math.max(half + RING, 14 / scale));
  // Even steps make short numbers. The drawing becomes a little longer or shorter with them, and fills its place all the same.
  const step = 2 * Math.round((width - 26) / scale / (ranks.length - 1) / 2);
  const xs = ranks.map((_, i) => EDGE + i * step);
  const shading = shadePath(graph, reading, states, xs, half, 3);
  return (
    <Drawing label={label} className={classNames("strip", className)} data-field={field} viewBox={`0 ${-high} ${2 * EDGE + (ranks.length - 1) * step} ${round(high * 2)}`} {...rest}>
      {shading && <path className="wm-shade" d={shading} />}
      {statedPaths(graph, reading, states, xs, half).map(line => (
        <RouteLine key={`${line.state} ${line.trunk}`} {...line} />
      ))}
      <Marks marks={graph.nodes.map(({ id, type }) => ({ kind: type, state: stateOf(states, id), x: xs[rank.get(id) ?? 0] ?? 0, y: (lane.get(id) ?? 0) * half }))} />
      {/* The ring keeps the weight that it has beside small signs. */}
      {states.begin && <circle className="wm-begin" cx={round(EDGE * scale)} r={round(11 * scale)} transform={scale === 1 ? undefined : `scale(${1 / scale})`} />}
    </Drawing>
  );
}
