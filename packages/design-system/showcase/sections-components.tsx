import { useId, useState } from "react";
import { Chain } from "../src/cartography/chain";
import { Cover } from "../src/cartography/cover";
import { Figure } from "../src/cartography/figure";
import { HeroRoute } from "../src/cartography/hero-route";
import { LargeRoute } from "../src/cartography/large-route";
import { stepRange, wayCount } from "../src/cartography/route";
import { RouteKey } from "../src/cartography/route-key";
import { SignLegend } from "../src/cartography/sign-legend";
import { StepSign } from "../src/cartography/step-sign";
import { Strand } from "../src/cartography/strand";
import { Strip } from "../src/cartography/strip";
import { WideRoute } from "../src/cartography/wide-route";
import { BookmarkButton } from "../src/components/bookmark-button";
import { Checklist } from "../src/components/checklist";
import { Checkpoint } from "../src/components/checkpoint";
import { CollectionCover } from "../src/components/collection-cover";
import { CollectionEntry, CollectionGroup } from "../src/components/collection-entry";
import { CollectionForm } from "../src/components/collection-forms";
import { DashList } from "../src/components/dash-list";
import { DecisionOptions } from "../src/components/decision-options";
import { ErrorState } from "../src/components/error-state";
import { Facts } from "../src/components/facts";
import { FieldNav } from "../src/components/field-nav";
import { PageNav } from "../src/components/page-nav";
import { PathOrder } from "../src/components/path-order";
import { PathBrief } from "../src/components/path-brief";
import { PathEntry } from "../src/components/path-entry";
import { PathRow } from "../src/components/path-row";
import { ProgressSummary } from "../src/components/progress-summary";
import { Related } from "../src/components/related";
import { Resume } from "../src/components/resume";
import { SearchDialog } from "../src/components/search-dialog";
import { SearchGroup, SearchResult } from "../src/components/search-result";
import { SectionLinks } from "../src/components/section-links";
import { SiteFooter } from "../src/components/site-footer";
import { SiteHeader } from "../src/components/site-header";
import { StepAction } from "../src/components/step-action";
import { StepHeading } from "../src/components/step-heading";
import { StepTurn } from "../src/components/step-turn";
import { TopicNav } from "../src/components/topic-nav";
import { WorkflowEntry } from "../src/components/workflow-entry";
import { SaveEntry } from "../src/components/workflow-entry-save";
import { WorkflowLead } from "../src/components/workflow-lead";
import { WorkflowState } from "../src/components/workflow-state";
import { WorkflowRow, WorkflowTable } from "../src/components/workflow-table";
import { Button, ButtonLink } from "../src/primitives/button";
import { Empty } from "../src/primitives/empty";
import { Key } from "../src/primitives/key";
import { Loading } from "../src/primitives/loading";
import type { FieldId } from "../src/primitives/sign";
import type { ThemeChoice } from "../src/theme/theme";
import type { SectionInfo } from "./app";
import { type Collection, collection, type Locale, MIDWAY, nameOf, routeOf, samplesOf, statesAt, stepOf, stepsOf, type Workflow, workflow } from "./data";
import { Part, Row, Scroll, Spec, Two } from "./spec";
import { STATE, texts } from "./texts";

type P = { locale: Locale };
const nothing = () => {};
const FIELDS: readonly FieldId[] = ["ai", "development", "content-creation"];
const LIBRARY = ["debug-reproduction", "prompt-improvement", "technical-blog", "rag-design", "agent-or-fixed-workflow"];
const href = (id: string) => `#${id}`;

const lengthOf = (locale: Locale, item: Workflow) => texts[locale].steps([...new Set(stepRange(item.graph))].join("–"));
function factsOf(locale: Locale, item: Workflow, field?: boolean) {
  const t = texts[locale];
  return <Facts field={field ? { id: item.field, name: nameOf(locale, item.field) } : undefined}>{lengthOf(locale, item)}{t.minutes(item.minutes)}{nameOf(locale, item.difficulty)}</Facts>;
}
/** A bookmark that works, so that both states can be seen. */
function Save({ locale, item, words }: P & { item: Workflow; words?: boolean }) {
  const t = texts[locale];
  const [saved, setSaved] = useState(false);
  return words
    ? <BookmarkButton saved={saved} words={saved ? t.savedWords : t.saveWords} workflow={item.title} onToggle={setSaved} />
    : <BookmarkButton saved={saved} label={`${saved ? t.saved : t.save}: ${item.title}`} onToggle={setSaved} />;
}
const doing = (locale: Locale, size?: "medium") => <WorkflowState size={size} sign={<StepSign kind="action" state="active" size={size ? 22 : 20} />}>{texts[locale].inProgress}</WorkflowState>;
const finished = (locale: Locale) => <WorkflowState sign={<StepSign kind="end" state="done" size={20} />}>{texts[locale].done}</WorkflowState>;

type EntryLook = { size?: "lead" | "title"; summary?: boolean; field?: boolean; save?: boolean; split?: boolean; level?: "h3" | "h4" };
function Entry({ locale, id, size, summary, field, save, split, level }: P & EntryLook & { id: string }) {
  const item = workflow(locale, id);
  const words = {
    title: item.title,
    href: href(id),
    lang: item.lang,
    field: item.field,
    summary: summary ? item.summary : undefined,
    figure: <Figure graph={item.graph} field={item.field} step={size ? 20 : undefined} />,
    facts: factsOf(locale, item, field),
    level,
  };
  if (size) return <WorkflowLead {...words} size={size} />;
  return save ? <SaveEntry {...words} save={<Save locale={locale} item={item} />} split={split} /> : <WorkflowEntry {...words} />;
}

function Workflows({ locale }: P) {
  const t = texts[locale];
  const heading = useId();
  const why = useId();
  const [sorted, setSorted] = useState<{ column: "title" | "topic" | "difficulty" | "minutes"; direction: "ascending" | "descending" }>({ column: "minutes", direction: "ascending" });
  return (
    <>
      <Part
        name="WorkflowEntry, SaveEntry, WorkflowLead"
        path="components/workflow-entry"
        note="Tên là liên kết, phần còn lại giúp chọn. lead và title: mỗi khung nhìn một lần. SaveEntry: có nút lưu."
        code={`<SaveEntry\n  title={workflow.title}\n  href={address}\n  field={workflow.domain}\n  figure={<Figure graph={workflow} field={workflow.domain} />}\n  facts={<Facts>{"5 bước"}{"45 phút"}{"Trung cấp"}</Facts>}\n  save={<BookmarkButton saved={saved} label={"Lưu: " + workflow.title} onToggle={save} />}\n/>`}
      >
        <Entry locale={locale} id="debug-reproduction" size="title" summary field />
        <Entry locale={locale} id="rag-design" size="lead" summary field />
        <Two>
          <Entry locale={locale} id="prompt-improvement" summary field save />
          <div><Entry locale={locale} id="technical-blog" summary />{doing(locale)}</div>
          <Spec name={STATE.hover} held="hover" at="h3 a"><Entry locale={locale} id="agent-or-fixed-workflow" field /></Spec>
          <Spec name={STATE.focus} held="focus" at="h3 a"><Entry locale={locale} id="debug-reproduction" /></Spec>
        </Two>
        <Entry locale={locale} id="technical-blog" summary field save split />
      </Part>
      <Part name="Facts" path="components/facts" note="Mỗi phần tử con là một dữ kiện." code={`<Facts field={{ id: "ai", name: "AI" }}>{"5 bước"}{"45 phút"}</Facts>`}><Row>{LIBRARY.slice(0, 3).map(id => <span key={id}>{factsOf(locale, workflow(locale, id), true)}</span>)}</Row></Part>
      <Part name="BookmarkButton" path="components/bookmark-button" note="Nhấn thử để xem trạng thái đã lưu." code={`<BookmarkButton saved={saved} label="Lưu: Tái hiện lỗi" onToggle={save} />\n<BookmarkButton saved={saved} words="Lưu workflow" workflow="Tái hiện lỗi" lockedBy="why" onToggle={save} />`}>
        <Row><Save locale={locale} item={workflow(locale, "rag-design")} /><Save locale={locale} item={workflow(locale, "rag-design")} words /><Spec name={STATE.on}><BookmarkButton saved words={t.savedWords} workflow={workflow(locale, "rag-design").title} onToggle={nothing} /></Spec></Row>
        <Row>
          <Spec name={STATE.locked}><BookmarkButton saved={false} label={`${t.save}: ${workflow(locale, "rag-design").title}`} lockedBy={why} onToggle={nothing} /><BookmarkButton saved={false} words={t.saveWords} workflow={workflow(locale, "rag-design").title} lockedBy={why} onToggle={nothing} /><p id={why} className="show-small muted">{t.lockedSave}</p></Spec>
          <Spec name={STATE.busy}><BookmarkButton saved={false} words={t.saveWords} workflow={workflow(locale, "rag-design").title} busy onToggle={nothing} /></Spec>
        </Row>
      </Part>
      <Part name="WorkflowState" path="components/workflow-state" note="Người đọc đã làm đến đâu." code={`<WorkflowState sign={<StepSign kind="action" state="active" size={20} />}>Đang làm, xong 2/5 bước</WorkflowState>`}><Row>{doing(locale)}{finished(locale)}{doing(locale, "medium")}</Row></Part>
      <Part
        name="WorkflowTable, WorkflowRow"
        path="components/workflow-table"
        note="Hộp hẹp hơn 46rem thì thành danh sách; chủ đề hiện từ 66rem."
        code={`<WorkflowTable labelledBy="results" heads={heads} sorted={sorted} onSort={sort}>\n  <WorkflowRow title={…} href={…} field={…} topic={…} difficulty={…} minutes={…} summary={…} save={…} />\n</WorkflowTable>`}
      >
        <div>
          <h4 id={heading} className="said">Workflow</h4>
          <WorkflowTable labelledBy={heading} heads={t.heads} sorted={sorted} onSort={column => { if (column !== "save") setSorted(now => ({ column, direction: now.column === column && now.direction === "ascending" ? "descending" : "ascending" })); }}>
            {LIBRARY.map((id, i) => {
              const item = workflow(locale, id);
              return (
                <WorkflowRow
                  key={id}
                  title={item.title}
                  href={href(id)}
                  lang={item.lang}
                  field={{ id: item.field, name: nameOf(locale, item.field) }}
                  topic={nameOf(locale, item.topic ?? "")}
                  difficulty={nameOf(locale, item.difficulty)}
                  minutes={t.minutes(item.minutes)}
                  summary={item.summary}
                  save={<Save locale={locale} item={item} />}
                  state={i === 0 ? doing(locale) : i === 1 ? finished(locale) : undefined}
                />
              );
            })}
          </WorkflowTable>
        </div>
      </Part>
      <Part name="Related" path="components/related" note="Danh sách ngắn bên cạnh." code={`<Related title="Workflow liên quan">{related.map(w => <WorkflowEntry key={w.id} … />)}</Related>`}>
        <Related title={t.related}>{["prompt-improvement", "rag-design"].map(id => <Entry key={id} locale={locale} id={id} />)}</Related>
      </Part>
    </>
  );
}

const sizeOf = (locale: Locale, set: Collection) => {
  const minutes = set.workflowIds.reduce((sum, id) => sum + workflow(locale, id).minutes, 0);
  return <Facts>{texts[locale].workflows(set.workflowIds.length)}{texts[locale].minutes(minutes)}</Facts>;
};
function CollectionSample({ locale, place, size }: P & { place: number; size: "large" | "medium" | "text" }) {
  const set = collection(locale, place);
  const routes = set.workflowIds.map(routeOf);
  const large = size === "large";
  return (
    <CollectionEntry
      title={set.title}
      href={href(set.id)}
      lang={set.lang}
      field={routes[0]?.field}
      summary={size === "medium" ? undefined : set.summary}
      facts={sizeOf(locale, set)}
      size={size}
      cover={size !== "text" && (
        <CollectionCover field={routes[0]?.field} fill={large} size={large ? "large" : "small"}>
          <Cover routes={routes} rows={large ? 3 : 2} width={large ? 740 : 530} height={large ? 300 : 112} marks={large} on={large ? "field" : undefined} />
        </CollectionCover>
      )}
    />
  );
}
function Collections({ locale }: P) {
  const t = texts[locale];
  const path = collection(locale, 3);
  const routes = path.workflowIds.map(routeOf);
  const row = { title: path.title, href: href(path.id), lang: path.lang, facts: sizeOf(locale, path) };
  const [first, last] = [workflow(locale, path.workflowIds[0] ?? ""), workflow(locale, path.workflowIds.at(-1) ?? "")];
  return (
    <>
      <Part name="CollectionEntry, CollectionGroup, CollectionForm" path="components/collection-entry" note="Một bộ lớn, hai bộ vừa, rồi các dòng chữ. Bìa vẽ từ chính các workflow bên trong." code={`<CollectionGroup>\n  <CollectionEntry\n    title={set.title}\n    href={address}\n    size="large"\n    cover={<CollectionCover field="development" fill size="large"><Cover routes={routes} marks on="field" /></CollectionCover>}\n    facts={<Facts>{"4 workflow"}</Facts>}\n  />\n</CollectionGroup>`}>
        <CollectionGroup><CollectionSample locale={locale} place={0} size="large" /><CollectionSample locale={locale} place={1} size="medium" /><CollectionSample locale={locale} place={2} size="medium" /><CollectionSample locale={locale} place={3} size="text" /></CollectionGroup>
        <CollectionForm form="row"><CollectionSample locale={locale} place={1} size="medium" /><CollectionSample locale={locale} place={2} size="medium" /></CollectionForm>
      </Part>
      <Part name="PathRow, PathEntry, PathBrief" path="components/path-row" note="Một lộ trình trong danh sách ở Home. PathEntry ở trang Bộ sưu tập, PathBrief trong bài đọc." code={`<ul>\n  <PathRow title={path.title} href={address} chain={<Chain routes={routes} step={9} />} facts={<Facts>{"7 workflow"}</Facts>} />\n</ul>`}>
        <ul><PathRow {...row} chain={<Chain routes={routes} step={9} />} note={<>{t.from} <a href={href(first.id)}>{first.title}</a> {t.until} <a href={href(last.id)}>{last.title}</a></>} /></ul>
        <ul><PathEntry {...row} summary={path.summary} chain={<Chain routes={routes} step={9} />} workflows={path.workflowIds.map(id => { const item = workflow(locale, id); return { href: href(id), title: item.title, lang: item.lang }; })} /></ul>
        <ul><PathBrief {...row} chain={<Chain routes={routes} step={6} />} /></ul>
      </Part>
      <Part name="PathOrder" path="components/path-order" note="Các workflow của một lộ trình, từ đầu đến cuối." code={`<PathOrder steps={workflows.map(w => ({ id: w.id, field: w.domain, strand: <Strand graph={w} field={w.domain} />, entry: <WorkflowEntry … /> }))} />`}>
        <PathOrder steps={["debug-reproduction", "prompt-improvement", "technical-blog"].map(id => ({ id, field: routeOf(id).field, strand: <Strand graph={routeOf(id).graph} field={routeOf(id).field} />, entry: <Entry locale={locale} id={id} summary save /> }))} />
      </Part>
      <Part name="SectionLinks" path="components/section-links" note="Lời dẫn ở cuối một câu trả lời hoặc một chương." code={`<SectionLinks links={[{ href, title, field: "ai" }]} />`}>
        <SectionLinks links={[...LIBRARY.slice(0, 2).map(id => { const item = workflow(locale, id); return { href: href(id), title: item.title, field: item.field }; }), { href: href("set"), title: collection(locale, 0).title }]} />
      </Part>
    </>
  );
}

function Finding({ locale }: P) {
  const t = texts[locale];
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const items = LIBRARY.map(id => workflow(locale, id));
  const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const found = items.filter(item => plain(item.title).includes(plain(value.trim())));
  const fields = { name: t.fields, results: FIELDS.map((id, i) => ({ id, href: href(id), title: nameOf(locale, id), field: id, more: t.workflows([26, 25, 15][i] ?? 0) })) };
  const groups = found.length && value.trim() ? [{ name: "Workflow", total: String(found.length), results: found.map(item => ({ id: item.id, href: href(item.id), title: item.title, lang: item.lang, more: factsOf(locale, item, true) })) }] : [fields];
  const none = value.trim() !== "" && !found.length;
  const topics = ["debugging", "prompt-engineering", "technical-writing", "rag", "ai-agents"].map((id, i) => ({ href: href(id), name: nameOf(locale, id), count: String(9 - i) }));
  const links = [{ href: href("all"), name: t.all.charAt(0).toUpperCase() + t.all.slice(1), count: "66" }, ...FIELDS.map((field, i) => ({ href: href(field), name: nameOf(locale, field), count: String([26, 25, 15][i]), field, current: field === "ai" }))];
  return (
    <>
      <Part name="FieldNav" path="components/field-nav" note="Ba lĩnh vực với số workflow." code={`<FieldNav label="Lĩnh vực" items={[{ href, name: "AI", count: "26", field: "ai", current: true }]} />`}><FieldNav label={t.field} items={links} /></Part>
      <Part name="TopicNav" path="components/topic-nav" note="Điện thoại hiện tám chủ đề lớn nhất." code={`<TopicNav topics={[{ href, name: "Gỡ lỗi", count: "9" }]} unit="workflow" />`}><TopicNav topics={topics} unit={t.unit} /><TopicNav topics={topics} unit={t.unit} large all={{ href: "#explore", label: t.explore }} /></Part>
      <Part name="PageNav" path="components/page-nav" note="Mục lục của trang dài. Chỗ đến cần tabIndex -1." code={`<PageNav title="Trong bài này" items={[{ href: "#section-1", label: "Bắt đầu từ đâu" }]} />`}><PageNav title={t.inside} items={t.sections.map((label, i) => ({ href: `#section-${i + 1}`, label }))} /></Part>
      <Part name="SearchDialog" path="components/search-dialog" note="Phím mũi tên chọn, Enter mở, Escape đóng. Tìm thế nào là việc của trang." code={`<SearchDialog open={open} onClose={close} value={q} onChange={setQ} groups={groups} labels={labels} status={count} onFollow={go} />`}>
        <Row><Button look="plain" icon="search" onClick={() => setOpen(true)}>{t.search}</Button></Row>
        <SearchDialog
          open={open}
          onClose={() => setOpen(false)}
          value={value}
          onChange={setValue}
          onFollow={() => setOpen(false)}
          groups={groups}
          labels={{ region: t.search, field: t.find, placeholder: t.placeholder, hint: t.hint, clear: t.clear, close: t.close, results: t.results }}
          status={value.trim() ? (none ? t.nothing(value) : `${found.length} workflow`) : ""}
          message={none && <Empty title={t.nothing(value)} level="p">{t.nothingTip}</Empty>}
          foot={value.trim() && !none && <a href="#explore">{t.filter}</a>}
          keys={<><span><Key>↑</Key> <Key>↓</Key> {t.keyMove}</span><span><Key>Enter</Key> {t.keyOpen}</span></>}
        />
      </Part>
      <Part name="SearchGroup, SearchResult" path="components/search-result" note="Các dòng của hộp tìm kiếm." code={`<SearchGroup name="Workflow" total="24"><SearchResult id="r0" href={href} title={title} selected onPoint={point} onFollow={follow} /></SearchGroup>`}>
        <div role="listbox" aria-label={t.results}>
          <SearchGroup name="Workflow" total="24">{items.slice(0, 2).map((item, i) => <SearchResult key={item.id} id={`sample-${i}`} href={href(item.id)} title={item.title} lang={item.lang} more={factsOf(locale, item, true)} selected={i === 0} onPoint={nothing} onFollow={event => event.preventDefault()} />)}</SearchGroup>
          <SearchGroup name={t.fields}><SearchResult id="sample-2" href={href("ai")} title="AI" field="ai" more={t.workflows(26)} selected={false} onPoint={nothing} onFollow={event => event.preventDefault()} /></SearchGroup>
        </div>
      </Part>
    </>
  );
}

function Steps({ locale }: P) {
  const t = texts[locale];
  const kinds = ["start", "action", "decision", "checkpoint", "end"] as const;
  const states = [["open", "chưa làm"], ["active", "đang ở đây"], ["done", "đã xong"], ["skipped", "không đi"]] as const;
  const decision = stepOf(locale, "reproducible");
  const targets = ["isolate", "instrument"];
  const options = (decision.options ?? []).map((option, i) => ({ id: option.id, label: option.label, leadsTo: stepOf(locale, targets[i] ?? "").label }));
  const [chosen, setChosen] = useState<string>();
  // The parent of a locked group has a real handler, so a press that gets through is seen.
  const [ahead, setAhead] = useState<string>();
  const why = useId();
  const list = (stepOf(locale, "verify").checklist ?? []).map(item => ({ id: item.id, label: item.label, note: t.required, checked: false }));
  const [ticks, setTicks] = useState<Record<string, boolean>>({ comparison: true });
  const [asked, setAsked] = useState(false);
  const items = list.map(item => { const checked = ticks[item.id] === true; const missing = asked && !checked; return { ...item, checked, missing, note: missing ? t.missing : t.required }; });
  const confirmed = ticks.confirm === true;
  const toggle = (id: string, checked: boolean) => setTicks(now => ({ ...now, [id]: checked }));
  const open = items.filter(item => !item.checked).length;
  return (
    <>
      <Part name="SignLegend" path="cartography/sign-legend" note="Đầu trang Hướng dẫn: dạy cách đọc một đường đi trên một workflow thật. Hẹp thì tên thành danh sách." code={`<SignLegend graph={workflow} field={workflow.domain} names={{ start: "Bắt đầu", action: "Việc phải làm", decision: "Chỗ phải chọn", checkpoint: "Điểm kiểm tra", end: "Hoàn thành" }} caption="Đường đi của …" />`}>
        <SignLegend graph={routeOf("debug-reproduction").graph} field={routeOf("debug-reproduction").field} names={texts[locale].kinds} caption={workflow(locale, "debug-reproduction").title} />
      </Part>
      <Part name="StepSign" path="cartography/step-sign" note="Hình nói loại bước, cách tô nói trạng thái." code={`<StepSign kind="decision" state="active" />`}>
        <Scroll label="StepSign: các trạng thái"><table className="show-steps" data-field="development">
          <thead><tr><td />{kinds.map(kind => <th key={kind} scope="col">{t.kinds[kind]}</th>)}</tr></thead>
          <tbody>{states.map(([state, name]) => <tr key={state}><th scope="row">{name}</th>{kinds.map(kind => <td key={kind}><StepSign kind={kind} state={state} /></td>)}</tr>)}</tbody>
        </table></Scroll>
      </Part>
      <Part name="StepHeading" path="components/step-heading" note="Nhận bàn phím khi bước khác hiện ra." code={`<StepHeading ref={heading} title={step.label} note="Bước 3 · Thực hiện" />`}><StepHeading title={stepOf(locale, "isolate").label} note={t.stepNote} /></Part>
      <Part name="StepTurn" path="components/step-turn" note="Đọc bước trước và sau. Không đổi tiến độ." code={`<StepTurn label="Các bước" previous={{ label: "Bước trước", title, onSelect }} wait="Bước sau tùy nhánh bạn chọn." />`}>
        <StepTurn label={t.stepsNav} previous={{ label: t.previousStep, title: decision.label, onSelect: nothing }} next={{ label: t.nextStep, title: stepOf(locale, "verify").label, onSelect: nothing }} />
        <StepTurn label={`${t.stepsNav} 2`} previous={{ label: t.previousStep, title: stepOf(locale, "capture").label, onSelect: nothing }} wait={t.wait} />
      </Part>
      <Part name="DecisionOptions" path="components/decision-options" note="Một lần nhấn là quyết định." code={`<DecisionOptions label="Chọn nhánh" options={options} leadsLabel="Dẫn đến:" chosen={chosen} chosenLabel="Đã chọn" onChoose={choose} />`}>
        <Two>
          <DecisionOptions label={t.branch} options={options} leadsLabel={t.leadsLabel} lang={locale} chosen={chosen} chosenLabel={t.chosen} onChoose={setChosen} />
          <DecisionOptions label={t.branch} options={options} leadsLabel={t.leadsLabel} lang={locale} chosen="stable" chosenLabel={t.chosen} onChoose={nothing} />
          <div><DecisionOptions label={t.branch} options={options} leadsLabel={t.leadsLabel} lang={locale} chosenLabel={t.chosen} chosen={ahead} onChoose={setAhead} lockedBy={why} /><p id={why} className="show-small show-below muted">{t.lockedChoice}</p></div>
        </Two>
      </Part>
      <Part name="Checklist" path="components/checklist" note="Việc cần làm của một bước." code={`<Checklist legend="Checklist" items={items} onToggle={toggle} />`}>
        <Two>
          <div className="show-stack"><Checklist legend={t.checklist} items={items} onToggle={toggle} /><StepAction label={t.complete} missing={open ? t.locked : undefined} ready={t.ready} onPress={() => setAsked(open > 0)} /></div>
          <Checklist legend={t.checklist} items={list.map(item => ({ ...item, checked: true }))} onToggle={nothing} disabled />
        </Two>
      </Part>
      <Part name="Checkpoint" path="components/checkpoint" note="Kết thúc bằng một xác nhận." code={`<Checkpoint legend="Checklist" items={items} onToggle={toggle} confirm={{ label: "Tôi đã so kết quả với checklist", checked, onChange }} />`}>
        <Checkpoint legend={t.checkpoint} items={list.slice(0, 1).map(item => ({ ...item, checked: true }))} onToggle={nothing} confirm={{ label: t.confirmResult, note: t.required, checked: confirmed, onChange: checked => toggle("confirm", checked) }} />
      </Part>
      <Part name="StepAction" path="components/step-action" note="Khóa khi còn thiếu, và nói thiếu gì. Nhấn vào nút khóa để trang chỉ chỗ thiếu." code={`<StepAction label="Hoàn thành bước" missing={missing} ready="Đã đủ điều kiện." onPress={complete} />`}>
        <Two><StepAction label={t.complete} missing={t.locked} ready={t.ready} onPress={nothing} /><StepAction label={t.complete} ready={t.ready} onPress={nothing} /><StepAction label={t.complete} note={t.ready} onPress={nothing} /></Two>
      </Part>
      <Part name="DashList" path="components/dash-list" note="Kết quả và điều cần có. quiet: chi tiết dưới một điểm, như checklist của một bước." code={`<DashList items={workflow.outputs} />`}><DashList items={stepsOf(locale).outputs} /><div className="dash-quiet"><DashList quiet items={stepsOf(locale).outputs} /></div></Part>
    </>
  );
}

function Under({ locale }: P) {
  const t = texts[locale];
  const item = workflow(locale, "debug-reproduction");
  const states = statesAt(item.graph, MIDWAY.done, MIDWAY.active);
  const at = stepOf(locale, MIDWAY.active).label;
  return (
    <>
      <Part name="Resume" path="components/resume" note="Workflow của lần trước, ở đầu trang." code={`<Resume label="Đang làm dở" field={field} sign={<StepSign kind="action" state="active" size={40} />} at="Bạn đang ở bước “…”" title={title} count="Đã xong 2/5 bước" action={<ButtonLink href={href}>Tiếp tục</ButtonLink>} />`}>
        <Resume label={t.resume} field={item.field} sign={<StepSign kind="action" state="active" size={40} />} at={<>{t.here} “{at}”</>} title={item.title} count={t.doneCount} others={{ href: "#mine", label: t.others }} action={<ButtonLink href="#work" iconEnd="next">{t.resume}</ButtonLink>} />
      </Part>
      <Part name="ProgressSummary" path="components/progress-summary" note="Một hàng của Workflow của tôi." code={`<ul><ProgressSummary title={title} href={href} field={field} at={…} strip={<Strip graph={graph} field={field} states={states} />} count="2/5 bước" actions={…} /></ul>`}>
        <ul>
          {["debug-reproduction", "prompt-improvement"].map((id, i) => {
            const one = workflow(locale, id);
            return <ProgressSummary key={id} title={one.title} href={href(id)} field={one.field} at={<>{t.here} <em>{i ? one.first : at}</em></>} strip={<Strip graph={one.graph} field={one.field} states={i ? statesAt(one.graph, [one.graph.entryNode], one.graph.nodes[1]?.id) : states} />} count={i ? t.notYet : t.progress} actions={<><ButtonLink look="plain" href="#work">{t.resume}</ButtonLink><Button look="text">{t.forget}</Button></>} />;
          })}
        </ul>
      </Part>
    </>
  );
}

function Header({ locale }: P) {
  const t = texts[locale];
  const [theme, setTheme] = useState<ThemeChoice>("system");
  return (
    <>
      <Part name="SiteHeader" path="components/site-header" note="Trang nằm đè lên dải: <main class=“page” tabindex=“-1”>. Khi không có script, menu điện thoại mở sẵn." code={`<SiteHeader pages={pages} fields={fields} saved={saved} search={search} language={language} theme={theme} … />\n<main id="main" class="page" tabindex="-1">…</main>`}>
        <div className="show-shell">
          <SiteHeader
            skip={{ href: "#shell", label: t.skip }}
            home={{ href: "#home", label: t.brand }}
            navLabel={t.nav}
            pages={[{ href: "#explore", label: t.explore, current: "location" }, { href: "#collections", label: t.collections }, { href: "#guides", label: t.guides }, { href: "#about", label: t.about }]}
            fields={FIELDS.map(id => ({ id, href: href(id), label: nameOf(locale, id), current: id === "ai" }))}
            saved={{ href: "#mine", label: t.mine }}
            resume={{ href: "#work", label: `${t.resume}: ${workflow(locale, "debug-reproduction").title}` }}
            search={{ label: t.search, onOpen: nothing }}
            language={locale === "vi" ? { href: "#en", lang: "en", name: "English" } : { href: "#vi", lang: "vi", name: "Tiếng Việt" }}
            theme={{ label: t.theme, value: theme, names: t.themes, onChange: setTheme }}
            menuLabel="Menu"
          />
          <div className="page show-page" />
        </div>
      </Part>
      <Part name="SiteFooter" path="components/site-footer" code={`<SiteFooter home={home} navLabel="Cuối trang" pages={pages} language={language} note={note} legal={<>Nội dung theo CC BY-SA 4.0. <a href={terms}>Điều khoản</a></>} />`}>
        <SiteFooter
          home={{ href: "#home", label: t.brand }}
          navLabel={t.footNav}
          pages={[{ href: "#explore", label: t.explore }, { href: "#collections", label: t.collections }, { href: "#guides", label: t.guides }, { href: "#about", label: t.about }]}
          language={locale === "vi" ? { href: "#en", lang: "en", name: "English" } : { href: "#vi", lang: "vi", name: "Tiếng Việt" }}
          note={t.footNote}
          legal={<>{t.rights} <a href="#terms">{t.terms}</a></>}
        />
      </Part>
    </>
  );
}

function MapSection({ locale }: P) {
  const t = texts[locale];
  const { field, graph } = routeOf("debug-reproduction");
  const states = statesAt(graph, MIDWAY.done, MIDWAY.active);
  const names = Object.fromEntries(stepsOf(locale).nodes.map(node => [node.id, node.label]));
  const branches = Object.fromEntries(graph.edges.filter(edge => edge.option).map(edge => [edge.id, stepOf(locale, edge.source).options?.find(option => option.id === edge.option)?.label ?? ""]));
  const [view, setView] = useState<string>(MIDWAY.active);
  const sample = samplesOf(locale).find(({ id }) => id === "automation-design");
  const title = workflow(locale, "debug-reproduction").title;
  return (
    <>
      <Part name="WideRoute" path="cartography/wide-route" note="Trang chi tiết: câu hỏi và các nhánh." code={`<WideRoute graph={workflow} field={workflow.domain} label="5 bước, một điểm chọn" names="choice" steps={names} branches={branches} />`}>
        <Scroll wide label={`WideRoute: ${t.branch}`}><WideRoute graph={graph} field={field} label={`${title}: ${wayCount(graph)}`} names="choice" steps={names} branches={branches} /></Scroll>
        <Scroll wide label={`WideRoute: ${t.hereWord}`}><WideRoute graph={graph} field={field} states={states} label={`${t.here} ${names[MIDWAY.active]}`} names="here" here={t.hereWord} /></Scroll>
      </Part>
      <Part name="LargeRoute" path="cartography/large-route" note="Mỗi bước là một nút để đọc trước." code={`<LargeRoute graph={workflow} field={workflow.domain} states={states} label="Sơ đồ" steps={steps} branches={branches} view={view} onOpen={open} />`}>
        <Scroll wide label="LargeRoute: sơ đồ">
          <LargeRoute
            graph={graph}
            field={field}
            states={states}
            label={t.mapTitle}
            steps={Object.fromEntries(graph.nodes.map(node => [node.id, { name: names[node.id] ?? "", said: t.kinds[node.type], here: node.id === MIDWAY.active ? t.hereWord : undefined }]))}
            branches={Object.fromEntries(Object.entries(branches).map(([id, name]) => [id, { name, said: name }]))}
            view={view}
            onOpen={setView}
          />
        </Scroll>
      </Part>
      <Part name="HeroRoute" path="cartography/hero-route" note="Đầu trang Home: nằm ngang khi đủ rộng, đứng khi hẹp. Một đến ba nhánh, mỗi nhánh có bước riêng." code={`<HeroRoute graph={workflow} field={workflow.domain} titleId="sample" title={title} label="Các bước" steps={names} options={options} facts={facts} marks={{ decision: "Hình thoi: chỗ phải chọn", checkpoint: "Tam giác: điểm kiểm tra" }} />`}>
        {sample && <HeroRoute graph={routeOf(sample.id).graph} field={routeOf(sample.id).field} titleId="hero-sample" title={workflow(locale, sample.id).title} label={t.mapTitle} steps={sample.steps} options={sample.options} facts={<ButtonLink href="#work" iconEnd="next">{t.resume}</ButtonLink>} marks={{ decision: t.kinds.decision, checkpoint: t.kinds.checkpoint }} />}
      </Part>
      <Part name="Strip, RouteKey" note="cartography/strip và cartography/route-key: toàn cảnh trên màn hình hẹp, và chú giải.">
        <Strip graph={graph} field={field} states={states} width={700} scale={1} />
        <RouteKey open field={field} title={t.key} steps={(["action", "decision", "checkpoint"] as const).map(kind => ({ kind, name: t.kinds[kind] }))} lines={(["done", "next", "ahead", "alternative"] as const).map(state => ({ state, name: t.lines[state] }))} />
      </Part>
    </>
  );
}

function Trouble({ locale }: P) {
  const t = texts[locale];
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Part name="ErrorState" path="components/error-state" note="Luôn có cách thử lại." code={`<ErrorState title="Không tải được bộ tìm kiếm" retry={{ label: "Thử lại", onPress: load }}>Danh sách workflow vẫn dùng được.</ErrorState>`}>
        <ErrorState title={t.failedTitle} retry={{ label: t.retry, busy, onPress: () => setBusy(true) }} others={<Button look="text">{t.reload}</Button>}>{t.failed}</ErrorState>
      </Part>
      <Part name="Đang tải một danh sách"><Loading lines={6}>{t.loading}</Loading></Part>
      <Part name="Không có gì phù hợp"><Empty title={t.nothing(t.query)} actions={FIELDS.map(id => <ButtonLink key={id} look="plain" href={href(id)}>{nameOf(locale, id)}</ButtonLink>)}>{t.nothingTip}</Empty></Part>
      <Part name="Cả trang còn trống"><Empty large level="h3" title={t.none} actions={<ButtonLink href="#explore" iconEnd="next">{t.explore}</ButtonLink>}>{t.noneHow}</Empty></Part>
    </>
  );
}

export const componentSections: readonly SectionInfo[] = [
  { id: "workflows", title: "Workflow trong danh sách", Content: Workflows },
  { id: "collections", title: "Bộ sưu tập và lộ trình", Content: Collections },
  { id: "finding", title: "Tìm và duyệt", Content: Finding },
  { id: "steps", title: "Bước và việc cần làm", Content: Steps },
  { id: "progress", title: "Đang làm dở", ground: true, Content: Under },
  { id: "map", title: "Sơ đồ", ground: true, Content: MapSection },
  { id: "shell", title: "Đầu trang và chân trang", ground: true, Content: Header },
  { id: "trouble", title: "Lỗi, đang tải, chưa có gì", Content: Trouble },
];
