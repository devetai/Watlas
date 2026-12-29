import type { Session } from "@watlas/workflow-core";
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { backupTexts } from "../../../../../apps/web/src/i18n/backup";
import { formatMinutes, type Locale } from "../../../../../apps/web/src/i18n/locale";
import { pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { savedTexts } from "../../../../../apps/web/src/i18n/saved";
import { workspaceTexts } from "../../../../../apps/web/src/i18n/workspace";
import { applyImport, BackupError, createBackup, type ImportPlan, planImport } from "../../../../../apps/web/src/lib/backup";
import { bookmarksKey, readMyWorkflows, resetInvalidBookmarks, setBookmark, type WorkflowProgress } from "../../../../../apps/web/src/lib/bookmarks";
import { progressKey, readProgress, removeProgress, storedProgressIds } from "../../../../../apps/web/src/lib/progress";
import { readRecent, recentKey, sortByRecent } from "../../../../../apps/web/src/lib/recent";
import { definition, item, type Item, items, type Workflow } from "../data";
import { Strip, WideMap } from "../map";
import { nodeById } from "../route";
import { CARRIED, Jump, to, usePlace } from "../router";
import { readerEntries, type Shelf, shelf } from "../samples";
import { box, changed, useStore } from "../store";
import { Button, ButtonLink, ConfirmDialog, Empty, IconButton, Loading, Notice, steps, toast } from "../ui";

const T = {
  vi: { go: "Tiếp tục từ đây", now: "Đang ở bước", next: "Sau đó:", choice: "Chọn một nhánh để đi tiếp", end: "là xong", none: "Chưa có gì ở đây", how: "Bắt đầu một workflow rồi quay lại đây để làm tiếp.", paths: "Bộ sưu tập và lộ trình", drop: "Xóa tiến độ", resetList: "Đặt lại danh sách", replace: "Thay bằng bản trong tệp", closed: "Trình duyệt không cho phép đọc dữ liệu của trang này", closedNote: "Hãy cho phép trang lưu dữ liệu, hoặc mở trang ngoài chế độ riêng tư. Bạn vẫn làm được mọi workflow, nhưng tiến độ sẽ không được giữ.", unsave: (n: string) => `Bỏ lưu: ${n}` },
  en: { go: "Continue from here", now: "You are at", next: "Then:", choice: "Choose a branch to go on", end: "you are done", none: "Nothing here yet", how: "Start a workflow, then come back here to go on.", paths: "Collections and paths", drop: "Delete progress", resetList: "Reset the list", replace: "Replace with the file", closed: "This browser does not let the page read its data", closedNote: "Allow the site to store data, or leave private browsing. Every workflow still works, but your progress will not be kept.", unsave: (n: string) => `Remove from saved list: ${n}` },
};

/* ---------- where the data comes from: the store of the mockup (with ?demo=reader the demo reader), or a sample of this page alone ---------- */
const closed: Shelf = { getItem() { throw new Error("closed"); }, setItem() { throw new Error("closed"); }, removeItem() { throw new Error("closed"); }, key() { throw new Error("closed"); }, get length(): number { throw new Error("closed"); } };
function sample(demo: string): Shelf {
  if (demo === "unavailable") return closed; if (demo === "empty") return shelf(); if (demo !== "damaged") return shelf(readerEntries());
  return shelf([...readerEntries().filter(([k]) => k !== bookmarksKey), [progressKey("debug-reproduction"), "{\"storageVersion\":1,"], [progressKey("old-workflow"), "{}"], [bookmarksKey, "[1,2"]]);
}

type Row = WorkflowProgress<Item & { estimatedMinutes: number }> & { session: Session; w: Workflow };
type Ask = { text: string; yes: string; act: () => void };

export default function MyWorkflows() {
  const { locale: l, query } = usePlace(), demo = query.get("demo") ?? "";
  return <Desk key={demo} l={l} demo={demo} />;
}

function Desk({ l, demo }: { l: Locale; demo: string }) {
  useStore(); const own = !!demo && !CARRIED.includes(demo), x = T[l], t = savedTexts[l], page = pageTexts[l].saved, [, again] = useState(0), [store] = useState<Shelf>(() => own ? sample(demo) : box), refresh = () => { again(n => n + 1); if (!own) changed(); };
  const [loading, setLoading] = useState(demo === "loading"), [broken, setBroken] = useState(demo === "error"), [retrying, setRetrying] = useState(false), [ask, setAsk] = useState<Ask | null>(null), [said, setSaid] = useState("");
  const heads = { progress: useRef<HTMLHeadingElement>(null), saved: useRef<HTMLHeadingElement>(null), completed: useRef<HTMLHeadingElement>(null) }, focus = (h: keyof typeof heads) => requestAnimationFrame(() => (heads[h].current ?? document.getElementById("my-title"))?.focus());
  // Every workflow of the library, in the language it has.
  const all = items("vi").map(v => item(l, v.id)!), graphs = new Map(loading ? [] : all.map(w => [w.id, broken && w.id !== "debug-reproduction" ? "failed" as const : definition(l, w.id)!]));
  const data = readMyWorkflows(all, store, graphs, l), recent = (() => { try { return readRecent(store); } catch { return []; } })();
  const rows = (list: WorkflowProgress<Item>[]): Row[] => sortByRecent(list, r => r.workflow.id, recent).flatMap(r => { const w = definition(l, r.workflow.id)!, { session } = readProgress(w, store, l); return session ? [{ ...r, session, w }] : []; });
  const active = rows(data.inProgress), completed = rows(data.completed), [first, ...rest] = active, noStorage = data.progressUnavailable && data.bookmarks.status === "unavailable", incomplete = loading || data.dataUnavailable.length > 0 || data.progressUnavailable;
  const known = new Set(all.map(w => w.id)), unknown = (() => { try { return storedProgressIds(store).filter(id => !known.has(id)); } catch { return []; } })();

  const forget = (r: Row) => setAsk({ text: t.confirmForget(r.workflow.title), yes: x.drop, act: () => { try { removeProgress(r.workflow.id, store); setSaid(t.forgotten(r.workflow.title)); } catch { setSaid(t.notForgotten); } refresh(); focus(r.status === "completed" ? "completed" : "progress"); } });
  const unsave = (w: Item) => { const r = setBookmark(store, w.id, false, l); refresh(); if (r.error) { setSaid(r.error); return; } focus("saved"); toast(t.removed(w.title), { undo: () => { setBookmark(store, w.id, true, l); refresh(); focus("saved"); }, undoLabel: t.undo }); };
  const retry = () => { if (retrying) return; setRetrying(true); setSaid(t.retrying); setTimeout(() => { setRetrying(false); setBroken(false); setSaid(""); focus("progress"); }, 900); };
  const work = (id: string) => to(l, `workflows/${id}/work`, own ? { demo: "reader" } : {}), about = (id: string) => to(l, `workflows/${id}`, own && demo !== "empty" ? { demo: "reader" } : {}), count = (r: Row) => r.total === null ? `${t.done(r.completed)}. ${workspaceTexts[l].range(r.range)}` : t.progress(r.completed, r.total);
  /** The step after the current one, when the way there is known. */
  const then = (r: Row) => { const n = nodeById(r.w, r.session.activeNodeId), e = r.w.edges.filter(e => e.source === n.id), next = e.length === 1 ? nodeById(r.w, e[0]!.target) : undefined; return !next ? x.choice : <>{x.next} {next.type === "end" ? x.end : <span lang={r.workflow.lang}>{next.label}</span>}</>; };
  const Name = ({ w, level: H = "h3" }: { w: Item; level?: "h3" | "h2" }) => <H lang={w.lang}><a href={about(w.id)}>{w.title}</a></H>;
  const empty = !incomplete && !active.length && !completed.length && !data.saved.length && !data.needsAttention.length && data.bookmarks.status === "ready";

  return <div className="my">
    <div className="wrap my-top"><header className="my-head"><h1 id="my-title" tabIndex={-1}>{page.title}</h1>{active.length + completed.length + data.saved.length > 3 ? <nav aria-label={t.onPage}>{rest.length > 0 && <Jump target="my-in-progress">{t.inProgress}</Jump>}<Jump target="my-saved">{t.saved}</Jump><Jump target="my-completed">{t.completed}</Jump><Jump target="my-data">{t.data}</Jump></nav> : null}</header>
      <div role="status">{said && <Notice>{said}</Notice>}{data.progressUnavailable && !noStorage && <Notice kind="warning">{t.partial}</Notice>}</div>
      {loading && <div className="my-lead"><Loading n={4}>{t.pending}</Loading></div>}
      {noStorage && <Notice kind="warning" title={x.closed} actions={<ButtonLink look="text" href={to(l, "explore")}>{page.explore}</ButtonLink>}>{x.closedNote}</Notice>}
      {empty && <Empty level="h2" title={x.none} actions={<><ButtonLink href={to(l, "explore")} iconEnd="next">{page.explore}</ButtonLink><ButtonLink look="plain" href={to(l, "collections")}>{x.paths}</ButtonLink></>}>{x.how} {t.noSaved}</Empty>}
      {first && <section className="my-lead" data-field={first.w.domain} aria-labelledby="my-first">
        <div className="my-lead-head"><div><h2 id="my-first" lang={first.workflow.lang}><a href={about(first.w.id)}>{first.workflow.title}</a></h2><p className="my-at">{x.now} <em lang={first.workflow.lang}>{nodeById(first.w, first.session.activeNodeId).label}</em>. {then(first)}. <span className="muted">{count(first)}.</span></p></div>
          <div className="my-lead-act"><ButtonLink href={work(first.w.id)} iconEnd="next">{x.go}</ButtonLink><Button look="text" aria-label={t.forgetLabel(first.workflow.title)} onClick={() => forget(first)}>{t.forget}</Button></div></div>
        <div className="my-route"><WideMap l={l} w={first.w} session={first.session} names="here" slot={3} label={`${x.now} ${nodeById(first.w, first.session.activeNodeId).label}`} /></div><div className="my-route-small"><Strip w={first.w} session={first.session} /></div>
      </section>}
    </div>
    {!empty && !noStorage && <div className="sheet"><div className="wrap">
      {data.needsAttention.length > 0 && <section className="my-trouble" aria-labelledby="my-attention"><h2 id="my-attention" tabIndex={-1}>{t.attention}</h2><p>{t.attentionNote}</p><ul>{data.needsAttention.map(w => <li key={w.id}><Name w={w} /><ButtonLink look="plain" href={to(l, `workflows/${w.id}/work`, demo ? { demo: "damaged" } : {})}>{t.check}</ButtonLink></li>)}</ul></section>}
      {data.dataUnavailable.length > 0 && <section className="my-trouble" aria-labelledby="my-unavailable"><h2 id="my-unavailable" tabIndex={-1}>{t.unavailable}</h2><p>{t.unavailableNote}</p><Button look="plain" icon="reset" busy={retrying} onClick={retry}>{t.retry}</Button><ul>{data.dataUnavailable.map(w => <li key={w.id}><Name w={w} /><ButtonLink look="text" href={work(w.id)}>{t.openWorkflow}</ButtonLink></li>)}</ul></section>}
      {!loading && (rest.length > 0 || !first) && <section aria-labelledby="my-in-progress"><h2 id="my-in-progress" tabIndex={-1} ref={heads.progress}>{t.inProgress}</h2>
        {rest.length ? <ul className="my-rows">{rest.map(r => <li key={r.w.id} data-field={r.w.domain}><div><Name w={r.workflow} /><p>{x.now} <em lang={r.workflow.lang}>{nodeById(r.w, r.session.activeNodeId).label}</em></p></div><div className="my-strip"><Strip w={r.w} session={r.session} /><p>{count(r)}</p></div><div className="my-acts"><ButtonLink look="plain" href={work(r.w.id)}>{t.resume}</ButtonLink><Button look="text" aria-label={t.forgetLabel(r.workflow.title)} onClick={() => forget(r)}>{t.forget}</Button></div></li>)}</ul> : <p className="muted">{incomplete ? t.progressUnread : t.noProgress}</p>}</section>}
      <div className="grid my-two">
        <section className="my-saved" aria-labelledby="my-saved"><h2 id="my-saved" tabIndex={-1} ref={heads.saved}>{t.saved}</h2>
          {data.bookmarks.warning && <Notice kind="warning" actions={data.bookmarks.status === "invalid" ? <Button look="text" icon="reset" onClick={() => setAsk({ text: t.confirmResetList, yes: x.resetList, act: () => { const r = resetInvalidBookmarks(store, l); if (r.error) setSaid(r.error); refresh(); focus("saved"); } })}>{t.resetList}</Button> : undefined}>{data.bookmarks.warning}</Notice>}
          {data.unavailableBookmarkCount > 0 && <Notice>{t.missingSaved(data.unavailableBookmarkCount)}</Notice>}
          {data.saved.length > 0 ? <ul className="my-index">{data.saved.map(w => { const r = [...active, ...completed].find(r => r.w.id === w.id); return <li key={w.id}><div><Name w={w} />{r ? <p>{r.status === "completed" ? t.finishedCard(r.completed) : count(r)}</p> : <p>{steps(l, w.id)}, {formatMinutes(l, w.estimatedMinutes)}</p>}</div><IconButton icon="saved" aria-pressed={true} label={x.unsave(w.title)} onClick={() => unsave(w)} /></li>; })}</ul> : data.bookmarks.status === "ready" && <p className="muted">{t.noSaved}</p>}</section>
        <section className="my-done" aria-labelledby="my-completed"><h2 id="my-completed" tabIndex={-1} ref={heads.completed}>{t.completed}</h2>
          {completed.length ? <ul className="my-index">{completed.map(r => <li key={r.w.id}><div><Name w={r.workflow} /><p><span>{r.completed} {l === "vi" ? "bước" : r.completed === 1 ? "step" : "steps"}</span><a href={to(l, `workflows/${r.w.id}/work`, own ? { demo: "reader" } : {})} aria-label={t.openLabel(t.review, r.workflow.title)}>{t.review}</a><Button look="text" aria-label={t.forgetLabel(r.workflow.title)} onClick={() => forget(r)}>{t.forget}</Button></p></div></li>)}</ul> : <p className="muted">{loading ? t.loadingProgress : incomplete ? t.completedUnread : t.noCompleted}</p>}</section>
      </div>
    </div></div>}
    {!noStorage && <div className="wrap"><Backup l={l} store={store} known={known} unusable={[...data.needsAttention.map(w => w.id), ...unknown]} unchecked={data.pending.length + data.dataUnavailable.length} done={refresh} setAsk={setAsk}>
      {unknown.length > 0 && <p>{t.unknownNote(unknown.length)} <Button look="text" onClick={() => setAsk({ text: t.confirmUnknown(unknown.length, unknown.join(", ")), yes: t.removeUnknown, act: () => { for (const id of unknown) removeProgress(id, store); setSaid(t.unknownRemoved(unknown.length)); refresh(); requestAnimationFrame(() => document.getElementById("my-data")?.focus()); } })}>{t.removeUnknown}</Button></p>}</Backup></div>}
    <ConfirmDialog open={!!ask} title={ask?.text ?? ""} action={ask?.yes ?? ""} onConfirm={() => ask?.act()} onClose={() => setAsk(null)} />
  </div>;
}

/** Saving to a file and reading it back, with the real rules of lib/backup.ts. Nothing leaves the browser. */
function Backup({ l, store, known, unusable, unchecked, done, setAsk, children }: { l: Locale; store: Shelf; known: Set<string>; unusable: string[]; unchecked: number; done: () => void; setAsk: (a: Ask) => void; children?: ReactNode }) {
  const t = backupTexts[l], [plan, setPlan] = useState<ImportPlan | null>(null), [message, setMessage] = useState(""), [busy, setBusy] = useState(false), file = useRef<HTMLInputElement>(null), head = useRef<HTMLHeadingElement>(null), review = useRef<HTMLHeadingElement>(null), failure = (e: unknown) => e instanceof BackupError ? e.message : t.noStorage;
  useEffect(() => { if (plan) review.current?.focus(); }, [plan]);
  const download = () => { try {
    const b = createBackup(storedProgressIds(store), store, new Date()), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([b.text], { type: "application/json" })); a.download = `watlas-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setMessage(t.created(b.sessions, b.bookmarks, b.skipped, unusable.filter(id => b.ids.includes(id)).length, unchecked)); } catch (e) { setMessage(failure(e)); } };
  const choose = async (e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setPlan(null); setBusy(true); setMessage(t.checking);
    try { const p = await planImport(await f.text(), known, store, async id => definition(l, id)!, l); if (p.added.length + p.conflicts.length + p.bookmarks.length) { setPlan(p); setMessage(""); } else setMessage(p.rejected + p.unknown ? t.nothingUsable(p.rejected + p.unknown) : t.nothingNew); } catch (e) { setMessage(failure(e)); } setBusy(false); };
  const finish = (m: string) => { setPlan(null); setMessage(m); requestAnimationFrame(() => head.current?.focus()); };
  const run = (replace: boolean) => { if (!plan) return; try { applyImport(plan, replace, store, l); done(); finish(t.imported(plan.added.length + (replace ? plan.conflicts.length : 0), plan.bookmarks.length)); } catch (e) { finish(failure(e)); } };
  return <section className="my-data grid" aria-labelledby="my-data"><h2 id="my-data" ref={head} tabIndex={-1}>{t.title}</h2><div>
    <p>{t.intro}</p><div className="my-data-acts"><Button look="plain" onClick={download}>{t.download}</Button><Button look="text" busy={busy} onClick={() => file.current?.click()}>{t.upload}</Button><input ref={file} type="file" accept=".json,application/json" hidden aria-label={t.choose} onChange={choose} /></div>
    <output>{message}</output>
    {plan && <div className="my-plan"><h3 ref={review} tabIndex={-1}>{t.review}</h3><ul>{plan.added.length > 0 && <li>{t.added(plan.added.length)}</li>}{plan.bookmarks.length > 0 && <li>{t.bookmarks(plan.bookmarks.length)}</li>}{plan.unchanged > 0 && <li>{t.unchanged(plan.unchanged)}</li>}{plan.conflicts.length > 0 && <li>{t.conflicts(plan.conflicts.length)}{plan.conflicts.map(c => item(l, c.id)?.title ?? c.id).join("; ")}</li>}{plan.rejected + plan.unknown > 0 && <li>{t.unusable(plan.rejected + plan.unknown)}</li>}</ul>
      <div className="my-data-acts">{plan.added.length + plan.bookmarks.length > 0 && <Button onClick={() => run(false)}>{plan.conflicts.length ? t.importNew : t.import}</Button>}{plan.conflicts.length > 0 && <Button look="plain" onClick={() => setAsk({ text: t.confirmReplace(plan.conflicts.length), yes: T[l].replace, act: () => run(true) })}>{t.importAll}</Button>}<Button look="text" onClick={() => finish(t.cancelled)}>{t.cancel}</Button></div></div>}
    {children}</div></section>;
}
