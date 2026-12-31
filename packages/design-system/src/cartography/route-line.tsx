import type { LineState } from "./graph";
import "./drawing.css";
import "./route-line.css";

export type RouteLineProps = { state?: LineState; trunk?: boolean; d: string };

/** An SVG path: it needs a `Drawing` around it, which gives color and round ends. */
export function RouteLine({ state = "ahead", trunk, d }: RouteLineProps) {
  // Only a line that is still ahead shows its weight as the trunk; the other states have their own.
  return <path className={trunk && state === "ahead" ? "wm-way trunk" : "wm-way"} data-state={state} d={d} />;
}
