/** Frame of the route across the page: lines, and a place for every step and branch. Used by WideRoute and LargeRoute. */
import type { ComponentPropsWithRef, ReactNode } from "react";
import { classNames } from "../primitives/class-names";
import { Drawing } from "./drawing";
import type { Field, Graph, RouteStates, StepKind } from "./graph";
import type { Pass } from "./layout";
import { ScaledMarks } from "./placed-marks";
import { type Reading, read, round, shadePath, statedPaths, stateOf } from "./route";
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
  /** The signs stand in the drawing. Without this every stop brings its own. */
  signs?: boolean;
  /** Nothing for a step without words: columns without any are drawn as one. */
  step(node: { id: string; type: StepKind }, place: StopAttributes): ReactNode;
  pass?(pass: Pass, place: StopAttributes): ReactNode;
};

const REM = 16;
const LENGTH = 1000;
/** Longer than any page, so that the columns always shrink. */
const SPAN = 2000;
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

export function Across({ graph, field, states, room, slot, list, signs, step, pass, className, ...rest }: Props) {
  const reading = read(graph);
  const { ranks, rank, lane, shared, passes, breadth } = reading;
  const { apart, weight } = weights(reading, room);
  const sum = weight.reduce((a, b) => a + b, 0);
  let begun = 0;
  const xs = weight.map(part => {
    begun += part;
    // Even numbers are short, also in half. Lines and signs take the same place, so they stay together.
    return 2 * Math.round((LENGTH * (begun - part / 2)) / sum / 2);
  });
  const half = ((breadth - 1) / 2) * slot * REM;
  const high = round(Math.max(half, 8) + 8);
  // The lines are stretched, so their height may have any unit: with the distance of two fine lines most lanes are numbers of one digit.
  const unit = breadth > 1 ? (slot * REM) / (Math.max(1, Math.round(SHADES / (breadth - 1))) + 1) : 1;
  const [top, tall] = [-high / unit, (2 * high) / unit].map(n => Math.round(n * 100) / 100);
  const shading = shadePath(graph, reading, states, xs, half, SHADES, unit);
  /** Names of the outer branches stand outside the opening. */
  const side = (at: number) => (at <= -0.99 ? "over" : at >= 0.99 ? "under" : "inside");
  const arriving = (id: string) => graph.edges.filter(edge => edge.target === id).length;
  // A picture has one name and nothing inside it is spoken, so only a list has to hide its drawings.
  const quiet = list ? true : undefined;
  /** Pushes a stop down to its lane. */
  const drop = (at: number, width = 0) => <svg width={width} height={`${round(high + at * half) / REM}rem`} aria-hidden={quiet} />;
  const typeOf = new Map(graph.nodes.map(node => [node.id, node.type]));
  const columns: { key: string; share: number; stops: { key: string; at: number; stop: ReactNode }[] }[] = [];
  ranks.forEach((ids, k) => {
    const joins = apart[k - 1] && !apart[k];
    const stops = [
      ...ids.map(id => {
        const at = lane.get(id) ?? 0;
        const place: StopAttributes = {
          "data-side": breadth < 2 || shared(id) ? undefined : side(at),
          "data-join": joins ? (k === ranks.length - 1 ? "end" : "") : undefined,
          "data-meet": (!shared(id) && arriving(id) > 1) || undefined,
          "data-leave": (apart[k] && apart[k - 1] && !apart[k + 1]) || undefined,
        };
        return { key: id, at, stop: step({ id, type: typeOf.get(id) ?? "action" }, place) };
      }),
      ...passes.filter(item => pass && item.rank === k).map(item => ({ key: item.option, at: item.lane, stop: pass?.(item, { "data-side": side(item.lane) }) })),
    ].filter(({ stop }) => stop);
    const share = Math.round((weight[k] ?? 1) * SPAN);
    const before = columns.at(-1);
    if (before && !before.stops.length && !stops.length) before.share += share;
    else columns.push({ key: ids.join() || String(k), share, stops });
  });

  return (
    <div className={classNames("wm-wide", className)} data-field={field} {...rest}>
      <Drawing width="100%" height={`${(high * 2) / REM}rem`} aria-hidden={quiet}>
        {/* Only the lines are stretched to the length of the page. */}
        {/* biome-ignore lint/a11y/noSvgWithoutTitle: the drawing around it is hidden or part of a picture with a name */}
        <svg viewBox={`0 ${top} ${LENGTH} ${tall}`} preserveAspectRatio="none">
          {shading && <path className="wm-shade" d={shading} />}
          {statedPaths(graph, reading, states, xs, half / unit).map(line => (
            <RouteLine key={`${line.state} ${line.trunk}`} {...line} />
          ))}
        </svg>
        {signs && (
          <ScaledMarks
            marks={graph.nodes.map(({ id, type }) => ({
              kind: type,
              state: stateOf(states, id),
              x: `${round((100 * (xs[rank.get(id) ?? 0] ?? 0)) / LENGTH)}%`,
              y: `${round(50 + (50 * (lane.get(id) ?? 0) * half) / high)}%`,
            }))}
          />
        )}
      </Drawing>
      <div className="wm-cols" {...list}>
        {columns.map(({ key, share, stops }) => {
          const [only] = stops;
          // The length of the first drawing is the share of this column: the columns shrink from their length, all by the same part.
          return (
            <div className="wm-col" key={key}>
              {only && stops.length === 1 ? (
                <>
                  {drop(only.at, share)}
                  {only.stop}
                </>
              ) : (
                <>
                  <svg width={share} height="0" aria-hidden={quiet} />
                  {stops.map(({ key, at, stop }) => (
                    <div className="wm-at" key={key}>
                      {drop(at)}
                      {stop}
                    </div>
                  ))}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
