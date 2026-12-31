/** Shapes and lines of the map in words. Closed at first; works without script. */
import type { ComponentPropsWithRef } from "react";
import { classNames } from "../primitives/class-names";
import { Drawing } from "./drawing";
import type { Field, LineState, StepKind } from "./graph";
import { RouteLine } from "./route-line";
import { StepSign } from "./step-sign";
import "../primitives/button.css";
import "./route-key.css";

export type RouteKeyProps = Omit<ComponentPropsWithRef<"details">, "children"> & {
  field: Field;
  /** Text of the control. */
  title: string;
  /** Only the kinds that the map shows. */
  steps: readonly { kind: StepKind; name: string }[];
  lines: readonly { state: LineState; name: string }[];
};

export function RouteKey({ field, title, steps, lines, className, ...rest }: RouteKeyProps) {
  return (
    <details className={classNames("wm-key", className)} data-field={field} {...rest}>
      <summary className="button text">
        <span>{title}</span>
      </summary>
      <ul>
        {steps.map(({ kind, name }) => (
          <li key={kind}>
            <StepSign kind={kind} size={24} />
            {name}
          </li>
        ))}
        {lines.map(({ state, name }) => (
          <li key={state}>
            <Drawing width="24" height="10" viewBox="0 -5 24 10">
              <RouteLine state={state} d="M2 0H22" />
            </Drawing>
            {name}
          </li>
        ))}
      </ul>
    </details>
  );
}
