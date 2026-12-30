/** Drawings of routes. Kind of step is told by shape, state by fill and line; the field gives the color. */
import type { Workflow } from "@watlas/contracts";
import { definition, type Locale } from "./data";
import { curve, r1, read, shade } from "./route";
export type StepState = "open" | "active" | "done" | "skipped";
export type Kind = Workflow["nodes"][number]["type"];
const SHAPE: Record<Kind, React.ReactNode> = {
  start: <circle r="6" />, action: <rect x="-5.75" y="-5.75" width="11.5" height="11.5" rx="3" />, decision: <path d="M0-8.5 8.5 0 0 8.5-8.5 0z" />,
  checkpoint: <path d="M0-8 8.5 6.5h-17z" />, end: <><circle r="7.5" /><circle className="core" r="3" /></>,
};
/** Symbol of one step inside another drawing. */
export const Mark = ({ kind, state = "open", at = [0, 0], scale = 1 }: { kind: Kind; state?: StepState; at?: [number, number]; scale?: number }) =>
  <g className="node" data-kind={kind} data-state={state} transform={`translate(${r1(at[0])} ${r1(at[1])}) scale(${scale})`}>{state === "active" && <circle className="halo" r="12.5" />}{SHAPE[kind]}</g>;
export const StepSign = ({ kind, state = "open", size = 28 }: { kind: Kind; state?: StepState; size?: number }) => <svg className="step-sign" width={size} height={size} viewBox="-14 -14 28 28" aria-hidden="true"><Mark kind={kind} state={state} /></svg>;

/** Small figure beside a title. Same step length everywhere, so a longer line has more steps. It says nothing about time. */
export function Figure({ w, step = 11 }: { w: Workflow; step?: number }) {
  const g = read(w), n = g.ways.length, amp = n > 1 ? 4 + 1.5 * n : 0, xs = g.rows.map((_, i) => 4 + i * step), h = Math.max(amp + 3, 9), width = 8 + (g.rows.length - 1) * step;
  return <svg className="figure" data-field={w.domain} width={width} height={h * 2} viewBox={`0 ${-h} ${width} ${h * 2}`} aria-hidden="true">
    {g.offsets(g.rows, amp).map((y, i) => <path key={i} d={curve(xs, y)} />)}
    {w.nodes.map(s => { const x = xs[g.row[s.id]!]!, y = r1(g.lane[s.id]! * amp);
      return s.type === "decision" ? <path key={s.id} className="solid" d={`M${x}-4.5l4.5 4.5-4.5 4.5-4.5-4.5z`} /> : s.type === "checkpoint" ? <path key={s.id} className="hollow" d={`M${x} ${r1(y - 5)}l4.8 8.5h-9.6z`} />
        : s.type === "end" ? <path key={s.id} className="stop" d={`M${x}-5.5v11`} /> : s.type === "start" ? <circle key={s.id} className="hollow" cx={x} cy="0" r="3" /> : <path key={s.id} d={`M${x} ${r1(y - 2)}v4`} />; })}
  </svg>;
}
/** Workflows of an ordered path, end to end, each in the color of its field. */
export function Chain({ l, ids, step = 6.5 }: { l: Locale; ids: string[]; step?: number }) {
  let x = 4; const out = ids.map(id => { const w = definition(l, id)!, g = read(w), xs = g.rows.map((_, i) => x + i * step), from = x; x = xs.at(-1)! + step;
    return <g key={id} data-field={w.domain}>{g.offsets(g.rows, 9).map((y, i) => <path key={i} d={curve(xs, y)} />)}<circle className="hollow" cx={from} cy="0" r="3" /></g>; });
  return <svg className="chain" width={x + 2} height="24" viewBox={`0 -12 ${x + 2} 24`} aria-hidden="true">{out}<path className="stop" d={`M${x - step}-6v12`} /></svg>;
}
/** Artwork for covers: the part around the decision of the workflows that divide most, large and cut at the edges. Places, ways and signs are those of the workflows. */
export function Cover({ l, ids, rows = 3, width = 740, height = 300, marks }: { l: Locale; ids: readonly string[]; /** How many workflows. */ rows?: number; width?: number; height?: number; /** Signs of the steps, for large covers. */ marks?: boolean }) {
  const all = ids.map((id, i) => { const w = definition(l, id)!, g = read(w), split = g.rows.findIndex(r => !r.some(g.shared)), join = g.rows.findIndex((r, k) => k > split && r.some(g.shared)); return { w, g, i, split, join, n: g.ways.length, room: [.5, 1, 1.45, 1.9][g.ways.length - 1] ?? 1 }; });
  const seen = new Set<string>(), shape = (x: typeof all[number]) => `${x.n} ${x.split} ${x.join}`, ranked = [...all].sort((a, b) => b.n - a.n || a.i - b.i), first = ranked.filter(x => !seen.has(shape(x)) && seen.add(shape(x)));
  // One of each shape before a shape comes twice, so that covers differ as their workflows do.
  const some = [...first, ...ranked.filter(x => !first.includes(x))].slice(0, rows).sort((a, b) => a.i - b.i), parted = some.filter(x => x.n > 1), from = Math.min(...parted.map(x => x.split - 1)) - .75, to = Math.max(...parted.map(x => x.join)) + .75;
  const step = width / (to - from), unit = height / some.reduce((s, x) => s + x.room, 0); let y = 0;
  return <svg className="cover-art" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">{some.map(({ w, g, room }) => { const xs = g.rows.map((_, k) => (k - from) * step), amp = unit * room / 2 - (marks ? 13 : 5), ys = g.offsets(g.rows, amp), at = y + unit * room / 2; y += unit * room;
    return <g key={w.id} data-field={w.domain} transform={`translate(0 ${r1(at)})`}><g className="shade">{ys.length > 1 && shade(xs, ys, Math.round(amp / 6)).map((d, k) => <path key={k} d={d} />)}</g>{ys.map((v, k) => <path key={k} d={curve(xs, v)} />)}<path className="trunk" d={g.trunk(xs)} />
      {marks && w.nodes.map(s => { const x = xs[g.row[s.id]!]!; return x > 0 && x < width && <Mark key={s.id} kind={s.type} at={[x, g.lane[s.id]! * amp]} scale={1.15} />; })}</g>; })}</svg>;
}
/** One workflow, upright, as tall as its place: the line between two numbers of a path. */
export const Strand = ({ w }: { w: Workflow }) => { const g = read(w), at = g.rows.map((_, i) => i * 100); return <svg className="strand" data-field={w.domain} viewBox={`-24 0 48 ${at.at(-1)}`} preserveAspectRatio="none" aria-hidden="true">{g.offsets(g.rows, 19).map((x, i) => <path key={i} d={curve(at, x, true)} />)}<path className="trunk" d={g.trunk(at, g.rows, true)} /></svg>; };
