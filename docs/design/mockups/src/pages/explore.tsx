import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { type Filters, filterWorkflows, parseFilters, serializeFilters } from "@watlas/search";
import { formatMinutes, formatNumber } from "../../../../../apps/web/src/i18n/locale";
import { exploreTexts } from "../../../../../apps/web/src/i18n/explore";
import { pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { hasActiveFilters, paginateExplore, parseExplorePage } from "../../../../../apps/web/src/lib/explore";
import { collections, definition, DOMAINS, type Item, isPath, items, label, type Locale, names, topicsOf } from "../data";
import { Cover, Figure, StepSign } from "../drawings";
import { find } from "../find";
import { type Standing, useStandings } from "../reader";
import { nodeById, stepRange } from "../route";
import { go, Jump, to, usePlace } from "../router";
import { Bookmark, Button, ButtonLink, Chip, Empty, Entry, Loading, Notice, SearchField, Select, Sign, steps, Switch } from "../ui";
import { Extent, fieldOf } from "./collections";
import { FEATURED } from "./home";

const T = {
  vi: { view: "Cách xem", list: "Danh sách", topics: "Theo chủ đề", sort: "Sắp xếp", library: "Thứ tự thư viện", best: "Phù hợp nhất", minutes: "Thời lượng", steps: "Số bước", route: "Đường đi", save: "Lưu", filters: (n: number) => n ? `Bộ lọc (${n})` : "Bộ lọc", show: (n: string) => `Xem ${n} workflow`, more: (n: number) => `${n} workflow nếu bỏ:`, up: "tăng dần", down: "giảm dần", done: "Đã xong", active: (a: number, b: string) => `Đang làm, xong ${a}/${b} bước`, intro: (n: string, a: string, b: string, t: string, k: number) => `${n} workflow, mỗi workflow từ ${a} đến ${b}.${k > 1 ? ` Chủ đề có nhiều nhất là ${t}, với ${k} workflow.` : ""}`, start: "Nên xem trước", sets: "Bộ sưu tập về lĩnh vực này", jump: (n: string) => `Đến danh sách ${n} workflow`, topicNav: "Chủ đề", both: "Số đếm gồm cả chủ đề phụ.", also: "Có thêm chủ đề này", all: (n: number) => `Xem cả ${n}, gồm chủ đề phụ`, scale: "Thử với 300 workflow: cả thư viện lặp lại ba lần." },
  en: { view: "View", list: "List", topics: "By topic", sort: "Sort by", library: "Library order", best: "Best match", minutes: "Duration", steps: "Steps", route: "Route", save: "Save", filters: (n: number) => n ? `Filters (${n})` : "Filters", show: (n: string) => `Show ${n} workflows`, more: (n: number) => `${n} workflows without:`, up: "ascending", down: "descending", done: "Done", active: (a: number, b: string) => `In progress, ${a} of ${b} steps done`, intro: (n: string, a: string, b: string, t: string, k: number) => `${n} workflows of ${a} to ${b} each.${k > 1 ? ` The largest topic is ${t}, with ${k}.` : ""}`, start: "Good to see first", sets: "Collections in this area", jump: (n: string) => `Go to the list of ${n} workflows`, topicNav: "Topics", both: "Numbers include second topics.", also: "Also about this topic", all: (n: number) => `See all ${n}, second topics included`, scale: "Test with 300 workflows: the library repeated." },
};
type View = "table" | "topics";
type Key = "title" | "topic" | "difficulty" | "minutes" | "steps";
/** A topic with more workflows than this has a row of its own. */
const LARGE = 3;
const KEYS: Key[] = ["title", "topic", "difficulty", "minutes", "steps"], FACETS = ["topic", "difficulty", "intent", "duration", "tool"] as const;
const GROUP = { domain: "domains", topic: "topics", difficulty: "difficulties", intent: "intents", duration: "durations", tool: "tools" } as const;
/** `?demo=scale` repeats the library until there are 300 rows, to test size. */
const repeat = (list: Item[]) => Array.from({ length: Math.ceil(300 / list.length) }, () => list).flat().slice(0, 300);

const State = ({ l, s }: { l: Locale; s: Standing }) => { const done = s.session.status === "completed"; return <span className="explore-state"><StepSign kind={done ? "end" : nodeById(s.w, s.session.activeNodeId).type} state={done ? "done" : "active"} size={20} />{done ? T[l].done : T[l].active(s.done, s.total)}</span>; };

export default function Explore() {
  const { locale: l, parts, query } = usePlace(), t = T[l], x = exploreTexts[l], p = pageTexts[l].explore, taxonomy = names(l), demo = query.get("demo");
  const domain = DOMAINS.find(d => d === parts[1]) ?? "", params = new URLSearchParams(query); if (domain) params.set("domain", domain);
  const filters = parseFilters(params), key = serializeFilters(filters).toString(), view: View = query.get("view") === "topics" ? "topics" : "table";
  const asked = query.get("sort") ?? "", down = asked.startsWith("-"), sort = KEYS.find(k => k === asked.replace("-", "")), field = filters.domain, active = hasActiveFilters(filters, domain);
  const library = useMemo(() => demo === "scale" ? repeat(items(l)) : items(l), [l, demo]), standings = useStandings(l);
  const [draft, setDraft] = useState(filters.q), [open, setOpen] = useState(false), heading = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null);
  useEffect(() => setDraft(d => d.trim() === filters.q ? d : filters.q), [filters.q]);
  const words = (f: Filters) => f.q ? find(l, f.q).filter(d => d.kind === "workflow").map(d => d.slug) : undefined, count = (f: Filters) => filterWorkflows(library, f, words(f)).length;
  const results = useMemo(() => {
    const found = demo === "scale" && !filters.q ? filterWorkflows(library, filters) : filterWorkflows(library, filters, words(filters)), order = (k: "topics" | "difficulties", id: string) => taxonomy[k].findIndex(i => i.id === id);
    const value = (w: Item) => sort === "topic" ? order("topics", w.topic) : sort === "difficulty" ? order("difficulties", w.difficulty) : sort === "minutes" ? w.estimatedMinutes : stepRange(definition(l, w.id)!)[1];
    const sorted = sort ? [...found].sort((a, b) => (sort === "title" ? a.title.localeCompare(b.title, l) : value(a) - value(b)) * (down ? -1 : 1)) : found;
    if (view !== "topics" || filters.q) return sorted;
    // Topics: field by field, the large ones first. With a topic chosen, what only touches it comes after what is about it.
    const sizes = sizesOf(found);
    const rank = (w: Item) => filters.topic ? Number(w.topic !== filters.topic) : DOMAINS.findIndex(d => d === w.domain) * 1e4 - sizes.get(w.topic)! * 100 + order("topics", w.topic);
    return [...found].sort((a, b) => rank(a) - rank(b));
  }, [library, key, sort, down, view, l]);
  const page = paginateExplore(results, parseExplorePage(query.get("page"))), total = formatNumber(l, results.length);

  /** The one way to change the address: filters first, then what is only a view. A field has its own page. */
  const address = (f: Filters, more: { page?: number; view?: View; sort?: string } = {}) => {
    const q = serializeFilters(parseFilters(new URLSearchParams(f))), d = q.get("domain"); q.delete("domain");
    const v = more.view ?? view, s = more.sort ?? asked; if (v !== "table") q.set("view", v); if (s && v === "table") q.set("sort", s); if ((more.page ?? 1) > 1) q.set("page", `${more.page}`); if (demo === "scale" || demo === "reader") q.set("demo", demo);
    return to(l, d ? `explore/${d}` : "explore", q);
  };
  const change = (more: Partial<Filters>) => go(address({ ...filters, ...more }));
  const drop = (name: keyof Filters) => { change({ [name]: "", ...(name === "domain" && { topic: "" }) }); heading.current?.focus(); };
  const type = (v: string) => { setDraft(v); if (v.trim() !== filters.q) go(address({ ...filters, q: v }), !!filters.q && !!v.trim()); };
  const submit = (e: FormEvent) => { e.preventDefault(); setOpen(false); heading.current?.focus(); };
  const clear = () => { go(to(l, "explore", view === "topics" ? { view } : undefined)); heading.current?.focus(); };
  const turn = (n: number) => (e: React.MouseEvent) => { e.preventDefault(); go(address(filters, { page: n })); heading.current?.focus(); heading.current?.scrollIntoView(); };
  const options = (name: typeof FACETS[number]) => name === "topic" ? taxonomy.topics.filter(o => !field || o.domain === field) : taxonomy[GROUP[name]];
  const chosen = ([...(domain ? [] : ["domain" as const]), ...FACETS] as const).flatMap(name => filters[name] ? [{ name: name as keyof Filters, text: `${x.facets[name]}: ${label(l, GROUP[name], filters[name])}` }] : []); if (filters.q) chosen.unshift({ name: "q", text: x.keyword(filters.q) });
  const waiting = demo === "loading", failed = demo === "error", none = !waiting && !failed && !results.length;
  // When nothing fits: which single condition is in the way.
  const ways = none ? chosen.map(c => ({ ...c, n: count({ ...filters, [c.name]: "", ...(c.name === "domain" && { topic: "" }) }) })).filter(c => c.n).sort((a, b) => b.n - a.n) : [];
  const name = field ? label(l, "domains", field) : undefined, intro = !!domain && !active && page.page === 1 && !demo;
  const panel = <div className="explore-facets" id="explore-facets">{FACETS.map(f => <Select key={f} label={x.facets[f]} any={x.all} value={filters[f]} options={[...options(f)]} onChange={e => change({ [f]: e.target.value })} />)}</div>;

  return <>
    <div className="wrap explore-top" data-field={field || undefined}>
      <div className="grid explore-head"><div className="explore-title"><h1>{field && <Sign field={field} />}{p.title(name)}</h1>{!intro && <p>{p.summary(name)}</p>}</div>
        <form role="search" aria-label={x.form} ref={form} onSubmit={submit}><SearchField label={x.query} hideLabel placeholder={x.placeholder} maxLength={200} value={draft} onChange={e => type(e.target.value)} /></form></div>
      <nav className="explore-fields" aria-label={p.domains}><ul>{["", ...DOMAINS].map(d => <li key={d}><a href={address({ ...filters, domain: d, topic: "" })} aria-current={field === d ? "page" : undefined}>{d && <Sign field={d} />}<span>{d ? label(l, "domains", d) : p.all}</span><small>{formatNumber(l, d ? (d === field ? results.length : count({ ...filters, domain: d, topic: "" })) : field ? count({ ...filters, domain: "", topic: "" }) : results.length)}</small></a></li>)}</ul></nav>
    </div>
    {intro && <Intro l={l} field={domain} list={items(l).filter(w => w.domain === domain)} />}
    <div className="sheet explore-sheet"><section className="wrap explore-results" aria-labelledby="explore-results" aria-busy={waiting} data-open={open || undefined}>
      <div className="explore-tools">{panel}
        <Button look="plain" icon="filter" className="explore-toggle" aria-expanded={open} aria-controls="explore-facets" onClick={() => setOpen(!open)}>{t.filters(FACETS.filter(f => filters[f]).length)}</Button>
        {view === "table" && <Select label={t.sort} any={filters.q ? t.best : t.library} value={asked} options={KEYS.flatMap(k => ["", "-"].map(s => ({ id: s + k, label: `${heads(l)[k]}, ${s ? t.down : t.up}` })))} onChange={e => go(address(filters, { sort: e.target.value }))} />}
        {open && <Button className="explore-show" onClick={() => { setOpen(false); heading.current?.focus(); }}>{t.show(total)}</Button>}</div>
      {chosen.length > 0 && <div className="explore-chips">{chosen.map(c => <Chip key={c.name} removeLabel={x.remove(c.text)} onRemove={() => drop(c.name)}>{c.text}</Chip>)}<Button look="text" onClick={clear}>{x.clear}</Button></div>}
      <div className="explore-bar"><h2 id="explore-results" ref={heading} tabIndex={-1}>{waiting || failed ? x.results : x.count(results.length)}</h2><p className="said" role="status">{waiting ? x.loading : failed ? "" : x.count(results.length)}</p>
        <Switch label={t.view} value={view} options={[{ id: "table", label: t.list }, { id: "topics", label: t.topics }]} onChange={v => go(address(filters, { view: v, sort: "" }), true)} /></div>
      {demo === "scale" && <p className="explore-note muted">{t.scale}</p>}
      {failed ? <Notice kind="error" actions={<><Button look="text" icon="reset" onClick={() => { go(address(filters)); heading.current?.focus(); }}>{x.retry}</Button><Button look="text" onClick={() => location.reload()}>{x.reload}</Button><Button look="text" onClick={clear}>{x.clear}</Button></>}>{x.failed}</Notice>
        : waiting ? <Loading n={12}>{x.loading}</Loading>
        : none ? <Empty title={x.none} actions={<ButtonLink look="plain" href={to(l, "explore")}>{x.showAll}</ButtonLink>}>{ways.length > 0 && <span className="explore-ways">{ways.map(w => <span key={w.name}>{t.more(w.n)} <Button look="text" onClick={() => drop(w.name)}>{w.text}</Button></span>)}</span>}</Empty>
        : view === "table" ? <Table l={l} list={page.workflows} sort={sort} down={down} href={s => address(filters, { sort: s })} standings={standings} /> : <Topics l={l} list={page.workflows} topic={filters.topic} grouped={!filters.q} sizes={sizesOf(results)} standings={standings} />}
      {!waiting && !failed && page.totalPages > 1 && <nav className="explore-pages" aria-label={x.pages}>
        {page.page > 1 ? <a className="button plain" rel="prev" href={address(filters, { page: page.page - 1 })} onClick={turn(page.page - 1)}>{x.previous}</a> : <span />}
        <ol>{Array.from({ length: page.totalPages }, (_, i) => i + 1).map(n => <li key={n}><a href={address(filters, { page: n })} aria-label={x.position(n, page.totalPages)} aria-current={n === page.page ? "page" : undefined} onClick={turn(n)}>{n}</a></li>)}</ol>
        {page.page < page.totalPages ? <a className="button plain" rel="next" href={address(filters, { page: page.page + 1 })} onClick={turn(page.page + 1)}>{x.next}</a> : <span />}</nav>}
    </section></div>
  </>;
}
const heads = (l: Locale): Record<Key, string> => ({ title: "Workflow", topic: exploreTexts[l].facets.topic, difficulty: exploreTexts[l].facets.difficulty, minutes: T[l].minutes, steps: T[l].steps });

/** B, the index: one line for each workflow, columns that sort. On narrow pages the same table is a list; the roles keep it a table for screen readers. */
function Table({ l, list, sort, down, href, standings }: { l: Locale; list: Item[]; sort?: Key; down: boolean; href: (sort: string) => string; standings: Map<string, Standing> }) {
  const head = heads(l), next = (k: Key) => sort !== k ? k : down ? "" : `-${k}`;
  return <div className="explore-box"><table className="explore-table" role="table" aria-labelledby="explore-results"><thead role="rowgroup"><tr role="row">{KEYS.map(k => <th key={k} role="columnheader" scope="col" data-col={k} aria-sort={sort === k ? down ? "descending" : "ascending" : undefined}><button type="button" onClick={() => go(href(next(k)))}>{head[k]}<svg className="explore-arrow" viewBox="0 0 10 14" aria-hidden="true"><path d="M2 5.5 5 2.500l3 3" /><path d="m2 8.500 3 3 3-3" /></svg></button></th>)}<th role="columnheader" scope="col" data-col="route">{T[l].route}</th><th role="columnheader" scope="col" data-col="save"><span className="said">{T[l].save}</span></th></tr></thead>
    <tbody role="rowgroup">{list.map((w, i) => { const s = standings.get(w.id); return <tr key={`${w.id}-${i}`} role="row" data-field={w.domain}><th role="rowheader" scope="row" data-col="title"><Sign field={w.domain} /><span className="said">{label(l, "domains", w.domain)}: </span><span className="explore-name"><a href={to(l, `workflows/${w.id}`)}>{w.title}</a>{s && <State l={l} s={s} />}</span></th>
      <td role="cell" data-col="topic">{label(l, "topics", w.topic)}</td><td role="cell" data-col="difficulty">{label(l, "difficulties", w.difficulty)}</td><td role="cell" data-col="minutes">{formatMinutes(l, w.estimatedMinutes)}</td><td role="cell" data-col="steps">{steps(l, w.id)}</td><td role="cell" data-col="route"><Figure w={definition(l, w.id)!} /></td><td role="cell" data-col="save"><Bookmark l={l} item={w} /></td></tr>; })}</tbody></table></div>;
}
/** A, the editorial grid: topics as headings, with the descriptions that the table leaves out. */
function Topics({ l, list, grouped, topic, sizes, standings }: { l: Locale; list: Item[]; grouped: boolean; topic: string; sizes: Map<string, number>; standings: Map<string, Standing> }) {
  type Group = { topic: string; list: Item[] }; const t = T[l], single = new Set(list.map(w => w.domain)).size < 2, groups: Group[] = [];
  for (const w of list) { const last = groups.at(-1), id = !grouped ? "" : topic && w.topic !== topic ? "also" : w.topic; if (last?.topic === id) last.list.push(w); else groups.push({ topic: id, list: [w] }); }
  const entry = (w: Item, k: number, level: "h3" | "h4", lead = false) => { const s = standings.get(w.id); return <li key={`${w.id}-${k}`}><Entry l={l} item={w} level={level} summary save lead={lead} field={!grouped} />{s && <State l={l} s={s} />}</li>; };
  if (!grouped) return <ul className="explore-run">{list.map((w, k) => entry(w, k, "h3"))}</ul>;
  // A topic with four workflows or more has a row of its own and names one first; the others stand in a run.
  const rows: (Group | Group[])[] = []; for (const g of groups) { const last = rows.at(-1); if (topic || (sizes.get(g.topic) ?? 0) > LARGE) rows.push(g); else if (Array.isArray(last)) last.push(g); else rows.push([g]); }
  const head = (g: Group) => <h3 id={`topic-${g.topic}`}>{!single && <Sign field={g.list[0]!.domain} />}{g.topic === "also" ? t.also : label(l, "topics", g.topic)}</h3>;
  return <div className="explore-topics">{rows.map(r => Array.isArray(r) ? <div key={r[0]!.topic} className="explore-run">{r.map(g => <section key={g.topic} data-field={g.list[0]!.domain} aria-labelledby={`topic-${g.topic}`}>{head(g)}<ul>{g.list.map((w, k) => entry(w, k, "h4"))}</ul></section>)}</div>
    : <section key={r.topic} className="grid explore-large" data-field={r.list[0]!.domain} aria-labelledby={`topic-${r.topic}`}><div>{head(r)}{(() => { const all = topicsOf(l, r.list[0]!.domain).find(x => x.id === r.topic)?.n ?? 0; return !topic && all > (sizes.get(r.topic) ?? 0) && <a href={to(l, `explore/${r.list[0]!.domain}`, { topic: r.topic, view: "topics" })}>{t.all(all)}</a>; })()}</div>
      <ul>{r.list.map((w, k) => entry(w, k, "h4", k === 0 && r.topic !== "also"))}</ul></section>)}</div>;
}
const sizesOf = (list: readonly Item[]) => { const m = new Map<string, number>(); for (const w of list) m.set(w.topic, (m.get(w.topic) ?? 0) + 1); return m; };

/** A field introduces itself: facts, topics, where to begin, collections. Left out as soon as the reader filters. */
function Intro({ l, field, list }: { l: Locale; field: string; list: Item[] }) {
  const t = T[l], m = list.map(w => w.estimatedMinutes), topics = topicsOf(l, field), n = formatNumber(l, list.length);
  const first = FEATURED.flatMap(id => list.filter(w => w.id === id)), every = collections(l).filter(c => fieldOf(l, c) === field), sets = [...every].sort((a, b) => Number(isPath(b)) - Number(isPath(a)) || b.workflowIds.length - a.workflowIds.length).slice(0, 3);
  return <div className="wrap explore-intro" data-field={field}>
    <div className="grid"><div className="explore-say"><p className="lead">{t.intro(n, `${Math.min(...m)}`, formatMinutes(l, Math.max(...m)), topics[0]!.label, topics[0]!.n)}</p><Jump className="explore-jump" target="explore-results">{t.jump(n)}</Jump></div><div className="collections-cover" data-fill><Cover l={l} ids={list.map(w => w.id)} rows={2} width={760} height={160} marks /></div></div>
    <nav className="grid explore-topicnav" aria-labelledby="intro-topics"><div><h2 id="intro-topics">{t.topicNav}</h2><p className="muted">{t.both}</p></div><ul>{topics.map(x => <li key={x.id}><a href={to(l, `explore/${field}`, { topic: x.id })}>{x.label}<small><span className="said">, </span>{x.n}<span className="said"> workflow</span></small></a></li>)}</ul></nav>
    <div className="grid explore-begin"><section aria-labelledby="intro-first"><h2 id="intro-first">{t.start}</h2>{first.map(w => <Entry key={w.id} l={l} item={w} summary />)}</section>
      {sets.length > 0 && <section aria-labelledby="intro-sets"><div className="section-head"><h2 id="intro-sets">{t.sets}</h2>{every.length > sets.length && <a href={to(l, "collections")}>{pageTexts[l].home.allCollections(collections(l).length)}</a>}</div><ul>{sets.map(c => <li key={c.id} className="entry"><h3><a href={to(l, `collections/${c.id}`)}>{c.title}</a></h3><span className="facts"><Extent l={l} ids={c.workflowIds} /></span></li>)}</ul></section>}</div>
  </div>;
}
