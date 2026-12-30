/** Small figure beside a title. The step length is the same everywhere, so a longer line has more steps. It says nothing about time. */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Field, Graph, GraphNode } from "./graph";
import { read, round, strandPaths } from "./route";

export type FigureProps = Omit<DrawingProps, "children"> & {
  graph: Graph;
  field: Field;
  /** Distance between two steps in pixels. */
  step?: number;
};

export function Figure({ graph, field, step = 11, label, className, ...rest }: FigureProps) {
  const reading = read(graph);
  const { ranks, rank, lane, breadth } = reading;
  const half = breadth > 1 ? 4 + 1.5 * breadth : 0;
  const xs = ranks.map((_, i) => 4 + i * step);
  const high = Math.max(half + 3, 9);
  const width = 8 + (ranks.length - 1) * step;
  return (
    <Drawing label={label} className={classNames("figure", className)} data-field={field} width={width} height={high * 2} viewBox={`0 ${-high} ${width} ${high * 2}`} {...rest}>
      {strandPaths(reading, xs, half).map((d, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: strands have no ID and never change their order
        <path key={i} d={d} />
      ))}
      {graph.nodes.map(node => (
        <Tick key={node.id} kind={node.type} x={xs[rank.get(node.id) ?? 0] ?? 0} y={round((lane.get(node.id) ?? 0) * half)} />
      ))}
    </Drawing>
  );
}

/** Steps so small that only choices and checks keep a shape of their own. */
function Tick({ kind, x, y }: { kind: GraphNode["type"]; x: number; y: number }) {
  if (kind === "decision") return <path className="solid" d={`M${x} ${round(y - 4.5)}l4.5 4.5-4.5 4.5-4.5-4.5z`} />;
  if (kind === "checkpoint") return <path className="hollow" d={`M${x} ${round(y - 5)}l4.8 8.5h-9.6z`} />;
  if (kind === "end") return <path className="stop" d={`M${x} ${round(y - 5.5)}v11`} />;
  if (kind === "start") return <circle className="hollow" cx={x} cy={y} r="3" />;
  return <path d={`M${x} ${round(y - 2)}v4`} />;
}
