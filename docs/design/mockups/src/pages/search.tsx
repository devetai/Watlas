/** Search over the page. It is open exactly while the address holds `search`: opening adds an entry, so Back closes it, and following a result keeps the query there, so Back from the result returns to the same list. */
import { type KeyboardEvent, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { progressSummary } from "@watlas/workflow-core";
import { formatMinutes, formatNumber } from "../../../../../apps/web/src/i18n/locale";
import { savedTexts } from "../../../../../apps/web/src/i18n/saved";
import { searchTexts } from "../../../../../apps/web/src/i18n/search";
import { collection, DOMAINS, item, items, label, type Locale } from "../data";
import { find, pathOf } from "../find";
import { go, goOpened, here, isOpened, to, usePlace } from "../router";
import { useLatest } from "../shell";
import { Button, Dialog, Icon, IconButton, Key, Loading, Notice, Sign, steps, useKeys } from "../ui";
const TEXT = {
  vi: { title: "Tìm kiếm", hint: "Gõ không dấu cũng tìm được.", resume: "Đang làm dở", fields: "Duyệt theo lĩnh vực", kinds: { workflow: "Workflow", collection: "Bộ sưu tập", guide: "Hướng dẫn" }, move: "chọn", open: "mở", close: "Đóng", again: "mở tìm kiếm", off: "Tắt phím này", on: "Bật phím / để mở tìm kiếm", all: (n: number) => `Xem cả ${n} kết quả`, none: (q: string) => `Không có kết quả cho “${q}”`, tip: "Thử từ ngắn hơn, hoặc duyệt theo lĩnh vực." },
  en: { title: "Search", hint: "One or two words are enough.", resume: "Unfinished", fields: "Browse by area", kinds: { workflow: "Workflows", collection: "Collections", guide: "Guides" }, move: "select", open: "open", close: "Close", again: "open search", off: "Turn this key off", on: "Turn on / to open search", all: (n: number) => `Show all ${n} results`, none: (q: string) => `No results for “${q}”`, tip: "Try a shorter word, or browse by area." },
};
type Row = { id: string; href: string; name: ReactNode; more?: ReactNode; lang?: Locale; field?: string };
type Group = { name: string; total?: number; rows: Row[] };
const FIRST = 10;

export default function Search() {
  const { locale: l, path, query } = usePlace(), asked = query.get("search"), [keys] = useKeys();
  useEffect(() => {
    const show = () => { const p = here(); if (p.query.has("search")) return; const q = new URLSearchParams(p.query); q.set("search", ""); goOpened(to(p.locale, p.path, q)); };
    const press = (e: globalThis.KeyboardEvent) => {
      const at = e.target as HTMLElement, typing = at.matches?.("input:not([type=checkbox], [type=radio]), textarea, select") || at.isContentEditable;
      const chord = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k";
      if (!chord && !(keys && e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing) || document.querySelector("dialog[open]")) return;
      e.preventDefault(); show();
    };
    addEventListener("mockup:search", show); addEventListener("keydown", press); return () => { removeEventListener("mockup:search", show); removeEventListener("keydown", press); };
  }, [keys]);
  const without = () => { const q = new URLSearchParams(query); q.delete("search"); if (!isOpened()) q.delete("demo"); return q; };
  const close = () => { if (!here().query.has("search")) return; if (isOpened()) history.back(); else go(to(l, path, without()), true); };
  const follow = (href: string, q: string) => { const kept = without(); kept.set("search", q); go(to(l, path, kept), true); go(href); };
  return <Dialog open={asked !== null} onClose={close} label={searchTexts[l].region} className="search"><Panel key={l} l={l} start={asked ?? ""} demo={isOpened() ? null : query.get("demo")} onClose={close} onFollow={follow} /></Dialog>;
}

function Panel({ l, start, demo, onClose, onFollow }: { l: Locale; start: string; demo: string | null; onClose: () => void; onFollow: (href: string, q: string) => void }) {
  const t = TEXT[l], s = searchTexts[l], id = useId(), [draft, setDraft] = useState(start), [all, setAll] = useState(false), [at, setAt] = useState(0), [retried, setRetried] = useState(false), [keys, setKeys] = useKeys(), list = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), latest = useLatest(l);
  const q = draft.trim().slice(0, 200), failed = demo === "error" && !retried, loading = demo === "loading", found = useMemo(() => demo === "empty" ? [] : find(l, q), [l, q, demo]), none = !!q && !loading && !failed && !found.length;
  const fields: Group = { name: t.fields, rows: DOMAINS.filter(d => items(l).some(w => w.domain === d)).map(d => ({ id: d, href: to(l, `explore/${d}`), field: d, name: <><Sign field={d} />{label(l, "domains", d)}</>, more: `${formatNumber(l, items(l).filter(w => w.domain === d).length)} workflow${l === "en" ? "s" : ""}` })) };
  const groups: Group[] = loading ? [] : failed ? [fields] : !q ? [
    ...(latest.length ? [{ name: t.resume, rows: latest.slice(0, 3).map(({ w, read }): Row => { const x = item(l, w.id)!, p = progressSummary(w, read.session!), texts = savedTexts[l]; return { id: w.id, href: to(l, `workflows/${w.id}/work`), name: x.title, lang: x.lang, more: p.total === null ? texts.done(p.completed) : texts.progress(p.completed, p.total) }; }) }] : []), fields,
  ] : none ? [fields] : (() => {
    // A collection or a guide that matches is never hidden behind many workflows.
    const others = found.filter(d => d.kind !== "workflow").slice(0, 3), shown = all ? found : [...found.filter(d => d.kind === "workflow").slice(0, FIRST - others.length), ...others];
    return [...new Set(found.map(d => d.kind))].map(kind => ({ name: t.kinds[kind], total: found.filter(d => d.kind === kind).length, rows: shown.filter(d => d.kind === kind).map((d): Row => { const w = kind === "workflow" ? item(l, d.slug) : undefined; return { id: d.id, href: to(l, pathOf(d)), name: d.title, more: w ? <span className="facts"><span><Sign field={w.domain} />{label(l, "domains", w.domain)}</span><span>{steps(l, w.id)}</span><span>{formatMinutes(l, w.estimatedMinutes)}</span></span> : kind === "collection" ? `${collection(l, d.slug)?.workflowIds.length} workflow${l === "en" ? "s" : ""}` : d.summary }; }) }));
  })();
  const rows = groups.flatMap(g => g.rows), active = Math.min(at, rows.length - 1);
  const move = (n: number) => { setAt(n); requestAnimationFrame(() => list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" })); };
  const press = (e: KeyboardEvent) => {
    // While Vietnamese is being composed, Enter and the arrows belong to the input method.
    if (e.nativeEvent.isComposing || e.keyCode === 229 || !rows.length || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const n = rows.length, next = { ArrowDown: (active + 1) % n, ArrowUp: (active - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (next !== undefined) { e.preventDefault(); move(next); } else if (e.key === "Enter") { e.preventDefault(); onFollow(rows[active]!.href, q); }
  };
  const type = (v: string) => { setDraft(v); setAt(0); setAll(false); list.current?.scrollTo(0, 0); }, said = !q ? "" : loading ? s.searching : failed ? "" : none ? t.none(q) : s.count(found.length, q);
  let k = -1;
  return <>
    <header className="search-top"><Icon name="search" /><label htmlFor={`${id}q`} className="said">{s.label}</label>
      <input id={`${id}q`} ref={input} data-first="" role="combobox" aria-expanded={rows.length > 0} aria-controls={`${id}list`} aria-autocomplete="list" aria-activedescendant={rows.length ? `${id}${active}` : undefined} aria-describedby={`${id}hint`} type="text" inputMode="search" enterKeyHint="go" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={200} placeholder={s.placeholder} value={draft} onChange={e => type(e.target.value)} onKeyDown={press} />
      {draft && <Button look="text" onClick={() => { type(""); input.current?.focus(); }}>{l === "vi" ? "Xóa" : "Clear"}</Button>}<IconButton icon="close" label={t.close} onClick={onClose} /></header>
    <p role="status" className="said">{said}</p><p id={`${id}hint`} className="said">{t.hint}</p>
    <div className="search-list" ref={list}>
      {loading && <Loading n={5}>{s.loading}</Loading>}
      {failed && <Notice kind="error" title={s.failed.split(". ")[0]} actions={<><Button look="text" onClick={() => { setRetried(true); input.current?.focus(); }}>{s.retry}</Button><Button look="text" onClick={() => location.reload()}>{s.reload}</Button></>}>{s.failed.split(". ")[1]}</Notice>}
      {none && <div className="search-none"><p>{t.none(q)}</p><p>{t.tip}</p></div>}
      {/* Links with the role of an option: arrows choose them from the field, and a new tab still works. */}
      <div id={`${id}list`} role="listbox" aria-label={q && !none ? s.results : s.region}>{groups.map(g => <div key={g.name} role="group" aria-label={g.name} className="search-group"><p aria-hidden="true"><span>{g.name}</span>{g.total !== undefined && <span>{formatNumber(l, g.total)}</span>}</p>
        {g.rows.map(r => { const n = ++k; return <a key={r.id} id={`${id}${n}`} role="option" tabIndex={-1} aria-selected={n === active} href={r.href} data-field={r.field} onPointerMove={() => n !== active && setAt(n)} onClick={e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); onFollow(r.href, q); }}><span className="search-name" lang={r.lang}>{r.name}</span>{r.more && <span className="search-more">{r.more}</span>}<Icon name="enter" /></a>; })}</div>)}</div>
      {!all && !loading && !failed && found.length > groups.reduce((n, g) => n + g.rows.length, 0) && <Button look="plain" onClick={() => { setAll(true); input.current?.focus(); }}>{t.all(found.length)}</Button>}
    </div>
    <footer className="search-foot">{q && !none && !loading && !failed ? <><span aria-hidden="true">{s.count(found.length, q)}</span><a href={to(l, "explore", { q })} onClick={e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); onFollow(to(l, "explore", { q }), q); }}>{s.filter}</a></> : <><span className="search-keys">{keys ? <><Key>/</Key> {t.again} <Button look="text" onClick={() => setKeys(false)}>{t.off}</Button></> : <Button look="text" onClick={() => setKeys(true)}>{t.on}</Button>}</span></>}
      <span className="search-keys end" aria-hidden="true"><span><Key>↑</Key> <Key>↓</Key> {t.move}</span><span><Key>Enter</Key> {t.open}</span></span></footer>
  </>;
}
