/** Signs of steps for use inside a drawing. */
import type { ReactNode } from "react";
import type { StepKind, StepState } from "./graph";
import { round } from "./route";
import "./marks.css";

const SHAPE: Record<StepKind, ReactNode> = {
  start: <circle r="6" />,
  action: <rect x="-5.75" y="-5.75" width="11.5" height="11.5" rx="3" />,
  decision: <path d="M0-8.5 8.5 0 0 8.5-8.5 0z" />,
  checkpoint: <path d="M0-8 8.5 6.5h-17z" />,
  end: (
    <>
      <circle r="7.5" />
      <circle className="core" r="3" />
    </>
  ),
};

export type MarkProps = { kind: StepKind; state?: StepState; at?: readonly [x: number, y: number]; scale?: number };

/** An SVG group: it needs an `svg` around it. For a sign beside a text use StepSign. */
export function Mark({ kind, state = "open", at: [x, y] = [0, 0], scale = 1 }: MarkProps) {
  return (
    <g className="node" data-kind={kind} data-state={state} transform={`translate(${round(x)} ${round(y)}) scale(${scale})`}>
      {state === "active" && <circle className="halo" r="12.5" />}
      {SHAPE[kind]}
    </g>
  );
}
