/**
 * One workflow, large, for the head of a page: across in a wide box, upright in a narrow one. The lines are drawn twice, the steps stand in one
 * list for both. Nothing here needs a script or a style attribute.
 */
import type { ComponentPropsWithRef, ReactNode } from "react";
import { classNames } from "../primitives/class-names";
import { Drawing } from "./drawing";
import type { Field, Graph } from "./graph";
import { branchInto, curve, openBands, type Reading, read, readRows, round, shade, spread, statedPieces } from "./route";
import { StepSign } from "./step-sign";
import "./hero-route.css";

export type HeroRouteProps = Omit<ComponentPropsWithRef<"section">, "children" | "title"> & {
  /** Up to three branches with as many steps each. Any other graph stops the build. */
  graph: Graph;
  field: Field;
  /** ID of the title. Must be unique in the page. */
  titleId: string;
  title: string;
  /** Language of title, steps and options, when it is not that of the page. */
  lang?: string;
  /** Names of the steps by ID. */
  steps: Readonly<Record<string, string>>;
  /** Names of the branches by the ID of their edge. */
  options: Readonly<Record<string, string>>;
  /** Name of the list of steps. */
  label: string;
  /** What the workflow asks of the reader, and the way into it. */
  facts: ReactNode;
  /** What the two special signs mean. */
  marks: { decision: string; checkpoint: string };
};

/** Half height of the route across, in pixels at a root size of 16: the outer branches stand 1.5rem inside. As in the styles. */
const HIGH = 148;
const HALF = HIGH - 24;
const LENGTH = 1000;
/** Upright: 100 units for each row, 34 to each side of the middle of 96. */
const ROW = 100;
const SIDE = 34;

/** Room of each rank along the way. The styles give the same to the steps in it. */
function rooms({ ranks, shared }: Reading, kinds: ReadonlyMap<string, string>): number[] {
  const open = ranks.map(ids => !ids.some(shared));
  return ranks.map((ids, i) => {
    if (open[i]) return ids.length > 2 ? 2.7 : 2.2;
    if (i === 0) return 0.75;
    if (i === ranks.length - 1) return 0.85;
    return open[i - 1] || kinds.get(ids[0] ?? "") === "decision" ? 1.3 : 1;
  });
}

/** Looks that never change stand in the drawing: every page with this part has its styles in the head. */
const line = { strokeWidth: "1", vectorEffect: "non-scaling-stroke" } as const;
const sign = { width: "1.75rem", height: "1.75rem" };

/** The part that all ways share is one line. It parts at the choice, and nowhere before. */
function lines(graph: Graph, reading: Reading, along: readonly number[], half: number, shades: number, upright: boolean) {
  const bandAt = openBands(graph, reading, {}, half);
  const gap = (k: number) => [along[k - 1] ?? 0, along[k] ?? 0];
  const pieces = statedPieces(graph, reading);
  const draw = (trunk: boolean) =>
    pieces.filter(piece => piece.trunk === trunk).map(({ k, from, to }) => curve(gap(k), spread([from, to], half), upright)).join("");
  return (
    <>
      <path {...line} opacity=".45" d={along.map((_, k) => { const band = k ? bandAt(k) : []; return band.length ? shade(gap(k), band, shades, upright).join("") : ""; }).join("")} />
      <path {...line} strokeWidth="2" d={draw(false)} />
      <path {...line} strokeWidth="3.5" d={draw(true)} />
    </>
  );
}

export function HeroRoute({ graph, field, titleId, title, lang, steps, options, label, facts, marks, className, ...rest }: HeroRouteProps) {
  const flat = read(graph);
  const upright = readRows(graph);
  // The styles know the places -1, 0 and 1.
  const even = flat.ranks.every(ids => ids.some(flat.shared) || (ids.length > 1 && ids.every((id, i) => flat.lane.get(id) === (2 * i) / (ids.length - 1) - 1)));
  if (flat.passes.length || flat.breadth > 3 || !even) throw new Error(`HeroRoute "${title}": needs at most three branches, with as many steps each`);
  const kinds = new Map(graph.nodes.map(node => [node.id, node.type]));
  const room = rooms(flat, kinds);
  const sum = room.reduce((a, b) => a + b, 0);
  let begun = 0;
  const across = room.map(part => {
    begun += part;
    return round((LENGTH * (begun - part / 2)) / sum);
  });
  const down = upright.ranks.map((_, i) => (i + 0.5) * ROW);
  return (
    <section {...rest} className={classNames("hero-route", className)} data-field={field} aria-labelledby={titleId}>
      <div className="hero-in">
        <h2 id={titleId} lang={lang}>{title}</h2>
        <div className="hero-facts">{facts}</div>
        <div className="hero-way">
          <Drawing className="hero-across" width="100%" height="18.5rem" overflow="visible" viewBox={`0 ${-HIGH} ${LENGTH} ${HIGH * 2}`} preserveAspectRatio="none">
            {lines(graph, flat, across, HALF, 14, false)}
          </Drawing>
          <Drawing className="hero-down" height="100%" overflow="visible" viewBox={`-48 0 96 ${down.length * ROW}`} preserveAspectRatio="none">
            {lines(graph, upright, down, SIDE, 6, true)}
          </Drawing>
          <ol aria-label={label} lang={lang}>
            {upright.ranks.flat().map(id => {
              const kind = kinds.get(id) ?? "action";
              const beside = flat.ranks[flat.rank.get(id) ?? 0] ?? [];
              const lane = flat.lane.get(id) ?? 0;
              const option = options[branchInto(graph, flat, id)?.id ?? ""];
              return (
                <li
                  key={id}
                  data-kind={kind}
                  data-lane={flat.shared(id) ? undefined : lane}
                  data-of={beside.length > 2 ? beside.length : undefined}
                >
                  <div>
                    <StepSign kind={kind} {...sign} />
                    <p>
                      {option && <i>{option}</i>}
                      <span>{steps[id]}</span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="hero-key">
          {(["decision", "checkpoint"] as const).map(kind => (
            <span key={kind}>
              <StepSign kind={kind} size={22} />
              {marks[kind]}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
