/** Many signs in one drawing, written as few paths. */
import type { StepKind, StepState } from "./graph";
import { marked } from "./marks";
import { packed } from "./numbers";

const circle = (r: number) => (x: number, y: number) => `M${packed(x - r, y)}a${r} ${r} 0 10${2 * r} 0 ${r} ${r} 0 10-${2 * r} 0`;
/** The shapes of marks.tsx as path data. */
export const signPath: Record<StepKind, (x: number, y: number) => string> = {
  start: circle(6),
  action: (x, y) => `M${packed(x - 2.75, y - 5.75)}h5.5a3 3 0 013 3v5.5a3 3 0 01-3 3h-5.5a3 3 0 01-3-3v-5.5a3 3 0 013-3z`,
  decision: (x, y) => `M${packed(x, y - 8.5)}l8.5 8.5-8.5 8.5-8.5-8.5z`,
  checkpoint: (x, y) => `M${packed(x, y - 8)}l8.5 14.5h-17z`,
  end: circle(7.5),
};
const core = circle(3);
const halo = circle(12.5);

export type PlacedMark = { kind: StepKind; state: StepState; x: number; y: number };

/** All signs of a drawing. Those with one state are one path, because only the state decides about fill and line. */
export function Marks({ marks }: { marks: readonly PlacedMark[] }) {
  return [...new Set(marks.map(mark => mark.state))].map(state => {
    const own = marks.filter(mark => mark.state === state);
    const cores = own.filter(({ kind }) => kind === "end").map(({ x, y }) => core(x, y)).join("");
    return (
      <g className="node" key={state} data-state={marked(state)}>
        {state === "active" && <path className="halo" d={own.map(({ x, y }) => halo(x, y)).join("")} />}
        <path d={own.map(({ kind, x, y }) => signPath[kind](x, y)).join("")} />
        {cores && <path className="core" d={cores} />}
      </g>
    );
  });
}
