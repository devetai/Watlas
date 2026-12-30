/** All workflows of one field in one drawing: a longer line has more steps, and where it opens the reader chooses. */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Field, Graph } from "./graph";
import { curve, read } from "./route";
import "./library-motif.css";

export type LibraryMotifProps = Omit<DrawingProps, "children" | "height"> & {
  field: Field;
  graphs: readonly Graph[];
  /** Places of the longest route in all drawings that stand side by side, so that their lengths compare. See `longest`. */
  most?: number;
  /** Height of one workflow in pixels. */
  row?: number;
};

const WIDTH = 240;

/** Places of the longest of these routes. */
export const longest = (graphs: readonly Graph[]) => Math.max(...graphs.map(graph => read(graph).ranks.length));

export function LibraryMotif({ field, graphs, most = longest(graphs), row = 6.5, label, className, ...rest }: LibraryMotifProps) {
  const step = WIDTH / (most - 1);
  const height = row * graphs.length;
  const sorted = graphs.map(read).sort((a, b) => b.ranks.length - a.ranks.length || b.breadth - a.breadth);
  const lines = sorted.map((reading, i) => {
    const xs = reading.ranks.map((_, k) => Math.round(k * step));
    const middle = row * (i + 0.5);
    return reading.strands.map(({ lanes }) => curve(xs, lanes.map(lane => lane * row * 0.44 + middle))).join("");
  });
  return (
    <Drawing label={label} className={classNames("library-motif", className)} data-field={field} viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="none" height={height} {...rest}>
      <path d={lines.join("")} />
    </Drawing>
  );
}
