/** One workflow, upright, as tall as its place: the line between two numbers of a path. The caller gives it a place and a size. */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Field, Graph } from "./graph";
import { read, strandPaths, trunkPath } from "./route";
import "./strand.css";

export type StrandProps = Omit<DrawingProps, "children"> & { graph: Graph; field: Field };

const HALF = 19;
const STEP = 100;

export function Strand({ graph, field, label, className, ...rest }: StrandProps) {
  const reading = read(graph);
  const along = reading.ranks.map((_, i) => i * STEP);
  return (
    <Drawing label={label} className={classNames("strand", className)} data-field={field} viewBox={`-24 0 48 ${along.at(-1)}`} preserveAspectRatio="none" {...rest}>
      {strandPaths(reading, along, HALF, true).map((d, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: strands have no ID and never change their order
        <path key={i} d={d} />
      ))}
      <path className="trunk" d={trunkPath(reading, along, true)} />
    </Drawing>
  );
}
