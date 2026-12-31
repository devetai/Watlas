/** Teaches the signs of a route on a real one: each sign is named once, under the place where it comes first. On a narrow page the names are a list. */
import type { ComponentPropsWithRef } from "react";
import { classNames } from "../primitives/class-names";
import { Drawing } from "./drawing";
import type { Field, Graph, StepKind } from "./graph";
import { Marks } from "./placed-marks";
import { isTrunk, read, shadeLanes, spread, track } from "./route";
import { StepSign } from "./step-sign";
import "./sign-legend.css";

export type SignLegendProps = Omit<ComponentPropsWithRef<"figure">, "children"> & {
  /** Short, with one step of each kind: at most eight places. */
  graph: Graph;
  field: Field;
  names: Readonly<Record<StepKind, string>>;
  /** Which workflow this is. */
  caption: string;
};

const STEP = 100;
const HALF = 42;

export function SignLegend({ graph, field, names, caption, className, ...rest }: SignLegendProps) {
  const reading = read(graph);
  const { ranks, rank, lane, strands } = reading;
  if (ranks.length > 8) throw new Error("SignLegend: the styles know eight places");
  const xs = ranks.map((_, i) => (i + 0.5) * STEP);
  const across = strands.map(({ lanes }) => spread(lanes, HALF));
  const firsts = graph.nodes.filter((node, i) => graph.nodes.findIndex(other => other.type === node.type) === i);
  return (
    <figure {...rest} className={classNames("sign-legend", className)} data-field={field}>
      <Drawing viewBox={`0 -60 ${ranks.length * STEP} 120`}>
        {across.length > 1 && <path className="shade" d={track(xs, shadeLanes(across, 8), { shown: k => !isTrunk(reading, k) })} />}
        <path d={track(xs, across)} />
        <path className="trunk" d={track(xs, [xs.map(() => 0)], { shown: k => isTrunk(reading, k) })} />
        <g transform="scale(1.2)"><Marks marks={graph.nodes.map(({ id, type }) => ({ kind: type, state: "open", x: (xs[rank.get(id) ?? 0] ?? 0) / 1.2, y: ((lane.get(id) ?? 0) * HALF) / 1.2 }))} /></g>
      </Drawing>
      <ol>
        {firsts.map(({ id, type }) => <li key={id} data-place={(rank.get(id) ?? 0) + 1}><StepSign kind={type} size={22} />{names[type]}</li>)}
      </ol>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
