/** Frame of the route across the page: lines, and a place for every step and branch. Used by WideRoute and LargeRoute. */
import type { ComponentPropsWithRef, ReactNode } from "react";
import { classNames } from "../primitives/class-names";
import type { Field, Graph, RouteStates, StepKind } from "./graph";
import type { Pass } from "./layout";
import { curve, openBands, type Reading, read, round, shade, statedPieces } from "./route";
import { RouteLine } from "./route-line";
import "./across.css";

/** The place of a step or branch, as attributes for its styles. */
export type StopAttributes = {
  "data-side"?: "over" | "under" | "inside";
  /** The first place after the branches; `end` when nothing follows. */
  "data-join"?: "" | "end";
  /** Some branches meet here, others run on. */
  "data-meet"?: true;
  /** The last of several steps of a branch. */
  "data-leave"?: true;
};

type Props = Omit<ComponentPropsWithRef<"div">, "children" | "slot"> & {
  graph: Graph;
  field: Field;
  states: RouteStates;
  /** How much room the columns with branches get. */
  room: "here" | "choice" | "all";
  /** Distance between two branches in rem. */
  slot: number;
  /** Role of the element around the stops. */
  list?: { role: "list"; "aria-label": string };
  step(node: { id: string; type: StepKind }, place: StopAttributes): ReactNode;
  pass?(pass: Pass, place: StopAttributes): ReactNode;
};

const REM = 16;
const LENGTH = 1000;
/** Fine lines between two branches. */
const SHADES = 13;

function weights({ ranks, shared }: Reading, room: Props["room"]) {
  const apart = ranks.map(ids => !ids.some(shared));
  const last = ranks.length - 1;
  const weight = ranks.map((_, i) => {
    if (apart[i]) return room === "here" ? 1.2 : apart[i - 1] ? 1.5 : room === "choice" ? 3.6 : 2.3;
    if (i === 0) return 0.8;
    if (i === last) return 1.05;
    return apart[i + 1] || apart[i - 1] ? 1.15 : 1;
  });
  return { apart, weight };
}

export function Across({ graph, field, states, room, slot, list, step, pass, className, ...rest }: Props) {
  const reading = read(graph);
  const { ranks, lane, shared, passes, breadth } = reading;
  const { apart, weight } = weights(reading, room);
  const sum = weight.reduce((a, b) => a + b, 0);
  let begun = 0;
  const xs = weight.map(part => {
    begun += part;
    return round((LENGTH * (begun - part / 2)) / sum);
  });
  const half = ((breadth - 1) / 2) * slot * REM;
  const high = Math.max(half, 8) + 8;
  const gap = (k: number) => [xs[k - 1] ?? 0, xs[k] ?? 0];
  const bandAt = openBands(graph, reading, states, half);
  /** Names of the outer branches stand outside the opening. */
  const side = (at: number) => (at <= -0.99 ? "over" : at >= 0.99 ? "under" : "inside");
  const arriving = (id: string) => graph.edges.filter(edge => edge.target === id).length;
  const drop = (at: number) => <svg className="wm-drop" width="0" height={`${round(high + at * half) / REM}rem`} aria-hidden="true" />;
  const typeOf = new Map(graph.nodes.map(node => [node.id, node.type]));

  return (
    <div className={classNames("wm-wide", className)} data-field={field} {...rest}>
      <svg className="wm-wide-lines" width="100%" height={`${(high * 2) / REM}rem`} viewBox={`0 ${-high} ${LENGTH} ${high * 2}`} preserveAspectRatio="none" aria-hidden="true">
        {ranks.slice(1).map((ids, i) => {
          const band = bandAt(i + 1);
          return band.length > 0 && <path key={ids.join() || i} className="wm-shade" d={shade(gap(i + 1), band, SHADES).join("")} />;
        })}
        {statedPieces(graph, reading, states).map(piece => (
          <RouteLine key={`${piece.edge} ${piece.k}`} state={piece.state} trunk={piece.trunk} d={curve(gap(piece.k), [piece.from * half, piece.to * half])} />
        ))}
      </svg>
      <div className="wm-cols" {...list}>
        {ranks.map((ids, k) => (
          <div className="wm-col" key={ids.join() || k} data-weight={weight[k]}>
            {ids.map(id => {
              const at = lane.get(id) ?? 0;
              const joins = apart[k - 1] && !apart[k];
              return (
                <div className="wm-at" key={id}>
                  {drop(at)}
                  {step(
                    { id, type: typeOf.get(id) ?? "action" },
                    {
                      "data-side": breadth < 2 || shared(id) ? undefined : side(at),
                      "data-join": joins ? (k === ranks.length - 1 ? "end" : "") : undefined,
                      "data-meet": (!shared(id) && arriving(id) > 1) || undefined,
                      "data-leave": (apart[k] && apart[k - 1] && !apart[k + 1]) || undefined,
                    },
                  )}
                </div>
              );
            })}
            {pass &&
              passes
                .filter(item => item.rank === k)
                .map(item => (
                  <div className="wm-at" key={item.edge}>
                    {drop(item.lane)}
                    {pass(item, { "data-side": side(item.lane) })}
                  </div>
                ))}
          </div>
        ))}
      </div>
    </div>
  );
}
