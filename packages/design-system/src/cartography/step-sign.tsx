import { classNames } from "../primitives/class-names";
import type { DrawingProps } from "./drawing";
import type { StepKind, StepState } from "./graph";
import { marked, shape } from "./marks";
import "./step-sign.css";

export type StepSignProps = Omit<DrawingProps, "children"> & {
  kind: StepKind;
  state?: StepState;
  /** In pixels. The size of the drawing itself, 28, needs the fewest bytes: a page has a dozen signs. */
  size?: number;
};

const SIZE = 28;
const MIDDLE = SIZE / 2;

/** The drawing is the sign itself, without a frame around it. */
export function StepSign({ kind, state, size = SIZE, label, className, ...rest }: StepSignProps) {
  return (
    <svg
      className={classNames("step-sign", "node", className)}
      data-state={marked(state)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...((size !== SIZE || rest.width) && { width: size, viewBox: `0 0 ${SIZE} ${SIZE}` })}
      {...rest}
    >
      {state === "active" && <circle className="halo" cx={MIDDLE} cy={MIDDLE} r="12.5" />}
      {shape(kind, MIDDLE, MIDDLE)}
    </svg>
  );
}
