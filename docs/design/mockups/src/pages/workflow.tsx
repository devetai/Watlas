import { progressSummary } from "@watlas/workflow-core";
import { Fragment } from "react";
import { exploreTexts } from "../../../../../apps/web/src/i18n/explore";
import { formatMinutes, type Locale } from "../../../../../apps/web/src/i18n/locale";
import { pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { storageTexts } from "../../../../../apps/web/src/i18n/storage";
import { workspaceTexts } from "../../../../../apps/web/src/i18n/workspace";
import { LICENSE_EXCEPTIONS } from "../../../../../apps/web/src/lib/license-exceptions";
import { CopyLink } from "../copy";
import { collections, definition, isPath, item, label, placesOf, type Workflow } from "../data";
import { StepSign } from "../drawings";
import { kindName, stops, mapModel, Strip, WideMap } from "../map";
import { nodeById, optionInto, read } from "../route";
import { go, to, usePlace } from "../router";
import { begin, progress, useStore, visited } from "../store";
import { Bookmark, Button, ButtonLink, Crumbs, Entry, Notice, steps } from "../ui";

const T = {
  vi: { lost: "Không có workflow này", resume: "Tiếp tục workflow", reading: "Đọc trước", tools: "Công cụ", length: "Độ dài", at: (n: string) => `Bạn đang ở bước “${n}”`, done: "Bạn đã hoàn thành workflow này.", check: "Kiểm tra tiến độ", ways: (n: number) => n > 1 ? `một điểm chọn, ${n} nhánh` : "không rẽ nhánh", if: "Nếu", go: "đi thẳng đến", branch: "Nhánh", required: "bắt buộc", asks: (n: number) => `Giữa đường bạn chọn một trong ${n} nhánh:` },
  en: { lost: "There is no such workflow", resume: "Continue the workflow", reading: "Read ahead", tools: "Tools", length: "Length", at: (n: string) => `You are at the step “${n}”`, done: "You have completed this workflow.", check: "Check your progress", ways: (n: number) => n > 1 ? `one choice, ${n} branches` : "no branches", if: "If", go: "goes straight to", branch: "Branch", required: "required", asks: (n: number) => `Along the way you choose one of ${n} branches:` },
};

export default function WorkflowDetail() {
  const { locale: l, parts: [, id = ""] } = usePlace(), w = definition(l, id);
  return w ? <Detail l={l} w={w} /> : <div className="wrap workflow-lost"><h1>{T[l].lost}</h1><ButtonLink href={to(l, "explore")}>{pageTexts[l].saved.explore}</ButtonLink></div>;
}


function Detail({ l, w }: { l: Locale; w: Workflow }) {
  useStore(); const demo = usePlace().query.get("demo"), x = T[l], f = exploreTexts[l].facets, t = pageTexts[l].workflow, ws = workspaceTexts[l], facts = item(l, w.id)!, g = read(w);
  const saved = progress(w, l), { session } = saved, done = session?.status === "completed", sum = session && progressSummary(w, session);
  const work = to(l, `workflows/${w.id}/work`, demo ? { demo } : {}), places = placesOf(l, w.id), groups = collections(l).filter(c => !isPath(c) && c.workflowIds.includes(w.id)), related = facts.relatedIds.map(r => item(l, r)).filter(r => !!r), except = LICENSE_EXCEPTIONS[w.id]?.[l];
  const m = mapModel(w, null), decision = w.nodes.find(n => n.type === "decision");
  /** One click: begins and opens the first step. */
  const start = () => { begin(w); visited(w.id); go(work); };
  const tools = facts.tools.map(o => label(l, "tools", o)).join(", ");
  return <article className="workflow" data-field={w.domain}>
    <div className="wrap">
      <Crumbs label={t.position} items={[[to(l), t.library], [to(l, `explore/${w.domain}`), label(l, "domains", w.domain)], [to(l, `explore/${w.domain}`, { topic: facts.topic }), label(l, "topics", facts.topic)]]} />
      <div className="grid workflow-head">
        <div className="workflow-what">
          <h1 lang={facts.lang}>{w.title}</h1>
          <p className="lead" lang={facts.lang}>{facts.summary}</p>
          <dl className="workflow-facts"><div><dt>{x.length}</dt><dd>{steps(l, w.id)}</dd></div><div><dt>{f.duration}</dt><dd>{formatMinutes(l, w.estimatedMinutes)}</dd></div><div><dt>{f.difficulty}</dt><dd>{label(l, "difficulties", facts.difficulty)}</dd></div>{tools && <div><dt>{x.tools}</dt><dd>{tools}</dd></div>}</dl>
          {saved.requiresReset && <Notice kind="warning">{storageTexts[l].damaged}</Notice>}
          <div className="workflow-act">{saved.requiresReset ? <ButtonLink href={work}>{x.check}</ButtonLink> : session ? <ButtonLink href={work} iconEnd="next">{done ? ws.jumpDone : x.resume}</ButtonLink> : <><Button iconEnd="next" onClick={start}>{ws.start}</Button><ButtonLink href={work} look="plain">{x.reading}</ButtonLink></>}
            {session && <p>{done ? x.done : <>{x.at(nodeById(w, session.activeNodeId).label)}. {sum!.total === null ? ws.done(sum!.completed) : ws.progress(sum!.completed, sum!.total)}.</>}</p>}</div>
          <div className="workflow-keep"><Bookmark l={l} item={w} named /><CopyLink l={l} /></div>
        </div>
        <div className="workflow-ends"><section className="workflow-dash"><h2>{t.outputs}</h2><ul lang={facts.lang}>{facts.outputs.map(o => <li key={o}>{o}</li>)}</ul></section><section className="workflow-dash"><h2>{t.prerequisites}</h2><ul lang={facts.lang}>{facts.prerequisites.map(o => <li key={o}>{o}</li>)}</ul></section></div>
      </div>
      <div className="workflow-drawing"><WideMap l={l} w={w} session={session} names="choice" slot={g.ways.length > 3 ? 3.9 : g.ways.length > 2 ? 4.4 : 5.5} label={`${steps(l, w.id)}, ${x.ways(g.ways.length)}`} /></div>
      <div className="workflow-small"><Strip w={w} session={session} still />{decision && <p>{x.asks(g.ways.length)} <em>{decision.label}</em></p>}</div>
    </div>
    <div className="sheet"><div className="wrap grid workflow-body">
      <section className="workflow-steps" aria-labelledby="steps"><h2 id="steps">{t.steps}</h2>
        <ol>{stops(m).map(stop => { if (stop.pass) return null; const n = stop.node; if (n.type === "start" || n.type === "end") return null; const option = m.passes.some(p => p.target === n.id) ? undefined : optionInto(w, n.id), inside = !g.shared(n.id);
          return <li key={n.id} data-branch={inside || undefined}><StepSign kind={n.type} size={26} /><div lang={facts.lang}><h3>{n.label}</h3>{(n.type !== "action" || option) && <p className="workflow-kind">{[n.type !== "action" && kindName(l, n.type), option && `${x.branch} “${option}”`].filter(Boolean).join(" · ")}</p>}
            {n.options && <ul className="workflow-options">{n.options.map(o => <li key={o.id}>{x.if} <em>{o.label}</em>: {nodeById(w, w.edges.find(e => e.source === n.id && e.option === o.id)!.target).label}</li>)}</ul>}
            {n.checklist && <ul className="workflow-checks workflow-dash">{n.checklist.map(c => <li key={c.id}>{c.label}{c.required && <span className="said"> ({x.required})</span>}</li>)}</ul>}</div></li>; })}</ol></section>
      <div className="workflow-more">
        {places.length + groups.length > 0 && <section className="workflow-places"><h2>{pageTexts[l].collections.title}</h2>{places.map(({ path, at }) => { const following = path.workflowIds[at + 1], n = following && item(l, following); return <p key={path.id}>{t.place(at + 1, path.workflowIds.length)}<a href={to(l, `collections/${path.id}`)}>{path.title}</a>{n && <>{t.next}<a href={to(l, `workflows/${n.id}`)}>{n.title}</a></>}</p>; })}{groups.length > 0 && <p>{t.collections}{groups.map((c, i) => <Fragment key={c.id}>{i > 0 && ", "}<a href={to(l, `collections/${c.id}`)}>{c.title}</a></Fragment>)}</p>}</section>}
        {related.length > 0 && <section className="workflow-related"><h2 id="related-workflows">{t.related}</h2><ul>{related.map(r => <li key={r.id}><Entry l={l} item={r} /></li>)}</ul></section>}
        {except && <p className="workflow-rights">{t.rights}, <strong>{t.except}{except}</strong>. <a href={to(l, "about")}>{t.terms}</a></p>}
      </div>
    </div></div>
  </article>;
}
