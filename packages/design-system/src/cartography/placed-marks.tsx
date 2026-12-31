/** Many signs in one drawing, written as few paths. */
import type { StepKind, StepState } from "./graph";
import { marked, shape } from "./marks";
import { packed } from "./numbers";

const circle = (r: number) => (x: number, y: number) => `M${packed(x - r, y)}a${r} ${r} 0 10${2 * r} 0 ${r} ${r} 0 10-${2 * r} 0`;
/** The shapes of marks.tsx as path data. Corners are parabolas, as on the covers: shorter, and a sixth of a pixel away from the circle. */
export const signPath: Record<StepKind, (x: number, y: number) => string> = {
  start: circle(6),
  action: (x, y) => `M${packed(x - 2.75, y - 5.75)}h5.5q3 0 3 3v5.5q0 3-3 3h-5.5q-3 0-3-3v-5.5q0-3 3-3z`,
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

export type ScaledMark = { kind: StepKind; state: StepState; x: string; y: string };

/** All signs of a drawing that is as long as the page: their places are shares of its size, and they keep their own size. */
export function ScaledMarks({ marks }: { marks: readonly ScaledMark[] }) {
  return [...new Set(marks.map(mark => mark.state))].map(state => {
    const own = marks.filter(mark => mark.state === state);
    const actions = own.filter(({ kind }) => kind === "action");
    return (
      <g className="node" key={state} data-state={marked(state)}>
        {state === "active" && own.map(({ x, y }) => <circle key={`${x} ${y}`} className="halo" cx={x} cy={y} r="12.5" />)}
        {/* A corner cannot stand at "a share less 5.75", so all of them are moved together. */}
        {actions.length > 0 && (
          <g transform="translate(-5.75-5.75)">
            {actions.map(({ x, y }) => (
              <rect key={`${x} ${y}`} x={x} y={y} width="11.5" height="11.5" rx="3" />
            ))}
          </g>
        )}
        {own.map(({ kind, x, y }) => {
          if (kind === "action") return null;
          if (kind === "start") return <circle key={kind} cx={x} cy={y} r="6" />;
          return (
            // biome-ignore lint/a11y/noSvgWithoutTitle: a place inside a drawing, which has the name
            <svg key={`${x} ${y}`} x={x} y={y}>
              {shape(kind)}
            </svg>
          );
        })}
      </g>
    );
  });
}
