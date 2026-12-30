import { type CSSProperties, type FormEvent, useEffect, useRef, useState } from "react";
import { formatMinutes, formatNumber } from "../../../../../apps/web/src/i18n/locale";
import { pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { exploreTexts } from "../../../../../apps/web/src/i18n/explore";
import { searchTexts } from "../../../../../apps/web/src/i18n/search";
import { collection, collections, DOMAINS, definition, guides, isPath, item, items, label, type Locale, topicsOf } from "../data";
import { Chain, Mark, StepSign } from "../drawings";
import { find, pathOf } from "../find";
import { useStandings } from "../reader";
import { curve, inOrder, nodeById, optionInto, read, shade } from "../route";
import { go, to, usePlace } from "../router";
import { Button, ButtonLink, Empty, Entry, Icon, Loading, Notice, SearchField, Sign, steps, Switch } from "../ui";
import { CoverLink, Extent, pathName } from "./collections";

const T = {
  vi: { heading: ["Biết việc nào làm trước,", "chỗ nào phải chọn."], lead: "Mỗi workflow là một việc thật: các bước theo thứ tự, chỗ phải chọn và checklist để biết khi nào xong. Không cần tài khoản.", find: (n: string) => `Tìm trong ${n} workflow`, sample: "Workflow mẫu theo lĩnh vực", open: "Mở workflow này", key: ["Hình thoi: chỗ phải chọn", "Tam giác: điểm kiểm tra"], ways: "Chỗ phải chọn", way: (n: number) => n > 1 ? `${n} cách đi` : "không có", length: "Độ dài", here: "Bạn đang ở bước", done: (a: number, b: string) => `Đã xong ${a}/${b} bước`, go: "Tiếp tục", others: (n: number) => `${n} workflow khác đang làm`, from: "Từ", until: "đến", fields: "Duyệt theo lĩnh vực", both: "Số workflow của mỗi chủ đề gồm cả workflow coi đó là chủ đề phụ.", topics: (n: number) => `Xem cả ${n} chủ đề`, pathNote: "Làm lần lượt từ đầu. Mỗi đoạn đường là một workflow, chỗ tách ra là chỗ phải chọn." },
  en: { heading: ["Know what to do first,", "and where to choose."], lead: "Every workflow is a real task: steps in order, the points where you must choose, and checklists that tell you when it is done. No account needed.", find: (n: string) => `Search ${n} workflows`, sample: "Sample workflow by area", open: "Open this workflow", key: ["Diamond: you choose", "Triangle: you check"], ways: "Choice", way: (n: number) => n > 1 ? `${n} ways` : "none", length: "Length", here: "You are at", done: (a: number, b: string) => `${a} of ${b} steps done`, go: "Continue", others: (n: number) => `${n} more in progress`, from: "From", until: "to", fields: "Browse by area", both: "The number of a topic includes workflows that have it as their second topic.", topics: (n: number) => `See all ${n} topics`, pathNote: "Work from the start. Each stretch is one workflow, and where it opens you choose." },
};
/** Samples that open into two or three ways; the first one that the language has is shown. */
const SAMPLE: Record<string, string[]> = { ai: ["long-document-summary", "automation-design"], development: ["git-recover-commits", "safe-refactoring"], "content-creation": ["stale-article-update", "technical-idea-research"] };
/** Curated in production (Home.astro). The first one leads here. */
export const FEATURED = ["debug-reproduction", "prompt-improvement", "ai-model-evaluation", "ai-assisted-development", "technical-blog", "technical-tutorial"];
const COLLECTIONS = ["incident-response-toolkit", "ai-for-daily-work", "technical-content-toolkit", "agent-building", "codebase-maintenance", "ai-powered-developer"];
const curated = <E extends { id: string }>(ids: string[], all: E[]) => [...ids.flatMap(id => all.filter(x => x.id === id)), ...all.filter(x => !ids.includes(x.id))].slice(0, ids.length);

/** One real workflow, large. Across when its box is wide enough, upright otherwise; one list of steps carries the words for both. */
function Plate({ l, id, look, chosen }: { l: Locale; id: string; /** The reader changed the field: only then the new route fades in. */ chosen: boolean; look: "main" | "plain" }) {
  const t = T[l], w = definition(l, id)!, info = item(l, id)!, g = read(w), n = g.ways.length, order = inOrder(w), last = g.rows.length - 1, H = 9.25, amp = (H - 1.5) * 16;
  const open = g.rows.map(ids => !ids.some(g.shared)), widths: number[] = open.map((o, i) => o ? (n > 2 ? 2.7 : 2.2) : i === 0 ? .75 : i === last ? .85 : open[i - 1] || open[i + 1] ? 1.3 : open[i + 2] && i === 1 ? 1.3 : 1), sum = widths.reduce((a, b) => a + b);
  const xs = widths.map((c, i) => 1000 * (widths.slice(0, i).reduce((a, b) => a + b, 0) + c / 2) / sum), across = g.offsets(g.rows, amp);
  const down = order.map((_, i) => (i + .5) * 100), places = order.map(x => [x.id]), upright = g.offsets(places, 34);
  return <section className="home-plate" data-field={w.domain} data-ways={n} aria-labelledby="plate-title" style={{ "--H": `${H}rem`, "--cols": widths.map(c => `${c}fr`).join(" ") } as CSSProperties}><div className="home-plate-in" data-chosen={chosen || undefined} key={id}>
    <h2 id="plate-title" lang={info.lang}>{info.title}</h2>
    <div className="home-facts"><dl>{[[exploreTexts[l].facets.duration, formatMinutes(l, info.estimatedMinutes)], [t.length, steps(l, id)], [exploreTexts[l].facets.difficulty, label(l, "difficulties", info.difficulty)], [t.ways, t.way(n)]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl><ButtonLink look={look} href={to(l, `workflows/${id}`)} iconEnd="next">{t.open}</ButtonLink></div>
    <div className="home-way">
      <svg className="home-across" viewBox={`0 ${-H * 16} 1000 ${H * 32}`} preserveAspectRatio="none" aria-hidden="true"><g className="shade">{shade(xs, across, 14).map((d, i) => <path key={i} d={d} />)}</g>{across.map((y, i) => <path key={i} d={curve(xs, y)} />)}<path className="trunk" d={g.trunk(xs)} /></svg>
      <svg className="home-down" viewBox={`0 0 96 ${order.length * 100}`} preserveAspectRatio="none" aria-hidden="true"><g transform="translate(48 0)"><g className="shade">{shade(down, upright, 6, true).map((d, i) => <path key={i} d={d} />)}</g>{upright.map((y, i) => <path key={i} d={curve(down, y, true)} />)}<path className="trunk" d={g.trunk(down, places, true)} /></g></svg>
      <ol aria-label={pageTexts[l].workflow.steps} lang={info.lang}>{order.map(s => { const lane = g.lane[s.id]!, option = optionInto(w, s.id); return <li key={s.id} data-kind={s.type} data-lane={g.shared(s.id) ? undefined : lane === -1 ? "top" : lane === 1 ? "end" : "mid"} style={{ "--col": g.row[s.id]! + 1, "--lane": lane } as CSSProperties}><StepSign kind={s.type} /><span>{option && <i>{option}</i>}<b>{s.label}</b></span></li>; })}</ol>
    </div>
    <p className="home-key">{(["decision", "checkpoint"] as const).map((kind, i) => <span key={kind}><svg className="step-sign" width="20" height="20" viewBox="-10 -10 20 20" aria-hidden="true"><Mark kind={kind} scale={.8} /></svg>{t.key[i]}</span>)}</p>
  </div></section>;
}

/** Everything the words match, in the page. The address holds the search, so Back, reload and a shared link repeat it. */
function Results({ l, q, demo, clear }: { l: Locale; q: string; demo: string | null; clear: () => void }) {
  const t = searchTexts[l], [all, setAll] = useState(false), heading = useRef<HTMLHeadingElement>(null), found = demo === "loading" || demo === "error" ? [] : find(l, q), shown = all ? found : found.slice(0, 10);
  useEffect(() => setAll(false), [q]);
  return <section className="home-results" aria-labelledby="home-results">
    <div className="section-head"><h2 id="home-results" ref={heading} tabIndex={-1}>{demo ? t.results : t.count(found.length, q)}</h2><Button look="text" icon="close" onClick={clear}>{t.clear}</Button></div>
    {demo === "loading" ? <Loading n={6}>{t.loading}</Loading> : demo === "error" ? <Notice kind="error" actions={<><Button look="text" icon="reset" onClick={() => go(to(l, "", { q }))}>{t.retry}</Button><Button look="text" onClick={() => location.reload()}>{t.reload}</Button></>}>{t.failed}</Notice>
      : !found.length ? <Empty title={t.none} actions={DOMAINS.map(d => <ButtonLink key={d} look="plain" href={to(l, `explore/${d}`)}>{label(l, "domains", d)}</ButtonLink>)} />
      : <><p className="home-refine"><a href={to(l, "explore", { q })}>{t.filter}</a></p><ol>{shown.map(d => { const w = d.kind === "workflow" && item(l, d.slug), c = d.kind === "collection" && collection(l, d.slug); return <li key={d.id}>{w ? <Entry l={l} item={w} summary field save /> : <article className="entry"><h3><a href={to(l, pathOf(d))}>{d.title}</a></h3><p>{d.summary}</p><div className="entry-foot"><span className="facts"><span>{t.kinds[d.kind]}</span>{c && <Extent l={l} ids={c.workflowIds} />}</span></div></article>}</li>; })}</ol>
        {shown.length < found.length && <Button look="plain" onClick={() => { setAll(true); heading.current?.focus(); }}>{t.showAll(found.length)}</Button>}</>}
  </section>;
}

export default function Home() {
  const { locale: l, query } = usePlace(), t = T[l], p = pageTexts[l].home, s = searchTexts[l], demo = query.get("demo"), q = (query.get("q") ?? "").trim().slice(0, 200);
  const list = items(l), [draft, setDraft] = useState(q), form = useRef<HTMLFormElement>(null), [pick, setPick] = useState<string>(), field = pick ?? "ai", standing = [...useStandings(l).values()].filter(x => x.session.status === "in-progress"), latest = standing[0];
  useEffect(() => setDraft(d => d.trim() === q ? d : q), [q]);
  // The first letter adds one step to the history, the rest replaces it: Back returns to the page before the search.
  const type = (v: string) => { setDraft(v); const next = v.trim(); if (next !== q) go(to(l, "", next ? { q: next } : undefined), !!q && !!next); };
  const input = () => form.current?.querySelector("input")?.focus(), clear = () => { type(""); input(); };
  const submit = (e: FormEvent) => { e.preventDefault(); const h = q && document.getElementById("home-results"); if (h) h.focus(); else input(); };
  const [lead, ...rest] = curated(FEATURED, list), sets = curated(COLLECTIONS, collections(l).filter(c => !isPath(c))), paths = collections(l).filter(isPath);
  const sample = SAMPLE[field]!.find(id => list.some(w => w.id === id))!, choose = guides(l).some(g => g.id === "choose-learning-path");
  return <>
    <div className="wrap home-hero">
      <h1>{t.heading[0]} <em>{t.heading[1]}</em></h1>
      <div className="grid home-start">
        <form className="home-search" role="search" aria-label={s.region} ref={form} onSubmit={submit}><SearchField label={t.find(formatNumber(l, list.length))} placeholder={s.placeholder} maxLength={200} value={draft} onChange={e => type(e.target.value)} action={<button className="button main home-go" type="submit" aria-label={s.submit}><Icon name="search" /></button>} /></form>
        <p className="home-lead-text">{t.lead}</p>
      </div>
      <p className="said" role="status">{!q || demo === "error" ? "" : demo === "loading" ? s.searching : s.count(find(l, q).length, q)}</p>
      {latest && !q && <aside className="home-resume" aria-label={s.resumeAny} data-field={latest.w.domain}><StepSign kind={nodeById(latest.w, latest.session.activeNodeId).type} state="active" size={40} />
        <div><p className="muted">{t.here} “{latest.at}”</p><p className="home-resume-title" lang={item(l, latest.w.id)?.lang}>{latest.w.title}</p></div>
        <p className="home-resume-count">{t.done(latest.done, latest.total)}{standing.length > 1 && <><br /><a href={to(l, "my-workflows")}>{t.others(standing.length - 1)}</a></>}</p>
        <ButtonLink href={to(l, `workflows/${latest.w.id}/work`)} iconEnd="next">{t.go}</ButtonLink></aside>}
      {q ? <Results l={l} q={q} demo={demo} clear={clear} /> : <><div className="home-pick" data-field={field}><Switch label={t.sample} value={field} onChange={setPick} options={DOMAINS.map(d => ({ id: d as string, label: <><Sign field={d} /> {label(l, "domains", d)}</> }))} /></div><Plate l={l} id={sample} chosen={!!pick} look={latest ? "plain" : "main"} /></>}
    </div>

    <div className="sheet"><section className="wrap" aria-labelledby="home-featured">
      <div className="section-head"><h2 id="home-featured">{p.featured}</h2><a href={to(l, "explore")}>{p.all(list.length)}</a></div>
      <div className="grid">
        <div className="home-first"><Entry l={l} item={lead!} summary field lead /><h4>{pageTexts[l].workflow.outputs}</h4><ul>{lead!.outputs.map(o => <li key={o}>{o}</li>)}</ul></div>
        <ul className="home-more">{rest.map(w => <li key={w.id}><Entry l={l} item={w} field /></li>)}</ul>
      </div>
    </section></div>

    <section className="wrap home-fields" aria-labelledby="home-fields"><h2 id="home-fields">{t.fields}</h2><p className="muted">{t.both}</p>
      {DOMAINS.map(d => { const own = list.filter(w => w.domain === d), topics = topicsOf(l, d);
        return <div key={d} className="grid home-field" data-field={d}><div><h3><a href={to(l, `explore/${d}`)}><Sign field={d} />{label(l, "domains", d)}</a></h3><small>{pageTexts[l].collections.size(own.length)}</small></div>
          <ul>{topics.map(x => <li key={x.id}><a href={to(l, `explore/${d}`, { topic: x.id })}>{x.label}<small><span className="said">, </span>{x.n}<span className="said"> workflow</span></small></a></li>)}{topics.length > 8 && <li className="home-all"><a href={to(l, `explore/${d}`)}>{t.topics(topics.length)}</a></li>}</ul></div>; })}
    </section>

    {paths.length > 0 && <div className="sheet"><section className="wrap" aria-labelledby="home-paths"><div className="section-head"><h2 id="home-paths">{p.paths}</h2>{choose && <a href={to(l, "guides/choose-learning-path")}>{p.choosePath}</a>}<p className="home-pathnote muted">{t.pathNote}</p></div>
      <ul className="home-paths">{paths.map(c => { const first = item(l, c.workflowIds[0]!)!, end = item(l, c.workflowIds.at(-1)!)!; return <li key={c.id} className="grid"><div><h3><a href={to(l, `collections/${c.id}`)}>{pathName(c)}</a></h3><p className="facts"><Extent l={l} ids={c.workflowIds} /></p></div>
        <div><Chain l={l} ids={c.workflowIds} step={9} /><p>{t.from} <a href={to(l, `workflows/${first.id}`)}>{first.title}</a> {t.until} <a href={to(l, `workflows/${end.id}`)}>{end.title}</a></p></div></li>; })}</ul></section></div>}

    <div className="wrap home-end">
      <section aria-labelledby="home-sets"><div className="section-head"><h2 id="home-sets">{p.collections}</h2><a href={to(l, "collections")}>{p.allCollections(collections(l).length)}</a></div>
        <div className="grid home-sets">{sets.map((c, i) => <CoverLink key={c.id} l={l} c={c} size={i === 0 ? "large" : i < 3 ? "medium" : "none"} />)}</div></section>
      <section className="grid home-guides" aria-labelledby="home-guides"><div><h2 id="home-guides">{pageTexts[l].guides.title}</h2><p><a href={to(l, "guides")}>{p.allGuides}</a></p></div><ul>{guides(l).map(g => <li key={g.id} className="entry"><h3><a href={to(l, `guides/${g.id}`)}>{g.title}</a></h3><p>{g.summary}</p></li>)}</ul></section>
    </div>
  </>;
}
