/** Signs of steps for use inside a drawing. */
import type { StepKind, StepState } from "./graph";
import { packed, round } from "./numbers";
import "./drawing.css";
import "./marks.css";

/** The shape with its middle at (x, y), as short as SVG allows: signs stand in the HTML of many pages. */
export function shape(kind: StepKind, x = 0, y = 0) {
  const [cx, cy] = [x || undefined, y || undefined];
  switch (kind) {
    case "start":
      return <circle cx={cx} cy={cy} r="6" />;
    case "action":
      return <rect x={x - 5.75} y={y - 5.75} width="11.5" height="11.5" rx="3" />;
    case "decision":
      return <path d={`M${packed(x, y - 8.5)}l8.5 8.5-8.5 8.5-8.5-8.5z`} />;
    case "checkpoint":
      return <path d={`M${packed(x, y - 8)}l8.5 14.5h-17z`} />;
    case "end":
      return (
        <>
          <circle cx={cx} cy={cy} r="7.5" />
          <circle className="core" cx={cx} cy={cy} r="3" />
        </>
      );
  }
}

/** "open" goes without saying: most signs of a page have that state. */
export const marked = (state: StepState | undefined) => (state === "open" ? undefined : state);

export type MarkProps = { kind: StepKind; state?: StepState; at?: readonly [x: number, y: number] };

/** One sign as an SVG group: it needs an `svg` around it. For a sign beside a text use StepSign. */
export function Mark({ kind, state, at: [x, y] = [0, 0] }: MarkProps) {
  return (
    <g className="node" data-state={marked(state)} transform={`translate(${round(x)} ${round(y)})`}>
      {state === "active" && <circle className="halo" r="12.5" />}
      {shape(kind)}
    </g>
  );
}
