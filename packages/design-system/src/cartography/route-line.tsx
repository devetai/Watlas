import type { LineState } from "./graph";
import "./route-line.css";

export type RouteLineProps = { state?: LineState; trunk?: boolean; d: string };

/** An SVG path: it needs an `svg` around it. */
export function RouteLine({ state = "ahead", trunk, d }: RouteLineProps) {
  return <path className="wm-way" data-state={state} data-trunk={trunk || undefined} d={d} />;
}
