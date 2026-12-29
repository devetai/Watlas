import { type Action, canComplete, itemKey, progressSummary, selectedPath, type Session, start, transition, wouldInvalidate } from "@watlas/workflow-core";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "../../../../../apps/web/src/i18n/locale";
import { pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { savedTexts } from "../../../../../apps/web/src/i18n/saved";
import { storageTexts } from "../../../../../apps/web/src/i18n/storage";
import { workspaceTexts } from "../../../../../apps/web/src/i18n/workspace";
import { progressKey } from "../../../../../apps/web/src/lib/progress";
import { content, definition, item, type Item, placesOf, type Workflow } from "../data";
import { MapKey, mapModel, RouteMap, Strip, WideMap, wayTo } from "../map";
import { nodeById } from "../route";
import { go, goOpened, here, isOpened, to, usePlace } from "../router";
import { at, demoSessions, play } from "../samples";
import { box, progress, save as store, useStore, visited } from "../store";
import { Button, ButtonLink, Check, ConfirmDialog, Dialog, Icon, IconButton, Key, Loading, Notice, Progress, Prose, Switch, useKeys } from "../ui";

const T = {
  vi: { about: "Giới thiệu và chuẩn bị", view: "Cách xem", guide: "Từng bước", map: "Sơ đồ lớn", other: (kind: string) => `Nhánh khác · ${kind}`, todo: "Việc cần làm", chosen: "Đã chọn", wait: "Bước sau tùy nhánh bạn chọn.", resumed: (n: number) => `Lần trước bạn đã xong ${n} bước. Tiếp tục từ đây.`, toList: (n: number) => n ? `Đến checklist, còn ${n} mục` : "Đến phần xác nhận", toChoice: "Đến phần chọn nhánh", choose: "Chọn một nhánh để đi tiếp.", reset: "Xóa và bắt đầu lại", change: "Đổi lựa chọn", replace: "Dùng bản đã lưu", put: "Thay bản đã lưu", drop: "Bỏ phần này", keys: ["bước sau", "bước trước", "đánh dấu"], on: "Bật phím tắt", off: "Tắt phím tắt", lost: "Không có workflow này", next: "Tiếp theo trong lộ trình", back: "Đang xem lại", which: "Chọn bản muốn giữ", unsaved: "Tiến độ chưa được lưu.", hint: "Chọn một bước để đọc trước. Tiến độ không đổi." },
  en: { about: "Overview and preparation", view: "View", guide: "Step by step", map: "Large map", other: (kind: string) => `Another branch · ${kind}`, todo: "What to do", chosen: "Chosen", wait: "The next step depends on your choice.", resumed: (n: number) => `Last time you finished ${n} ${n === 1 ? "step" : "steps"}. Continue from here.`, toList: (n: number) => n ? `Go to the checklist, ${n} left` : "Go to the confirmation", toChoice: "Go to the choice", choose: "Choose a branch to go on.", reset: "Delete and start over", change: "Change my choice", replace: "Use the saved copy", put: "Replace the saved copy", drop: "Discard this work", keys: ["next step", "previous step", "check off"], on: "Turn on shortcuts", off: "Turn off shortcuts", lost: "There is no such workflow", next: "Next on this path", back: "Looking back", which: "Choose the copy to keep", unsaved: "Your progress is not saved.", hint: "Pick a step to read ahead. Your progress does not change." },
};

/* ---------- session: the rules of useSession.ts over the store of the mockup. In a demo state that store is a shelf in memory ---------- */
type Warning = "stored" | "blocked" | "notSaved" | "otherCopy" | "deletedCopy";
type Work = { session: Session | null; reset?: boolean; warning?: Warning; notice?: "updated" | "conflict" | "kept" | "resumed"; unsaved?: boolean; diverged?: "changed" | "deleted" };
/** What a demo adds to its session (src/samples.ts): a message, or a step to look at. */
const EXTRA: Record<string, (w: Workflow, s: Session) => Partial<Work> & { view?: string }> = {
  resume: () => ({ notice: "resumed" }), unavailable: () => ({ warning: "blocked", unsaved: true }), unsaved: () => ({ warning: "notSaved", unsaved: true }), conflict: () => ({ warning: "otherCopy", unsaved: true, diverged: "changed" }),
  preview: (w, s) => { const path = selectedPath(w, s.decisions); return { view: path[path.indexOf(s.activeNodeId) + 1] }; }, "changed-choice": w => ({ view: w.nodes.find(n => n.type === "decision")?.id }),
};
function useWork(w: Workflow, l: Locale, demo: string | null, onOther: () => void) {
  const version = useStore(), sample = demo !== null && demo in demoSessions, stored = () => box.getItem(progressKey(w.id)), seen = useRef(stored());
  const fromStore = (notice?: Work["notice"]): Work => { const r = progress(w, l); return { session: r.session, reset: r.requiresReset, warning: r.warning ? "stored" : undefined, notice }; };
  const [work, setWork] = useState<Work>(() => { const r = fromStore(), s = r.session; if (sample) return s ? { ...r, ...EXTRA[demo]?.(w, s) } : r; return s?.status === "in-progress" && s.completedNodeIds.length ? { ...r, notice: "resumed" } : r; });
  const load = (notice?: Work["notice"]) => { seen.current = stored(); setWork(fromStore(notice)); }, other = (raw: string | null): Partial<Work> => raw === null ? { warning: "deletedCopy", diverged: "deleted" } : { warning: "otherCopy", diverged: "changed" };
  // Another tab wrote: show its copy, unless work here is not saved yet.
  useEffect(() => { const raw = stored(); if (raw === seen.current) return; if (work.unsaved) setWork(x => ({ ...x, ...other(raw) })); else { load("updated"); onOther(); } }, [version]);
  /** False when newer progress of another tab was shown instead. */
  const save = (session: Session, notice?: Work["notice"], force = false): boolean => {
    if (sample && work.warning === "blocked") { setWork(x => ({ ...x, session })); return true; }
    const raw = stored();
    if (!force && raw !== seen.current) { if (work.unsaved) { setWork(x => ({ ...x, session, ...other(raw) })); return true; } load("conflict"); return false; }
    const error = store(w, session); if (!error) { seen.current = stored(); visited(w.id); }
    setWork({ session, notice: error ? undefined : notice, warning: error ? "notSaved" : undefined, unsaved: !!error }); return true;
  };
  return { ...work, save, keepMine: () => { if (work.session) save(work.session, "kept", true); }, useStored: () => { if (sample) store(w, play(w, at(w, "checkpoint"))); load(sample ? "updated" : undefined); } };
}

const useMedia = (q: string) => { const [on, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]); return on; };
type Question = { text: string; yes: string; act: () => void };

export default function Workspace() {
  const { locale: l, parts: [, id = ""], query } = usePlace(), w = definition(l, id);
  return w ? <Desk key={`${id} ${query.get("demo")}`} l={l} w={w} /> : <div className="wrap workflow-lost"><h1>{T[l].lost}</h1><ButtonLink href={to(l, "explore")}>{pageTexts[l].saved.explore}</ButtonLink></div>;
}

function Desk({ l, w }: { l: Locale; w: Workflow }) {
  const place = usePlace(), demo = place.query.get("demo"), t = workspaceTexts[l], x = T[l], facts = item(l, w.id)!;
  const { session, reset, warning, notice, unsaved, diverged, save, keepMine, useStored } = useWork(w, l, demo, () => open(null));
  const [failed, setFailed] = useState(demo === "error"), [ask, setAsk] = useState<Question | null>(null), mapOpen = place.query.has("map"), [near, setNear] = useState(false), [asked, setAsked] = useState("");
  const wide = useMedia("(min-width: 75rem)"), roomy = useMedia("(min-width: 80rem)"), phone = useMedia("(max-width: 47.99rem)"), heading = useRef<HTMLHeadingElement>(null), todo = useRef<HTMLElement>(null), loading = demo === "loading";
  const [keys, setKeys] = useKeys(), m = useMemo(() => mapModel(w, session), [w, session]), now = session?.activeNodeId ?? w.entryNode;
  // The step on screen stands in the address, so that a change of language, Back and a shared link keep it.
  const sampled = useMemo(() => demo && session ? EXTRA[demo]?.(w, session).view : undefined, [demo, w]), [moved, setMoved] = useState(false), wanted = place.query.get("step") ?? (moved ? undefined : sampled);
  const view = wanted && w.nodes.some(n => n.id === wanted) ? wanted : now, node = nodeById(w, view), preview = view !== now, finished = session?.status === "completed", ways = m.g.ways.length, large = roomy && ways <= 3 && (place.query.get("view") ?? (demo === "branches" ? "map" : "")) === "map";
  /** The map over a small screen is an entry too: Back closes it. The step picked there takes its place. */
  const openMap = () => { const p = here(), q = new URLSearchParams(p.query); q.set("map", "open"); goOpened(to(l, p.path, q)); }, closeMap = () => { if (!here().query.has("map")) return; if (isOpened()) history.back(); else setQuery("map", null); };
  const setQuery = (name: string, value: string | null, entry = false) => { const p = here(), q = new URLSearchParams(p.query), map = q.has("map"); q.delete("map"); if (value) q.set(name, value); else q.delete(name); go(to(l, p.path, q), !entry || map || q.toString() === p.query.toString()); };
  const open = (step: string | null, entry = false) => { setMoved(true); setQuery("step", step && step !== now ? step : null, entry); };
  const focusStep = () => requestAnimationFrame(() => { const h = heading.current; if (!h) return; const r = h.getBoundingClientRect(); h.focus({ preventScroll: true }); if (r.top < 8 || r.bottom > innerHeight * .75) h.scrollIntoView({ block: "start" }); });
  /** A step the reader picks is an entry of its own, so Back returns to the step before. Work with the engine changes the entry in place: Back never touches progress. */
  const show = (step: string | null) => { open(step, true); focusStep(); };
  const travelled = useRef(false);
  useEffect(() => { const f = () => { travelled.current = true; setTimeout(() => { travelled.current = false; }, 200); }; addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  useEffect(() => { if (travelled.current) focusStep(); }, [view]);

  const sum = session && progressSummary(w, session), done = !!session?.completedNodeIds.includes(view), path = wayTo(m, view), i = path.indexOf(view), waits = node.type === "decision" && !session?.decisions[view];
  const visible = (step?: string) => { if (!step) return; const { type } = nodeById(w, step); return type === "start" ? (session ? undefined : step) : type === "end" ? (finished ? step : undefined) : step; };
  const before = visible(path[i - 1]), after = waits ? undefined : visible(path[i + 1]);
  const required = node.checklist?.filter(c => c.required) ?? [], missing = required.filter(c => session?.checklist[itemKey(view, c.id)] !== true).length, ready = !!session && canComplete(w, session, view);
  const gate = node.type === "checkpoint" ? (required.length ? t.gateCheckpoint(missing) : t.gateConfirm) : t.gate(missing), next = placesOf(l, w.id).map(({ path: p, at: k }) => p.workflowIds[k + 1]).find(Boolean), nextItem = next ? item(l, next) : undefined, related = facts.relatedIds.map(r => item(l, r)).filter(r => !!r && r.id !== next).slice(0, 3) as Item[];
  const mine = session && !preview, kind = t.kinds[node.type];

  const dispatch = (action: Action) => {
    if (!session) return; let result: Session;
    try { result = transition(w, session, action); } catch { setFailed(true); return; }
    setFailed(false); const saved = save(result); open(null); if (action.type === "choose" || action.type === "complete") setAsked(""); if (!saved || action.type === "choose" || action.type === "complete") focusStep();
  };
  const choose = (optionId: string) => {
    if (!session || session.decisions[view] === optionId) return; const act = () => dispatch({ type: "choose", nodeId: view, optionId });
    if (!wouldInvalidate(w, session, view, optionId)) return act();
    setAsk({ text: t.confirmBranch(node.options?.find(o => o.id === optionId)?.label, session.completedNodeIds.length - session.completedNodeIds.indexOf(view) - 1, finished), yes: x.change, act });
  };
  useEffect(() => { if (demo === "changed-choice" && session) choose(node.options?.find(o => o.id !== session.decisions[view])?.id ?? ""); }, []);
  const begin = () => { const act = () => { setFailed(false); save(start(w), undefined, true); open(null); focusStep(); }; if (reset) setAsk({ text: t.confirmReset, yes: x.reset, act }); else if (session) setAsk({ text: t.confirmRestart(finished), yes: x.reset, act }); else act(); };
  const complete = () => { if (ready) dispatch({ type: "complete", nodeId: view }); else setAsked(view); };

  // Single keys, never while typing or with a modifier. They can be switched off (WCAG 2.1.4).
  const press = useRef((_: KeyboardEvent) => {}); press.current = e => {
    if (!keys || document.querySelector("dialog[open]") || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || (e.target as HTMLElement).closest?.("input:not([type=checkbox]), textarea, select")) return;
    const k = e.key.toLowerCase(), boxes = [...todo.current?.querySelectorAll<HTMLInputElement>("input:enabled") ?? []];
    if (k === "j" && after) show(after); else if (k === "k" && before) show(before); else if (k === "x" && boxes.length) { const el = boxes.find(b => b === document.activeElement) ?? boxes.find(b => !b.checked) ?? boxes.at(-1); el?.focus(); el?.click(); } else return; e.preventDefault();
  };
  useEffect(() => { const f = (e: KeyboardEvent) => press.current(e); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  useEffect(() => { const el = todo.current; if (!phone || !el) return; const see = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "0px 0px -96px" }); see.observe(el); return () => see.disconnect(); }, [phone, view, session?.activeNodeId]);
  useEffect(() => { document.documentElement.style.setProperty("--dock", phone && !near ? (unsaved ? "6.5rem" : "4.5rem") : "0px"); return () => { document.documentElement.style.removeProperty("--dock"); }; }, [phone, near, unsaved]);

  const warningText = warning === "stored" ? (demo ? storageTexts[l].damaged : progress(w, l).warning ?? storageTexts[l].damaged) : warning === "notSaved" ? storageTexts[l].notSaved : warning && t[warning];
  const count = loading ? t.preparing : sum ? (sum.total === null ? `${t.done(sum.completed)}. ${t.range(sum.range)}` : t.progress(sum.completed, sum.total)) : t.notStarted, size = sum?.range ?? (n => [Math.min(...n), Math.max(...n)] as const)(m.g.ways.map(way => way.length - 2));
  const gauge = <Progress label={t.progressBar} text={loading ? "" : count} field={w.domain} states={loading ? [] : Array.from({ length: size[1] }, (_, k) => k < (sum?.completed ?? 0) ? "done" : session && !finished && k === sum?.completed ? "active" : k >= size[0] ? "maybe" : "open")} />;
  const map = <RouteMap l={l} w={w} session={session} view={view} onOpen={show} />;
  const unsavedBox = <div role="status">{unsaved && <Notice kind="warning" actions={warning === "blocked" ? undefined : diverged ? <>
    <Button look="text" onClick={() => setAsk({ text: diverged === "deleted" ? t.confirmDiscard : t.confirmUseStored, yes: diverged === "deleted" ? x.drop : x.replace, act: () => { useStored(); show(null); } })}>{diverged === "deleted" ? t.discard : t.useStored}</Button>
    <Button look="text" onClick={() => { const act = () => { keepMine(); show(null); }; if (diverged === "deleted") act(); else setAsk({ text: t.confirmKeep, yes: x.put, act }); }}>{t.keep}</Button></> : <Button look="text" icon="reset" onClick={() => { keepMine(); show(null); }}>{t.retrySave}</Button>}>{warningText}</Notice>}</div>;

  const blocks = content(l, w.id, view), list = (rows: string[]) => <ul>{rows.map(o => <li key={o}>{o}</li>)}</ul>;
  const chosen = w.nodes.flatMap(n => { const o = n.options?.find(o => o.id === session?.decisions[n.id]); return o ? [`${n.label} ${o.label}`] : []; });
  const step = <article className="workspace-step">
    {preview && <div className="workspace-preview"><p><strong>{done ? x.back : t.preview}.</strong> {done ? (node.type === "decision" ? t.canChange : t.completedStep) : t.previewOnly}</p><Button look="text" icon="back" onClick={() => show(null)}>{finished ? t.backToResult : session ? t.backToStep : t.backToStart}</Button></div>}
    <header><h2 ref={heading} tabIndex={-1} lang={kind ? facts.lang : undefined}>{node.type === "end" ? (finished && !preview ? t.finished : t.end) : node.type === "start" ? (loading ? t.preparing : t.start) : node.label}</h2>{kind && <p>{m.state(view) === "skipped" ? x.other(kind) : t.step(i, kind)}</p>}</header>
    {loading ? <Loading n={7}>{""}</Loading> : <>
      {node.type === "start" && <div className="prose"><p lang={facts.lang}>{facts.summary}</p><p>{t.intro}</p></div>}
      {node.type === "end" && <div className="prose">{finished && !preview ? <><p>{t.finishedNote(session!.completedNodeIds.length)}</p><h3>{t.outputs}</h3>{list(facts.outputs)}{chosen.length > 0 && <><h3>{t.choices}</h3>{list(chosen)}</>}</> : <><h3>{pageTexts[l].workflow.outputs}</h3>{list(facts.outputs)}</>}</div>}
      {kind && blocks && (<Prose l={l} blocks={blocks} lang={facts.lang} />)}
      {(before || after || (waits && session)) && <nav className="workspace-turn" aria-label={t.steps}>
        {before ? <button type="button" onClick={() => show(before)}><Icon name="back" /><span>{t.previous}</span><b lang={facts.lang}>{nodeById(w, before).label}</b></button> : <span />}
        {after ? <button type="button" className="on" onClick={() => show(after)}><Icon name="next" /><span>{mine || !session ? t.readAhead : t.next}</span><b lang={facts.lang}>{nodeById(w, after).label}</b></button> : waits && session && <p>{x.wait}</p>}</nav>}</>}
  </article>;

  const side = <section className="workspace-todo" ref={todo} aria-label={x.todo} tabIndex={-1}>
    {!loading && <>
      {node.type === "decision" && <div className="workspace-choices" role="group" aria-labelledby="branch"><h3 id="branch">{t.branch}</h3>{node.options.map(o => { const to = nodeById(w, w.edges.find(e => e.source === view && e.option === o.id)!.target), on = session?.decisions[view] === o.id, locked = !session || (preview && !done);
        return <button type="button" key={o.id} aria-pressed={on} aria-disabled={locked || undefined} aria-describedby={`to-${o.id}`} onClick={() => { if (!locked) choose(o.id); }} lang={facts.lang}><strong>{o.label}</strong><small id={`to-${o.id}`}>{t.leadsTo(to.label)}</small>{on ? <span className="workspace-chosen"><Icon name="check" />{x.chosen}</span> : !locked && <Icon name="next" />}</button>; })}</div>}
      {(!!node.checklist?.length || node.type === "checkpoint") && <fieldset className="checklist" disabled={!mine}><legend>{node.checklist?.length ? t.checklist : t.kinds.checkpoint}</legend>
        {node.checklist?.map(c => { const on = session?.checklist[itemKey(view, c.id)] === true; return <Check key={c.id} label={c.label} note={c.required ? t.required : undefined} checked={on} missing={asked === view && c.required && !on} onChange={e => dispatch({ type: "toggle", nodeId: view, itemId: c.id, checked: e.target.checked })} />; })}
        {node.type === "checkpoint" && <Check label={t.confirmResult} note={t.required} checked={session?.checkpoints[view] === true} missing={asked === view && session?.checkpoints[view] !== true} onChange={e => dispatch({ type: "confirm", nodeId: view, checked: e.target.checked })} />}</fieldset>}
      {mine && (node.type === "action" || node.type === "checkpoint") && <><Button className="workspace-do" aria-disabled={!ready} aria-describedby="gate" onClick={complete}>{t.complete}</Button><p id="gate" className={ready ? "said" : "workspace-gate"} role="status">{ready ? t.ready : gate}</p></>}
      {mine && node.type === "decision" && <p className="workspace-gate">{x.choose}</p>}
      {!session && <><Button className="workspace-do" iconEnd={reset ? undefined : "next"} onClick={begin}>{reset ? t.resetProgress : t.start}</Button>{!reset && <p className="workspace-gate">{t.startHint}</p>}</>}
      {finished && !preview && <div className="workspace-after">{nextItem && <><h3>{x.next}</h3><p className="workspace-next" lang={nextItem.lang}>{nextItem.title}</p><ButtonLink className="workspace-do" iconEnd="next" href={to(l, `workflows/${nextItem.id}`)}>{savedTexts[l].openWorkflow}</ButtonLink></>}{related.length > 0 && <><h3 id="related">{t.related}</h3><ul>{related.map(r => <li key={r.id}><a href={to(l, `workflows/${r.id}`)} lang={r.lang}>{r.title}</a></li>)}</ul></>}<ul><li><a href={to(l, "my-workflows")}>{t.saved}</a></li><li><a href={to(l, "explore")}>{t.explore}</a></li></ul></div>}
      {unsavedBox}</>}
  </section>;
  const extra = !loading && <div className="workspace-extra">{node.type !== "end" && <section><h2>{pageTexts[l].workflow.outputs}</h2><div className="workflow-dash" lang={facts.lang}>{list(facts.outputs)}</div></section>}
    {<p className="workspace-keys">{keys && ["J", "K", "X"].map((k, n) => <span key={k}><Key>{k}</Key> {x.keys[n]}</span>)}<Button look="text" aria-pressed={keys} onClick={() => setKeys(!keys)}>{keys ? x.off : x.on}</Button></p>}</div>;

  const answer = () => { const el = todo.current?.querySelector<HTMLElement>(".notice button"); el?.scrollIntoView({ block: "center" }); el?.focus({ preventScroll: true }); };
  const dock = diverged ? { text: x.which, act: answer } : warning === "notSaved" ? { text: t.retrySave, act: () => { keepMine(); show(null); } } : !session ? { text: reset ? t.resetProgress : t.start, act: begin } : preview ? { text: finished ? t.backToResult : t.backToStep, act: () => show(null) } : finished ? null : ready ? { text: t.complete, act: complete } : { text: node.type === "decision" ? x.toChoice : x.toList(missing), act: () => { todo.current?.scrollIntoView({ block: "start" }); (todo.current?.querySelector<HTMLElement>("input:not(:checked), .workspace-choices button") ?? todo.current)?.focus({ preventScroll: true }); } };
  return <div className="workspace" data-field={w.domain}>
    <div className="wrap">
      <header className="workspace-head"><h1 lang={facts.lang}>{w.title}</h1>
        <div className="workspace-tools"><ButtonLink look="text" href={to(l, `workflows/${w.id}`, demo ? { demo } : {})}>{x.about}</ButtonLink>{session && <Button look="text" icon="reset" onClick={begin}>{t.reset}</Button>}{roomy && ways <= 3 && <Switch label={x.view} value={large ? "map" : "guide"} options={[{ id: "guide", label: x.guide }, { id: "map", label: x.map }]} onChange={v => setQuery("view", v)} />}</div>{gauge}</header>
      <div role="status" className="workspace-said">{notice && <Notice kind={notice === "conflict" || notice === "updated" ? "warning" : "info"}>{notice === "resumed" ? x.resumed(session?.completedNodeIds.length ?? 0) : t[notice]}</Notice>}{warning && !unsaved && <Notice kind="warning">{warningText}</Notice>}</div>
      {failed && <Notice kind="error">{t.failed}</Notice>}
      {!wide && !loading && <button type="button" className="workspace-strip" aria-haspopup="dialog" onClick={openMap}><Strip w={w} session={session} width={phone ? 350 : 700} scale={phone ? .8 : 1} /><span className="button text"><Icon name="map" /><span>{t.openMap}</span></span></button>}
      {large && !loading && <section className="workspace-large" aria-label={t.map}><Button look="plain" className="skip" onClick={focusStep}>{t.skipMap}</Button><WideMap l={l} w={w} session={session} view={view} onOpen={show} names="all" slot={7.75} /></section>}
      <div className="workspace-body" data-view={large ? "map" : wide ? "guide" : "narrow"}>
        {wide && !large && <aside className="workspace-map" aria-label={t.map} data-map-port>{loading ? <Loading n={9}>{""}</Loading> : <><Button look="plain" className="skip" onClick={focusStep}>{t.skipMap}</Button>{map}<p>{x.hint}</p><MapKey l={l} w={w} /></>}</aside>}
        {step}<div className="workspace-side">{side}{extra}</div>
      </div>
    </div>
    {phone && !loading && dock && <div className="workspace-dock" data-near={near || undefined}>{unsaved && <p className="workspace-chosen"><Icon name="warning" />{x.unsaved}</p>}<Button onClick={dock.act}>{dock.text}</Button></div>}
    <Dialog open={mapOpen && !wide} onClose={closeMap} label={t.map} head className="workspace-dialog"><div><p className="muted">{count}. {x.hint}</p>{map}<MapKey l={l} w={w} /></div></Dialog>
    <ConfirmDialog open={!!ask} title={ask?.text ?? ""} action={ask?.yes ?? ""} onConfirm={() => ask?.act()} onClose={() => setAsk(null)} />
  </div>;
}
