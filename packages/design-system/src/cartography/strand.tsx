/** One workflow, upright, as tall as its place: the line between two numbers of a path. The caller gives it a place and a size. */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Field, Graph } from "./graph";
import { isTrunk, read, spread, track } from "./route";
import "./strand.css";

export type StrandProps = Omit<DrawingProps, "children"> & { graph: Graph; field: Field };

const HALF = 19;
const STEP = 100;

export function Strand({ graph, field, label, className, ...rest }: StrandProps) {
  const reading = read(graph);
  const along = reading.ranks.map((_, i) => i * STEP);
  return (
    <Drawing label={label} className={classNames("strand", className)} data-field={field} viewBox={`-24 0 48 ${along.at(-1)}`} preserveAspectRatio="none" {...rest}>
      <path d={track(along, reading.strands.map(({ lanes }) => spread(lanes, HALF)), { upright: true })} />
      <path className="trunk" d={track(along, [along.map(() => 0)], { upright: true, shown: k => isTrunk(reading, k) })} />
    </Drawing>
  );
}
