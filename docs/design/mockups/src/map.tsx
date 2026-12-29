/** The workflow map: one drawing of the graph in three sizes. It shows what the engine knows and decides nothing. */
import { type Session, selectedPath } from "@watlas/workflow-core";
import type { Workflow, WorkflowEdge, WorkflowNode } from "@watlas/contracts";
import { useEffect, useMemo, useRef } from "react";
import { workspaceTexts } from "../../../../apps/web/src/i18n/workspace";
import type { Locale } from "./data";
import { Mark, StepSign, type StepState } from "./drawings";
import "./styles/map.css";
import { curve, nodeById, optionInto, r1, read, shade } from "./route";

const T = {
  vi: { map: "Sơ đồ các bước và nhánh", start: "Bắt đầu", end: "Kết thúc", here: "bạn đang ở đây", begin: "bắt đầu từ đây", done: "đã xong", skipped: "không đi", branch: (n: string) => `nhánh “${n}”`, straight: (to: string) => `đi thẳng đến “${to}”`, viewed: "đang xem", way: "Đường", ways: { done: "đã đi", next: "đoạn kế tiếp", ahead: "còn ở phía trước", other: "nhánh không chọn" }, key: "Cách đọc sơ đồ" },
  en: { map: "Map of steps and branches", start: "Start", end: "End", here: "you are here", begin: "begin here", done: "done", skipped: "not taken", branch: (n: string) => `branch “${n}”`, straight: (to: string) => `goes straight to “${to}”`, viewed: "on screen", way: "Line", ways: { done: "walked", next: "the next piece", ahead: "still ahead", other: "branch not chosen" }, key: "How to read the map" },
};
export const mapTexts = T;
export type LineState = "done" | "next" | "ahead" | "alternative" | "unavailable";
/** A line of the map without a step: a branch that leads straight to where another one arrives too. */
type Pass = { option: string; decision: string; target: string; lane: number };
export type Stop = { node: WorkflowNode; pass?: undefined } | { node?: undefined; pass: Pass };

export type MapModel = ReturnType<typeof mapModel>;
/** Reads graph and session once for every drawing. `still`: a picture of the graph, without "begin here" before a session.
 *  Same rules as packages/diagram/src/model.ts, plus `walked` and `next`. */
export function mapModel(w: Workflow, session: Session | null, still = false) {
  const g = read(w), chosen = session?.decisions ?? {}, finished = session?.status === "completed";
  const ways: WorkflowEdge[][] = [];
  (function walk(id: string, seen: WorkflowEdge[]) { const next = w.edges.filter(e => e.source === id); if (next.length) for (const e of next) walk(e.target, [...seen, e]); else ways.push(seen); })(w.entryNode, []);
  const possible = ways.map(way => way.every(e => !e.option || !chosen[e.source] || chosen[e.source] === e.option));
  const done = new Set(session?.completedNodeIds); if (session) done.add(w.entryNode); if (finished) done.add(session.activeNodeId);
  const active = finished ? undefined : session?.activeNodeId, reachable = new Set(ways.flatMap((way, i) => possible[i] ? [w.entryNode, ...way.map(e => e.target)] : [])), alive = new Set(ways.flatMap((way, i) => possible[i] ? way.map(e => e.id) : []));
  const state = (id: string): StepState => done.has(id) ? "done" : id === active ? "active" : reachable.has(id) ? "open" : "skipped";
  const line = (e: WorkflowEdge): LineState => !alive.has(e.id) ? done.has(e.source) && e.option ? "alternative" : "unavailable" : done.has(e.source) && (done.has(e.target) || e.target === active) ? "done" : e.source === (active ?? (session || still ? "" : w.entryNode)) ? "next" : "ahead";
  const passes: Pass[] = w.edges.filter(e => e.option && w.edges.filter(x => x.target === e.target).length > 1).map(e => {
    const from = nodeById(w, e.source), i = ways.findIndex(way => way.includes(e));
    return { option: from.type === "decision" ? from.options.find(o => o.id === e.option)!.label : "", decision: e.source, target: e.target, lane: ways.length > 1 ? -1 + 2 * i / (ways.length - 1) : 0 };
  });
  return { w, g, ways, possible, state, line, alive, passes, active, session, ready: !session && !still };
}

type Piece = { k: number; state: LineState; from: number; to: number };
/** Pieces of line between neighboring places. A shared piece is drawn once when walked or next, and as a bundle while ways are still open. */
export function pieces(m: MapModel, places: string[][], amp: number, gap: number) {
  const { g, ways, possible, alive } = m, open = possible.filter(Boolean).length, ys = g.offsets(places, amp, open > 1 ? gap : 0), at: Record<string, number> = {}, out: Piece[] = [], drawn = new Set<string>();
  places.forEach((ids, k) => { for (const id of ids) at[id] = k; });
  ways.forEach((way, i) => { for (const e of way) {
    const state = m.line(e), one = state === "done" || state === "next", both = g.shared(e.source) && g.shared(e.target), straight = both && one && !e.option;
    if ((!possible[i] && alive.has(e.id)) || ((one || !possible[i]) && drawn.has(e.id))) continue;
    drawn.add(e.id);
    for (let k = at[e.source]! + 1; k <= at[e.target]!; k++) out.push({ k, state, from: straight ? 0 : ys[i]![k - 1]!, to: straight ? 0 : ys[i]![k]! });
  } });
  const order: LineState[] = ["unavailable", "alternative", "ahead", "next", "done"];
  // Shading between ways that are both still open. It carries no data.
  const tone = (k: number) => { const live = ys.filter((_, i) => possible[i]); return live.length > 1 && live.some((y, i) => i && Math.abs(y[k]! - live[i - 1]![k]!) + Math.abs(y[k - 1]! - live[i - 1]![k - 1]!) > gap * 3) ? live.map(y => [y[k - 1]!, y[k]!]) : []; };
  return { list: out.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state)), tone };
}
const Way = ({ p, d }: { p: Piece; d: string }) => <path className="wm-way" data-state={p.state} d={d} />;

/** Words under a name. The same words are read by a screen reader. */
function words(m: MapModel, l: Locale, id: string) {
  const t = T[l], s = m.state(id), option = optionInto(m.w, id), here = s === "active" ? t.here : m.ready && id === m.w.entryNode ? t.begin : s === "done" ? t.done : s === "skipped" ? t.skipped : "";
  return { here: s === "active" || (m.ready && id === m.w.entryNode), word: here, branch: option && !m.passes.some(p => p.target === id) ? t.branch(option) : "" };
}
export const kindName = (l: Locale, kind: WorkflowNode["type"]) => kind === "start" ? T[l].start : kind === "end" ? T[l].end : workspaceTexts[l].kinds[kind]!;

/** Order of the upright map: by rank, the branches of one rank one under another. */
export function stops(m: MapModel): Stop[] {
  const { g, w } = m, all = [...w.nodes.map(node => ({ stop: { node } as Stop, row: g.row[node.id]!, lane: g.lane[node.id]! })), ...m.passes.map(pass => ({ stop: { pass } as Stop, row: g.row[pass.decision]! + 1, lane: pass.lane - .001 }))];
  return all.sort((a, b) => a.row - b.row || a.lane - b.lane).map(x => x.stop);
}

type Open = { view?: string; onOpen: (id: string) => void };
/** Upright map with typeset names. Every step is a button; a row is as high as its text, and the line follows. */
export function RouteMap({ l, w, session, view, onOpen, className = "" }: Open & { l: Locale; w: Workflow; session: Session | null; className?: string }) {
  const m = useMemo(() => mapModel(w, session), [w, session]), t = T[l], list = stops(m), places = list.map(s => s.node ? [s.node.id] : []), AMP = 34;
  const { list: lines, tone } = pieces(m, places, AMP, 4), box = useRef<HTMLOListElement>(null), current = view ?? m.active;
  // A long map scrolls inside its column: bring the step on screen into view there, without moving the page.
  useEffect(() => { const el = box.current?.querySelector<HTMLElement>(`[data-id="${current}"]`), port = box.current?.closest<HTMLElement>("[data-map-port]"); if (!el || !port) return; const a = el.getBoundingClientRect(), b = port.getBoundingClientRect(); if (a.top < b.top + 40 || a.bottom > b.bottom - 40) port.scrollTop += a.top - b.top - b.height / 3; }, [current, session]);
  return <ol className={`wm ${className}`} data-field={w.domain} aria-label={t.map} ref={box}>{list.map((stop, i) => {
    const lane = stop.node ? m.g.lane[stop.node.id]! : stop.pass.lane, x = r1(lane * AMP), dead = stop.pass ? !m.alive.has(w.edges.find(e => e.source === stop.pass.decision && e.target === stop.pass.target)!.id) : m.state(stop.node.id) === "skipped", part = stop.pass || !m.g.shared(stop.node.id);
    const track = <>
      {i < list.length - 1 && <svg className="wm-lines" viewBox="-48 0 96 100" preserveAspectRatio="none" aria-hidden="true">{tone(i + 1).length > 0 && <g className="wm-shade">{shade([0, 100], tone(i + 1), 6, true).map((d, k) => <path key={k} d={d} />)}</g>}{lines.filter(p => p.k === i + 1).map((p, k) => <Way key={k} p={p} d={curve([0, 100], [p.from, p.to], true)} />)}</svg>}
      <svg className="wm-mark" viewBox="-48 -14 96 28" aria-hidden="true">{part && <path className="wm-lead" d={`M${x + (stop.pass ? 3 : 14)} 0H46`} />}{stop.node ? <><Mark kind={stop.node.type} state={m.state(stop.node.id)} at={[x, 0]} />{m.ready && stop.node.id === w.entryNode && <circle className="wm-begin" r="11.5" />}</> : <circle className="wm-pass" data-dead={dead || undefined} cx={x} r="2.6" />}</svg></>;
    if (stop.pass) return <li key={`pass-${stop.pass.option}`} data-pass data-state={dead ? "skipped" : "open"}>{track}<p><em>{t.branch(stop.pass.option)}</em><small>{dead ? `${t.skipped} · ` : ""}{t.straight(nodeById(w, stop.pass.target).label)}</small></p></li>;
    const n = stop.node, note = words(m, l, n.id);
    return <li key={n.id} data-state={m.state(n.id)}>{track}<button type="button" data-id={n.id} aria-current={n.id === m.active ? "step" : undefined} aria-pressed={n.id === view} onClick={() => onOpen(n.id)}><span className="wm-name">{n.label}</span><span className="said">, {kindName(l, n.type)}</span>{(note.word || note.branch) && <><span className="said">, </span><small>{note.word && <span data-here={note.here || undefined}>{note.word}</span>}{note.word && note.branch && " · "}{note.branch}</small></>}</button></li>;
  })}</ol>;
}

/** The route lying down, without names: state at a glance. Hidden from screen readers, because words beside it say the same. */
export function Strip({ w, session, width = 350, scale = .8, still }: { still?: boolean; w: Workflow; session: Session | null; width?: number; scale?: number }) {
  const m = useMemo(() => mapModel(w, session, still), [w, session, still]), { g } = m, amp = Math.max(9 * (g.ways.length - 1), 0), h = Math.max(amp + 12, 14), xs = g.rows.map((_, i) => r1(13 + i * (width - 26) / (g.rows.length - 1))), { list, tone } = pieces(m, g.rows, amp, 3);
  return <svg className="strip wm-strip" data-field={w.domain} viewBox={`0 ${-h} ${width} ${h * 2}`} aria-hidden="true">
    {xs.slice(1).map((_, i) => tone(i + 1).length > 0 && <g className="wm-shade" key={i}>{shade([xs[i]!, xs[i + 1]!], tone(i + 1), 3).map((d, k) => <path key={k} d={d} />)}</g>)}
    {list.map((p, i) => <Way key={i} p={p} d={curve([xs[p.k - 1]!, xs[p.k]!], [p.from, p.to])} />)}
    {w.nodes.map(n => <Mark key={n.id} kind={n.type} state={m.state(n.id)} at={[xs[g.row[n.id]!]!, g.lane[n.id]! * amp]} scale={scale} />)}
    {m.ready && <circle className="wm-begin" cx={xs[0]} r={11 * scale} />}</svg>;
}

/** The route across the page. `names`: every step (the large map), the choice and its branches (preview), or only where the reader is. */
export function WideMap({ l, w, session, view, onOpen, names, slot, label }: Partial<Open> & { l: Locale; w: Workflow; session: Session | null; names: "all" | "choice" | "here"; slot: number; label?: string }) {
  const m = useMemo(() => mapModel(w, session, names === "choice"), [w, session, names]), { g } = m, t = T[l], n = g.ways.length, all = names === "all" || (names === "choice" && n === 1), last = g.rows.length - 1;
  const apart = g.rows.map(ids => !ids.some(g.shared)), weight = g.rows.map((_, i) => apart[i] ? (names === "here" ? 1.2 : apart[i - 1] ? 1.5 : names === "choice" ? 3.6 : 2.3) : i === 0 ? .8 : i === last ? 1.05 : apart[i + 1] || apart[i - 1] ? 1.15 : 1), sum = weight.reduce((a, b) => a + b, 0);
  const xs = weight.map((x, i) => r1(1000 * (weight.slice(0, i).reduce((a, b) => a + b, 0) + x / 2) / sum)), amp = (n - 1) / 2 * slot * 16, high = Math.max(amp, 8) + 8, { list, tone } = pieces(m, g.rows, amp, 4);
  /** Names of the outer ways stand outside the opening; those between stand on the color of the ground. */
  const side = (lane: number, id?: string) => n < 2 || (id && g.shared(id)) ? undefined : lane <= -.99 ? "over" : lane >= .99 ? "under" : "inside";
  const place = (row: number, lane: number) => ({ left: `${xs[row]! / 10}%`, top: `calc(50% + ${r1(lane * amp / 16)}rem)`, width: `${r1(100 * weight[row]! / sum)}%` });
  const option = (id: string) => m.passes.some(p => p.target === id) ? undefined : optionInto(w, id);
  return <div className="wm-wide" data-names={all ? "all" : names} data-field={w.domain}>
    <div className="wm-wide-in" style={{ height: `${(high * 2) / 16}rem` }} {...(onOpen ? {} : { role: "img", "aria-label": label })}>
      <svg viewBox={`0 ${-high} 1000 ${high * 2}`} preserveAspectRatio="none" aria-hidden="true">
        {xs.slice(1).map((_, i) => tone(i + 1).length > 0 && <g className="wm-shade" key={i}>{shade([xs[i]!, xs[i + 1]!], tone(i + 1), 13).map((d, k) => <path key={k} d={d} />)}</g>)}
        {list.map((p, i) => <Way key={i} p={p} d={curve([xs[p.k - 1]!, xs[p.k]!], [p.from, p.to])} />)}</svg>
      {(() => { const items = w.nodes.map(node => { const row = g.row[node.id]!, s = m.state(node.id), note = words(m, l, node.id), title = option(node.id), named = all || (names === "choice" && node.type === "decision");
        const inside = <><StepSign kind={node.type} state={s} />{m.ready && names === "all" && node.id === w.entryNode && <i className="wm-ring" />}{title && names !== "here" && <em><span>{title}</span></em>}{named && <b><span>{node.label}</span></b>}{names === "all" && note.here && <small data-here>{note.word}</small>}{names === "here" && s === "active" && <small data-here>{t.here}</small>}</>;
        const style = place(row, g.lane[node.id]!);
        return onOpen ? <li key={node.id} style={style} data-state={s} data-kind={node.type} data-side={side(g.lane[node.id]!, node.id)} data-join={apart[row - 1] && !apart[row] ? (row === last ? "end" : "") : undefined} data-meet={(!g.shared(node.id) && w.edges.filter(e => e.target === node.id).length > 1) || undefined} data-leave={apart[row] && apart[row - 1] && !apart[row + 1] || undefined}><button type="button" data-id={node.id} aria-current={s === "active" ? "step" : undefined} aria-pressed={view === node.id} onClick={() => onOpen(node.id)}>{inside}<span className="said">, {kindName(l, node.type)}{[note.here ? "" : note.word, note.branch].filter(Boolean).map(x => `, ${x}`)}</span></button></li> : <div key={node.id} className="wm-stop" style={style} data-state={s} data-kind={node.type} data-side={side(g.lane[node.id]!, node.id)}>{inside}</div>; });
        const passes = names === "here" ? [] : m.passes.map(p => { const inside = <em><span>{p.option}</span></em>, style = place(g.row[p.decision]! + 1, p.lane); return onOpen ? <li key={p.option} className="wm-by" style={style} data-side={side(p.lane)}>{inside}<span className="said">, {t.straight(nodeById(w, p.target).label)}</span></li> : <div key={p.option} className="wm-stop wm-by" style={style} data-side={side(p.lane)}>{inside}</div>; });
        return onOpen ? <ol aria-label={t.map}>{items}{passes}</ol> : <>{items}{passes}</>; })()}
    </div></div>;
}

/** Shapes and lines in words, closed at first. */
export const MapKey = ({ l, w }: { l: Locale; w: Workflow }) => { const t = T[l];
  return <details className="wm-key" data-field={w.domain}><summary className="button text"><span>{t.key}</span></summary><ul>{(["action", "decision", "checkpoint"] as const).filter(k => w.nodes.some(n => n.type === k)).map(k => <li key={k}><StepSign kind={k} size={24} />{kindName(l, k)}</li>)}
    {(["done", "next", "ahead", "alternative"] as const).map(s => <li key={s}><svg width="24" height="10" viewBox="0 -5 24 10" aria-hidden="true"><path className="wm-way" data-state={s} d="M2 0H22" /></svg>{t.ways[s === "alternative" ? "other" : s]}</li>)}</ul></details>; };

/** Way that holds a step: the known one, else the first that is still possible. */
export function wayTo(m: MapModel, id: string): string[] {
  const known = selectedPath(m.w, m.session?.decisions ?? {}); if (known.includes(id) && nodeById(m.w, known.at(-1)!).type === "end") return known;
  const i = [...m.g.ways.keys()].filter(k => m.g.ways[k]!.includes(id)).sort((a, b) => +m.possible[b]! - +m.possible[a]!)[0]; return m.g.ways[i ?? 0]!;
}
