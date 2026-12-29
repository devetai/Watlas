import { formatMinutes, formatNumber } from "../../../../../apps/web/src/i18n/locale";
import { pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { type Collection, collection, collections, definition, DOMAINS, guides, isPath, item, label, type Locale } from "../data";
import { Chain, Cover, StepSign, Strand } from "../drawings";
import { type Standing, useStandings } from "../reader";
import { nodeById } from "../route";
import { Jump, to, usePlace } from "../router";
import { ButtonLink, Crumbs, Empty, Entry, Progress, Sign } from "../ui";
import { CopyLink } from "../copy";

const T = {
  vi: { hour: "giờ", start: (n: number) => `Bắt đầu từ workflow ${n}`, go: (n: number) => `Tiếp tục workflow ${n}`, next: (n: number) => `Làm tiếp workflow ${n}`, resume: "Tiếp tục", progress: (a: number, b: number) => `Đã xong ${a}/${b} workflow`, all: "Bạn đã đi hết lộ trình này.", done: "Đã xong", active: (a: number, b: string) => `Đang làm, xong ${a}/${b} bước`, inside: "Đọc thêm trong bộ này", missing: "Chưa có bộ sưu tập này", missingText: "Bộ này không còn, hoặc chưa có bản dịch.", back: "Xem các bộ sưu tập", total: "Tổng thời lượng", free: "Không cần theo thứ tự. Mở đúng workflow của việc đang làm." },
  en: { hour: "h", start: (n: number) => `Start with workflow ${n}`, go: (n: number) => `Continue workflow ${n}`, next: (n: number) => `Go on to workflow ${n}`, resume: "Continue", progress: (a: number, b: number) => `${a} of ${b} workflows done`, all: "You have finished this path.", done: "Done", active: (a: number, b: string) => `In progress, ${a} of ${b} steps done`, inside: "Read more in this collection", missing: "This collection is not here", missingText: "It no longer exists, or it has no translation yet.", back: "See the collections", total: "Total time", free: "No fixed order. Open the workflow that fits the task you have now." },
};
/** The heading says that these are paths; the title does not have to repeat it. */
export const pathName = (c: { title: string }) => { const s = c.title.replace(/^(Lộ\strình|Learning path):\s*/, ""); return s[0]!.toUpperCase() + s.slice(1); };
const minutes = (l: Locale, ids: readonly string[]) => ids.reduce((s, id) => s + (item(l, id)?.estimatedMinutes ?? 0), 0);
const time = (l: Locale, m: number) => m < 60 ? formatMinutes(l, m) : `${formatNumber(l, Math.floor(m / 60))} ${T[l].hour}${m % 60 ? ` ${formatMinutes(l, m % 60)}` : ""}`;
/** How large a collection is: number of workflows and their time together. */
export const Extent = ({ l, ids }: { l: Locale; ids: readonly string[] }) => <><span>{pageTexts[l].collections.size(ids.length)}</span><span>{time(l, minutes(l, ids))}</span></>;
/** The field of most workflows in a collection. */
export const fieldOf = (l: Locale, c: Collection) => { const n = (d: string) => c.workflowIds.filter(id => item(l, id)?.domain === d).length; return [...DOMAINS].sort((a, b) => n(b) - n(a))[0]!; };

/** A thematic collection. The cover is drawn from its workflows; without one it is a line of text. */
export const CoverLink = ({ l, c, size, level: H = "h3" }: { l: Locale; c: Collection; size: "large" | "medium" | "none"; level?: "h3" | "h4" }) => <article className="collections-item entry" data-size={size} data-field={fieldOf(l, c)}>
  {size !== "none" && isPath(c) ? <Chain l={l} ids={c.workflowIds} step={6.5} /> : size !== "none" && <div className="collections-cover" data-fill={size === "large" || undefined}>{size === "large" ? <Cover l={l} ids={c.workflowIds} rows={c.workflowIds.length > 6 ? 4 : 3} width={740} height={300} marks /> : <Cover l={l} ids={c.workflowIds} rows={2} width={530} height={112} />}</div>}
  <H><a href={to(l, `collections/${c.id}`)}>{c.title}</a></H>{size !== "medium" && <p>{c.summary}</p>}<div className="facts"><Extent l={l} ids={c.workflowIds} /></div></article>;

function List({ l }: { l: Locale }) {
  const t = pageTexts[l].collections, all = collections(l), paths = all.filter(isPath), sets = all.filter(c => !isPath(c)).sort((a, b) => b.workflowIds.length - a.workflowIds.length), choose = guides(l).some(g => g.id === "choose-learning-path");
  // A small library is one group: three groups with one collection each would only be headings.
  const groups = sets.length < 8 ? [{ id: "", list: sets }] : DOMAINS.map(d => ({ id: d as string, list: sets.filter(c => fieldOf(l, c) === d) }));
  return <>
    <header className="wrap grid collections-head" data-paths={paths.length > 0 || undefined}><h1>{t.title}</h1><p className="lead">{t.summary}</p></header>
    {paths.length > 0 && <div className="sheet"><section className="wrap" aria-labelledby="collections-paths"><div className="section-head"><h2 id="collections-paths">{t.paths}</h2>{choose && <a href={to(l, "guides/choose-learning-path")}>{t.choosePath}</a>}</div>
      <ul className="collections-paths">{paths.map(c => <li key={c.id} className="grid"><div><h3><a href={to(l, `collections/${c.id}`)}>{pathName(c)}</a></h3><p>{c.summary}</p><p className="facts"><Extent l={l} ids={c.workflowIds} /></p></div>
        <div><Chain l={l} ids={c.workflowIds} step={9} /><ol>{c.workflowIds.map(id => { const w = item(l, id)!; return <li key={id}><a href={to(l, `workflows/${id}`)}>{w.title}</a></li>; })}</ol></div></li>)}</ul></section></div>}
    <section className="wrap collections-sets" aria-labelledby="collections-goals"><h2 id="collections-goals">{t.goals}</h2>
      {groups.map(({ id, list }, g) => <section key={id} aria-labelledby={id && `collections-${id}`} aria-label={id ? undefined : t.goals}>{id && <h3 id={`collections-${id}`} data-field={id}><Sign field={id} />{label(l, "domains", id)}</h3>}
        <div className="grid collections-group" data-form={["left", "right", "column"][g]}>{list.map((c, i) => <CoverLink key={c.id} l={l} c={c} level={id ? "h4" : "h3"} size={i === 0 ? "large" : i < 3 && g < 2 ? "medium" : "none"} />)}</div></section>)}
    </section>
  </>;
}

const State = ({ l, s }: { l: Locale; s?: Standing }) => s ? <p className="collections-state"><StepSign kind={s.session.status === "completed" ? "end" : nodeById(s.w, s.session.activeNodeId).type} state={s.session.status === "completed" ? "done" : "active"} size={22} />{s.session.status === "completed" ? T[l].done : <a href={to(l, `workflows/${s.w.id}/work`)}>{T[l].active(s.done, s.total)}</a>}</p> : null;

/** Other collections that share workflows with this one, most first: the rule of the site (relatedCollections). */
const related = (l: Locale, c: Collection) => collections(l).filter(x => x.id !== c.id).map(x => ({ x, n: x.workflowIds.filter(id => c.workflowIds.includes(id)).length })).filter(r => r.n).sort((a, b) => b.n - a.n).slice(0, 3).map(r => r.x);

function Detail({ l, id }: { l: Locale; id: string }) {
  const t = pageTexts[l].collections, own = T[l], c = collection(l, id), standings = useStandings(l);
  if (!c) return <div className="wrap collections-missing"><h1>{own.missing}</h1><Empty level="p" title={own.missingText} actions={<ButtonLink href={to(l, "collections")}>{own.back}</ButtonLink>} /></div>;
  const path = isPath(c), ids = c.workflowIds, states = ids.map(x => standings.get(x)), done = states.filter(s => s?.session.status === "completed").length, touched = states.some(Boolean), active = states.find(s => s?.session.status === "in-progress"), open = active?.w.id ?? (path ? ids.find((x, i) => states[i]?.session.status !== "completed") : undefined), at = open ? ids.indexOf(open) + 1 : 0, close = related(l, c), [first, ...rest] = c.sections ?? [];
  const total = <dl><dt>{own.total}</dt><dd>{time(l, minutes(l, ids))}</dd></dl>;
  return <>
    <header className="wrap collections-top"><Crumbs label={pageTexts[l].workflow.position} items={[[to(l, "collections"), t.title]]} />
      <div className="grid"><div className="collections-title"><h1>{c.title}</h1><p className="lead">{c.summary}</p>
        {touched && <Progress label={c.title} text={own.progress(done, ids.length)} states={states.map(s => s?.session.status === "completed" ? "done" : s ? "active" : "open")} field={fieldOf(l, c)} />}
        <div className="collections-actions">{open ? <><ButtonLink href={to(l, `workflows/${open}${active ? "/work" : ""}`)} iconEnd="next">{!path ? own.resume : (active ? own.go : touched ? own.next : own.start)(at)}<span className="said">: {item(l, open)!.title}</span></ButtonLink><span className="collections-next" aria-hidden="true">{item(l, open)!.title}</span></> : path && <p>{own.all}</p>}<CopyLink l={l} /></div></div>
        {!path && <div className="collections-cover" data-fill data-field={fieldOf(l, c)}><Cover l={l} ids={ids} rows={ids.length > 6 ? 4 : 3} width={530} height={290} marks /></div>}</div>
      {path && <Chain l={l} ids={ids} step={9} />}
    </header>
    <div className="sheet">{path ? <section className="wrap grid collections-list" aria-labelledby="collections-list">
      <div className="collections-side"><h2 id="collections-list">{t.order}</h2><p>{t.orderNote}</p>{total}</div>
      <ol className="collections-order">{ids.map((x, i) => { const w = item(l, x)!; return <li key={x} data-field={w.domain}><b aria-hidden="true">{i + 1}</b>{i < ids.length - 1 && <Strand w={definition(l, x)!} />}<div><Entry l={l} item={w} summary save /><State l={l} s={states[i]} /></div></li>; })}</ol>
      {first && <div className="collections-enter"><section aria-labelledby="section-1"><h3 id="section-1" tabIndex={-1}>{first.title}</h3><Answer l={l} s={first} /></section>
        {rest.length > 0 && <nav aria-label={own.inside}><p>{own.inside}</p><ul>{rest.map((s, i) => <li key={s.title}><Jump target={`section-${i + 2}`}>{s.title}</Jump></li>)}</ul></nav>}</div>}
    </section> : <section className="wrap" aria-labelledby="collections-list">
      <div className="collections-bar"><div><h2 id="collections-list">{t.list}</h2><p>{own.free}</p></div>{total}</div>
      <ul className="collections-open">{ids.map((x, i) => <li key={x}><Entry l={l} item={item(l, x)!} summary save field={item(l, x)!.domain !== fieldOf(l, c)} /><State l={l} s={states[i]} /></li>)}</ul>
    </section>}</div>
    {first && <div className="wrap collections-questions">
      {!path && <section className="grid" aria-labelledby="section-1"><h2 id="section-1" tabIndex={-1}>{first.title}</h2><Answer l={l} s={first} /></section>}
      <div>{rest.map((s, i) => <section key={s.title} aria-labelledby={`section-${i + 2}`}><h2 id={`section-${i + 2}`} tabIndex={-1}>{s.title}</h2><Answer l={l} s={s} /></section>)}</div>
    </div>}
    {close.length > 0 && <section className="wrap grid collections-related" aria-labelledby="collections-related"><h2 id="collections-related">{t.related}</h2><div data-n={close.length}>{close.map(x => <CoverLink key={x.id} l={l} c={x} size={close.length > 1 ? "medium" : "none"} />)}</div></section>}
  </>;
}
const Answer = ({ l, s }: { l: Locale; s: NonNullable<Collection["sections"]>[number] }) => <div>{s.paragraphs.map(p => <p key={p}>{p}</p>)}<Links l={l} section={s} /></div>;
/** The closing links of an editorial section. */
export const Links = ({ l, section }: { l: Locale; section: { workflowIds?: string[]; collectionIds?: string[] } }) => { const links = [...(section.workflowIds ?? []).flatMap(id => { const w = item(l, id); return w ? [{ href: to(l, `workflows/${id}`), title: w.title, field: w.domain as string }] : []; }), ...(section.collectionIds ?? []).flatMap(id => { const c = collection(l, id); return c ? [{ href: to(l, `collections/${id}`), title: c.title, field: "" }] : []; })];
  return links.length ? <ul className="collections-links">{links.map(x => <li key={x.href}>{x.field && <Sign field={x.field} />}<a href={x.href}>{x.title}</a></li>)}</ul> : null; };

export default function Collections() { const { locale: l, parts } = usePlace(); return parts[1] ? <Detail l={l} id={parts[1]} /> : <List l={l} />; }
