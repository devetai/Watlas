import { classNames } from "../primitives/class-names";
import { Drawing, type DrawingProps } from "./drawing";
import type { StepKind, StepState } from "./graph";
import { Mark } from "./marks";
import "./step-sign.css";

export type StepSignProps = Omit<DrawingProps, "children"> & {
  kind: StepKind;
  state?: StepState;
  size?: number;
};

export function StepSign({ kind, state, size = 28, label, className, ...rest }: StepSignProps) {
  return (
    <Drawing label={label} className={classNames("step-sign", className)} width={size} height={size} viewBox="-14 -14 28 28" {...rest}>
      <Mark kind={kind} state={state} />
    </Drawing>
  );
}
