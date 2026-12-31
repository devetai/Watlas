/** Small figure beside a title. The step length is the same everywhere, so a longer line has more steps. It says nothing about time. */
import { Drawing, type DrawingProps } from "./drawing";
import type { Field, Graph, StepKind } from "./graph";
import { packed, read, spread, track } from "./route";

export type FigureProps = Omit<DrawingProps, "children"> & {
  graph: Graph;
  /** Only where nothing around it has a field: an entry has one, and the figure takes its color. */
  field?: Field;
  /** Distance between two steps in pixels. */
  step?: number;
};

/** Steps so small that only choices and checks keep a shape of their own. All of one kind are one path. */
const TICKS: Record<StepKind, (x: number, y: number) => string> = {
  start: (x, y) => `M${packed(x - 3, y)}a3 3 0 106 0 3 3 0 10-6 0`,
  action: (x, y) => `M${packed(x, y - 2)}v4`,
  decision: (x, y) => `M${packed(x, y - 4.5)}l4.5 4.5-4.5 4.5-4.5-4.5z`,
  checkpoint: (x, y) => `M${packed(x, y - 5)}l4.8 8.5h-9.6z`,
  end: (x, y) => `M${packed(x, y - 5.5)}v11`,
};
const PARTS = [["hollow", "start", "checkpoint"], ["solid", "decision"], ["stop", "end"]] as const;

export function Figure({ graph, field, step = 11, label, className, ...rest }: FigureProps) {
  const reading = read(graph);
  const { ranks, rank, lane, breadth } = reading;
  const half = breadth > 1 ? 4 + 1.5 * breadth : 0;
  const xs = ranks.map((_, i) => 4 + i * step);
  const high = Math.max(half + 3, 9);
  const width = 8 + (ranks.length - 1) * step;
  const ticks = (kind: StepKind) =>
    graph.nodes.filter(node => node.type === kind).map(({ id }) => TICKS[kind](xs[rank.get(id) ?? 0] ?? 0, (lane.get(id) ?? 0) * half)).join("");
  return (
    <Drawing label={label} className={className} data-field={field} width={width} viewBox={`0 ${-high} ${width} ${high * 2}`} {...rest}>
      <path d={track(xs, reading.strands.map(({ lanes }) => spread(lanes, half))) + ticks("action")} />
      {PARTS.map(([name, ...kinds]) => {
        const d = kinds.map(ticks).join("");
        return d && <path key={name} className={name} d={d} />;
      })}
    </Drawing>
  );
}
