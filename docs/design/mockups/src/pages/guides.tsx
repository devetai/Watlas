import { pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { collection, collections, definition, type Guide, guides, isPath, type Locale } from "../data";
import { Chain, type Kind, Mark, StepSign } from "../drawings";
import { curve, read, shade } from "../route";
import { useEffect } from "react";
import { Jump, to, usePlace } from "../router";
import { ButtonLink, Crumbs, Empty, Icon } from "../ui";
import { Extent, Links, pathName } from "./collections";

const T = {
  vi: { kinds: { start: "Bắt đầu", action: "Việc phải làm", decision: "Chỗ phải chọn", checkpoint: "Điểm kiểm tra", end: "Hoàn thành" }, sample: (n: string) => `Đường đi của “${n}”`, inside: "Trong bài này", other: "Hướng dẫn khác", previous: "Bài trước", next: "Bài tiếp theo", missing: "Chưa có hướng dẫn này", missingText: "Bài này không còn, hoặc chưa có bản dịch.", back: "Xem các hướng dẫn" },
  en: { kinds: { start: "Start", action: "Something to do", decision: "You choose", checkpoint: "You check", end: "Done" }, sample: (n: string) => `The route of “${n}”`, inside: "In this guide", other: "Other guides", previous: "Previous guide", next: "Next guide", missing: "This guide is not here", missingText: "It no longer exists, or it has no translation yet.", back: "See the guides" },
};
const More = ({ l }: { l: Locale }) => { const t = pageTexts[l].guides; return <nav aria-label={t.more}><h2>{t.more}</h2><ul>{[["explore", t.explore], ["collections", t.collections], ["my-workflows", t.saved]].map(([href, name]) => <li key={href}><a href={to(l, href)}>{name}</a></li>)}</ul></nav>; };

/** How to read a route, shown on a real one: each sign is named where it comes first. */
function Legend({ l }: { l: Locale }) {
  const w = definition(l, "debug-reproduction")!, g = read(w), last = g.rows.length - 1, xs = g.rows.map((_, i) => (i + .5) * 100), ys = g.offsets(g.rows, 42), seen = new Set<Kind>();
  return <figure className="guides-legend" data-field={w.domain}><svg viewBox={`0 -60 ${(last + 1) * 100} 120`} aria-hidden="true"><g className="shade">{shade(xs, ys, 8).map((d, i) => <path key={i} d={d} />)}</g>{ys.map((y, i) => <path key={i} d={curve(xs, y)} />)}<path className="trunk" d={g.trunk(xs)} />{w.nodes.map(s => <Mark key={s.id} kind={s.type} at={[xs[g.row[s.id]!]!, g.lane[s.id]! * 42]} scale={1.2} />)}</svg>
    <ol>{w.nodes.flatMap(s => { if (seen.has(s.type)) return []; seen.add(s.type); return [<li key={s.id} data-col={g.row[s.id]! + 1}><StepSign kind={s.type} size={22} />{T[l].kinds[s.type]}</li>]; })}</ol><figcaption>{T[l].sample(w.title)}</figcaption></figure>;
}

function List({ l }: { l: Locale }) {
  const t = pageTexts[l].guides;
  return <><header className="wrap grid guides-head"><h1>{t.title}</h1><p className="lead">{t.summary}</p></header>
    <div className="sheet"><div className="wrap"><Legend l={l} />{guides(l).map(g => <article key={g.id} className="grid guides-item"><div><h2><a href={to(l, `guides/${g.id}`)}>{g.title}</a></h2><p className="lead">{g.summary}</p>{g.sections.some(s => s.collectionIds) && <div className="guides-chains">{collections(l).filter(isPath).map(c => <Chain key={c.id} l={l} ids={c.workflowIds} step={6} />)}</div>}</div>
      <nav aria-label={`${T[l].inside}: ${g.title}`}><ol>{g.sections.map((s, i) => <li key={s.title}><a href={to(l, `guides/${g.id}`, { at: `section-${i + 1}` })}>{s.title}</a></li>)}</ol></nav></article>)}</div></div>
    <div className="wrap guides-more"><More l={l} /></div></>;
}

/** Paths named by a section, with their route: a list of four links would not say what they are. */
const Paths = ({ l, ids }: { l: Locale; ids: string[] }) => <ul className="guides-paths">{ids.map(id => { const c = collection(l, id)!; return <li key={id}><a href={to(l, `collections/${id}`)}>{pathName(c)}</a><Chain l={l} ids={c.workflowIds} step={6} /><span className="facts"><Extent l={l} ids={c.workflowIds} /></span></li>; })}</ul>;

function Reading({ l, g }: { l: Locale; g: Guide }) {
  const at = usePlace().query.get("at"); useEffect(() => { if (!at) return; // after the shell has moved a new page to its top
    const id = requestAnimationFrame(() => { const el = document.getElementById(at); el?.scrollIntoView(); el?.focus({ preventScroll: true }); }); return () => cancelAnimationFrame(id); }, [at]);
  const t = T[l], all = guides(l), i = all.indexOf(g), previous = all[i - 1], next = all[i + 1];
  return <>
    <header className="wrap grid guides-top"><Crumbs label={pageTexts[l].workflow.position} items={[[to(l, "guides"), pageTexts[l].guides.title]]} /><h1>{g.title}</h1><p className="lead">{g.summary}</p></header>
    <div className="sheet"><div className="wrap grid guides-page">
      <nav className="guides-inside" aria-labelledby="guides-inside"><p id="guides-inside">{t.inside}</p><ol>{g.sections.map((s, k) => <li key={s.title}><Jump target={`section-${k + 1}`}>{s.title}</Jump></li>)}</ol></nav>
      <article className="guides-text">{g.sections.map((s, k) => { const paths = (s.collectionIds ?? []).filter(id => { const c = collection(l, id); return c && isPath(c); }); return <section key={s.title} aria-labelledby={`section-${k + 1}`}><h2 id={`section-${k + 1}`} tabIndex={-1}>{s.title}</h2>{s.paragraphs.map(p => <p key={p}>{p}</p>)}
        {paths.length > 0 && <Paths l={l} ids={paths} />}<Links l={l} section={{ workflowIds: s.workflowIds, collectionIds: (s.collectionIds ?? []).filter(id => !paths.includes(id)) }} /></section>; })}</article>
    </div></div>
    <div className="wrap guides-more">{(previous || next) && <nav className="guides-turn" aria-label={t.other}>{previous && <a rel="prev" href={to(l, `guides/${previous.id}`)}><small><Icon name="back" />{t.previous}</small>{previous.title}</a>}{next && <a rel="next" href={to(l, `guides/${next.id}`)}><small>{t.next}<Icon name="next" /></small>{next.title}</a>}</nav>}<More l={l} /></div>
  </>;
}
export default function Guides() {
  const { locale: l, parts } = usePlace(), g = guides(l).find(x => x.id === parts[1]), t = T[l];
  return !parts[1] ? <List l={l} /> : g ? <Reading key={g.id} l={l} g={g} /> : <div className="wrap collections-missing"><h1>{t.missing}</h1><Empty level="p" title={t.missingText} actions={<ButtonLink href={to(l, "guides")}>{t.back}</ButtonLink>} /></div>;
}
