/** Joins layout, state and words into the rows of the upright map. Knows no React and no browser. */
import type { Workflow } from "@watlas/contracts";
import type { LineState, StepKind, StepState } from "@watlas/design-system/cartography/graph";
import { layout } from "@watlas/design-system/cartography/layout";
import { branchInto, curve, openBands, readRows, round, shade, statedPieces } from "@watlas/design-system/cartography/route";
import type { Session } from "@watlas/workflow-core";
import { routeStates } from "./states";
import type { MapText } from "./texts";

export type RowLine = { state: LineState; trunk: boolean; d: string };
export type Row = {
  key: string;
  /** Place of the sign, from the middle line of the map. */
  x: number;
  /** Lines from this row to the next; one path for each state. */
  lines: readonly RowLine[];
  shading: string;
  /** State in words, as they stand under the name. */
  word: string;
  /** Name of the branch that begins here. */
  branch: string;
  /** Not on the way of every reader: a fine line leads from the sign to the name. */
  apart: boolean;
  state: StepState;
} & (
  | { id: string; kind: StepKind; name: string; here: boolean; begin: boolean; spoken: string; straight?: undefined }
  | { id?: undefined; /** A branch without a step: where it leads, and where it is chosen. */ straight: string; from: string }
);
export type MapRows = {
  rows: readonly Row[];
  /** Pixels left and right of the middle line, at natural size. */
  left: number;
  right: number;
};

/** Half width of the opening in the approved design, and the room between an outer sign and the names. */
const HALF = 34;
const MARGIN = 14;
/** The design knows openings of up to 3 columns to each side. Wider graphs keep that distance, very wide ones move together. */
const DESIGNED = 3;
const WIDE = 12;
/** Longer curves turn in the middle of the space, away from the signs of both rows. */
const LONG = 40;

const between = (a: number, b: number) =>
  Math.abs(b - a) > LONG ? `M${round(a)} 0V26C${round(a)} 50 ${round(b)} 50 ${round(b)} 74V100` : curve([0, 100], [a, b], true);

export function mapRows(workflow: Workflow, session: Session | null, text: MapText): MapRows {
  const { rows, extent } = layout(workflow);
  const reading = readRows(workflow);
  const states = routeStates(workflow, session);
  const half = extent <= DESIGNED ? HALF : (extent * (extent > WIDE ? 24 : HALF)) / DESIGNED;
  const nodes = new Map(workflow.nodes.map(node => [node.id, node]));
  const nameOf = (id: string) => nodes.get(id)?.label ?? "";
  const optionName = (source: string, option: string | undefined) => nodes.get(source)?.options?.find(({ id }) => id === option)?.label ?? "";
  const onward = new Map(workflow.edges.filter(edge => edge.option === undefined).map(edge => [edge.source, edge.target]));
  const join = (parts: (string | false | undefined)[], by = ", ") => parts.filter(Boolean).join(by);

  const bandAt = openBands(workflow, reading, states, half);
  const lines = rows.map((): RowLine[] => []);
  for (const { k, from, to, state, trunk } of statedPieces(workflow, reading, states)) {
    const band = lines[k - 1];
    const same = band?.find(line => line.state === state && line.trunk === trunk);
    const d = between(from * half, to * half);
    if (same) same.d += d;
    else band?.push({ state, trunk, d });
  }

  return {
    left: Math.max(HALF, ...rows.map(row => -row.lane * half)) + MARGIN,
    right: Math.max(HALF, ...rows.map(row => row.lane * half)) + MARGIN,
    rows: rows.map((place, r): Row => {
      const band = bandAt(r + 1);
      const base = {
        x: round(place.lane * half),
        lines: lines[r] ?? [],
        shading: r + 1 < rows.length && band.length ? shade([0, 100], band, 6, true).join("") : "",
        apart: !place.shared,
      };
      if (place.pass) {
        const { edge, source, target, option } = place.pass;
        const state = ["alternative", "unavailable"].includes(states.lines[workflow.edges[edge]?.id ?? ""] ?? "") ? "skipped" : "open";
        return {
          ...base,
          key: `pass ${edge}`,
          state,
          word: state === "skipped" ? text.skipped : "",
          branch: text.branch(optionName(source, option)),
          straight: text.straight(nameOf(target)),
          from: text.from(nameOf(source)),
        };
      }
      const { id } = place;
      const name = nameOf(id);
      const kind = nodes.get(id)?.type ?? "action";
      const state = states.steps[id] ?? "open";
      const begin = !session && id === workflow.entryNode;
      const into = branchInto(workflow, reading, id);
      const word = state === "active" ? text.here : begin ? text.begin : state === "done" ? text.done : state === "skipped" ? text.skipped : "";
      const branch = into ? text.branch(optionName(into.source, into.option)) : "";
      const target = onward.get(id);
      return {
        ...base,
        key: id,
        id,
        kind,
        name,
        state,
        word,
        branch,
        begin,
        here: begin || state === "active",
        // First the words on the screen in their order, then what shape and lines show. Voice control needs that (WCAG 2.5.3), and it works only
        // while the button keeps a space between name and state.
        spoken: join([
          name,
          join([word, branch], " · "),
          text.kinds[kind] !== name && text.kinds[kind],
          into && text.from(nameOf(into.source)),
          !word && text.available,
          target && target !== rows[r + 1]?.id && text.next(nameOf(target)),
        ]),
      };
    }),
  };
}
