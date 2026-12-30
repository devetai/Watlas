/** Workflows of an ordered path, end to end, each in the color of its field. */
import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { Route } from "./graph";
import { read, strandPaths } from "./route";
import "./chain.css";

export type ChainProps = Omit<DrawingProps, "children"> & {
  routes: readonly Route[];
  /** Distance between two steps in pixels. */
  step?: number;
};

const HALF = 9;

export function Chain({ routes, step = 6.5, label, className, ...rest }: ChainProps) {
  let end = 4;
  const parts = routes.map(({ id, field, graph }) => {
    const reading = read(graph);
    const from = end;
    const xs = reading.ranks.map((_, i) => from + i * step);
    end = (xs.at(-1) ?? from) + step;
    return (
      <g key={id} data-field={field}>
        {strandPaths(reading, xs, HALF).map((d, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: strands have no ID and never change their order
          <path key={i} d={d} />
        ))}
        <circle className="hollow" cx={from} cy="0" r="3" />
      </g>
    );
  });
  return (
    <Drawing label={label} className={classNames("chain", className)} width={end + 2} height="24" viewBox={`0 -12 ${end + 2} 24`} {...rest}>
      {parts}
      <path className="stop" d={`M${end - step}-6v12`} />
    </Drawing>
  );
}
