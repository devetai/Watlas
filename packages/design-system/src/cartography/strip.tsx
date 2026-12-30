/** The route lying down, without names: the state at a glance. Hidden from screen readers unless it has a name, because words beside it say the same. */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Field, Graph, RouteStates } from "./graph";
import { Mark } from "./marks";
import { curve, openBands, read, round, shade, statedPieces, stateOf } from "./route";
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

export function Strip({ graph, field, states = {}, width = 350, scale = 0.8, label, className, ...rest }: StripProps) {
  const reading = read(graph);
  const { ranks, rank, lane, breadth } = reading;
  const half = (APART * scale * (breadth - 1)) / 2;
  const high = Math.max(half + RING * scale, 14);
  const xs = ranks.map((_, i) => round(13 + (i * (width - 26)) / (ranks.length - 1)));
  const gap = (k: number) => [xs[k - 1] ?? 0, xs[k] ?? 0];
  const bandAt = openBands(graph, reading, states, half);
  return (
    <Drawing label={label} className={classNames("strip", className)} data-field={field} viewBox={`0 ${-high} ${width} ${high * 2}`} {...rest}>
      {ranks.slice(1).map((ids, i) => {
        const band = bandAt(i + 1);
        return band.length > 0 && <path key={ids.join() || i} className="wm-shade" d={shade(gap(i + 1), band, 3).join("")} />;
      })}
      {statedPieces(graph, reading, states).map(piece => (
        <RouteLine key={`${piece.edge} ${piece.k}`} state={piece.state} trunk={piece.trunk} d={curve(gap(piece.k), [piece.from * half, piece.to * half])} />
      ))}
      {graph.nodes.map(node => (
        <Mark key={node.id} kind={node.type} state={stateOf(states, node.id)} at={[xs[rank.get(node.id) ?? 0] ?? 0, (lane.get(node.id) ?? 0) * half]} scale={scale} />
      ))}
      {states.begin && <circle className="wm-begin" cx={xs[0]} r={11 * scale} />}
    </Drawing>
  );
}
