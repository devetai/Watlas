/** Every shared part in every state, light and dark beside each other. Hover, focus and press are held by classes made from the real rules, so the board cannot drift away from the parts. */
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { savedTexts } from "../../../../../apps/web/src/i18n/saved";
import { searchTexts } from "../../../../../apps/web/src/i18n/search";
import { workspaceTexts } from "../../../../../apps/web/src/i18n/workspace";
import { collections, definition, item, items, label, type Locale } from "../data";
import { Chain, Cover, Figure, type Kind, StepSign, type StepState } from "../drawings";
import { usePlace } from "../router";
import baseCss from "../styles/base.css" with { type: "text" };
import uiCss from "../styles/ui.css" with { type: "text" };
import { Bookmark, Button, ButtonLink, Callout, Check, Chip, Choice, Code, ConfirmBody, Crumbs, Empty, Entry, Facts, Field, IconButton, Key, Loading, Notice, Options, Progress, SearchField, Select, Sign, Switch, Toast } from "../ui";

const forced = `${baseCss}${uiCss}`.replace(/\/\*[\s\S]*?\*\//g, "").split("}").flatMap(rule => { const cut = rule.split("{"), [selector, values] = cut.slice(-2); return cut.length > 1 && /:(hover|focus-visible|focus-within|active)\b/.test(selector!) ? [`${selector!.replace(/:hover\b/g, ".is-hover").replace(/:focus-(visible|within)\b/g, ".is-focus").replace(/:active\b/g, ".is-active")}{${values}}`] : []; }).join("\n");
type Force = "hover" | "focus" | "active";
const TEXT = {
  vi: { title: "Bảng thành phần", intro: "Mỗi thành phần ở mọi trạng thái, nền sáng và nền tối cạnh nhau.", light: "Nền sáng", dark: "Nền tối", usual: "bình thường", hover: "trỏ vào", focus: "bàn phím", active: "nhấn", locked: "đang khóa", busy: "đang chạy", on: "đang chọn", off: "tắt", missing: "còn thiếu", error: "có lỗi", filled: "đã nhập",
    actions: "Nút và liên kết", fields: "Ô nhập và bộ lọc", choices: "Lựa chọn và checklist", lists: "Workflow trong danh sách", covers: "Bộ sưu tập và lộ trình", route: "Bước và đường đi", reading: "Nội dung của một bước", messages: "Thông báo và trạng thái", confirm: "Hỏi trước khi xóa",
    locks: "Còn 1 mục bắt buộc cần đánh dấu.", name: "Tên tệp sao lưu", hint: "Chỉ nhận tệp .json do Watlas tạo.", wrong: "Tệp này không phải bản sao lưu của Watlas.", choose: "Lỗi có lặp ổn định không?", open: "chưa làm", activeStep: "đang ở đây", done: "đã xong", skipped: "không đi",
    kinds: { start: "Bắt đầu", action: "Thực hiện", decision: "Quyết định", checkpoint: "Điểm kiểm tra", end: "Kết thúc" } as Record<Kind, string>, prompt: "Viết ba tiêu đề cho bài về kiểm thử hồi quy.\nMỗi tiêu đề dưới 60 ký tự, không hứa điều bài không có.", warn: "Không chạy lệnh này trên dữ liệu thật.", tip: "Đọc nhãn trước, màu sau.", expect: "Một ca tái hiện nhỏ nhất và một ca đối chứng không lỗi.", keep: "Không, giữ nguyên", view: "Cách xem", topic: "Theo chủ đề", compare: "So sánh", any: "tất cả", yes: ["Lỗi lặp ổn định", "Lỗi gián đoạn"], steps: ["Thu nhỏ ca tái hiện", "Thu tín hiệu lỗi gián đoạn"], item: "Đã lưu ca lỗi tối thiểu và giả thuyết được đối chiếu", second: "Đã ghi phiên bản và môi trường", third: "Đã có ca đối chứng không lỗi" },
  en: { title: "Component board", intro: "Every part in every state, light and dark beside each other.", light: "Light", dark: "Dark", usual: "default", hover: "hover", focus: "keyboard", active: "pressed", locked: "locked", busy: "working", on: "selected", off: "off", missing: "missing", error: "error", filled: "filled",
    actions: "Buttons and links", fields: "Fields and filters", choices: "Choices and checklists", lists: "Workflows in a list", covers: "Collections and paths", route: "Steps and routes", reading: "Content of a step", messages: "Messages and states", confirm: "Before something is deleted",
    locks: "1 required item left to check off.", name: "Backup file name", hint: "Only .json files made by Watlas.", wrong: "This file is not a Watlas backup.", choose: "Does the bug repeat reliably?", open: "to do", activeStep: "you are here", done: "done", skipped: "not taken",
    kinds: { start: "Start", action: "Action", decision: "Decision", checkpoint: "Checkpoint", end: "End" } as Record<Kind, string>, prompt: "Write three titles for an article about regression tests.\nEach under 60 characters, with no promise the article does not keep.", warn: "Do not run this command on real data.", tip: "Read the label first, the color second.", expect: "The smallest case that fails, and one that does not.", keep: "No, keep it", view: "View", topic: "By topic", compare: "Compare", any: "all", yes: ["It repeats reliably", "It comes and goes"], steps: ["Reduce the failing case", "Collect signals"], item: "The smallest failing case is saved and the hypothesis compared", second: "Version and environment are written down", third: "A case that does not fail is ready" },
};
/** One part with the name of its state. `force` holds a state on the control and everything around it, as a real pointer does. */
function Spec({ name, force, at = "button, a, input, select", wide, children }: { name: string; force?: Force; at?: string; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!force) return; const target = ref.current!.querySelector(at); for (let e = target; e && e !== ref.current; e = e.parentElement) if (force === "hover" || e === target || e.matches(".search-field")) e.classList.add(`is-${force}`); }, [force, at]);
  return <div className="board-spec" data-wide={wide || undefined}><div ref={ref}>{children}</div><p>{name}</p></div>;
}
const nothing = () => {};

export default function Board() {
  const { locale: l } = usePlace(), t = TEXT[l];
  const parts: [string, (p: { l: Locale }) => ReactNode][] = [[t.actions, Actions], [t.fields, Fields], [t.choices, Choices], [t.lists, Lists], [t.covers, Covers], [t.route, Route], [t.reading, Reading], [t.messages, Messages], [t.confirm, Confirming]];
  return <div className="board"><style>{forced}</style><header className="wrap"><h1>{t.title}</h1><p className="lead">{t.intro}</p></header>
    {parts.map(([name, Part]) => <section key={name}><h2 className="wrap">{name}</h2><div className="board-pair">{(["light", "dark"] as const).map(theme => <div key={theme} data-theme={theme} className="board-side" role="group" aria-label={`${name}: ${t[theme]}`}><Part l={l} /></div>)}</div></section>)}</div>;
}
function Actions({ l }: { l: Locale }) {
  const t = TEXT[l], w = workspaceTexts[l], help = useId(), states: [string, Force?][] = [[t.usual], [t.hover, "hover"], [t.focus, "focus"], [t.active, "active"]];
  return <>{(["main", "plain", "text"] as const).map(look => <div key={look} className="board-row">{states.map(([name, force]) => <Spec key={name} name={name} force={force}><Button look={look} iconEnd={look === "main" ? "next" : undefined} icon={look === "text" ? "reset" : undefined}>{look === "main" ? savedTexts[l].resume : look === "plain" ? w.map : w.reset}</Button></Spec>)}
    {look === "main" && <><Spec name={t.locked}><Button aria-disabled aria-describedby={help}>{w.complete}</Button><p id={help} className="board-help">{t.locks}</p></Spec><Spec name={t.busy}><Button busy>{savedTexts[l].retry}</Button></Spec></>}</div>)}
    <div className="board-row"><Spec name={t.usual}><IconButton icon="close" label={w.closeMap} /></Spec><Spec name={t.hover} force="hover"><IconButton icon="copy" label={w.copy} /></Spec><Spec name={t.on}><IconButton icon="saved" label={savedTexts[l].saved} aria-pressed /></Spec><Spec name={t.focus} force="focus"><IconButton icon="search" label={searchTexts[l].submit} /></Spec><Spec name={t.usual}><Crumbs label={l === "vi" ? "Vị trí trang" : "Breadcrumb"} items={[[`#/${l}/explore`, l === "vi" ? "Khám phá" : "Explore"], [`#/${l}/explore/ai`, "AI"]]} /></Spec><Spec name={t.hover} force="hover"><p><a href={`#/${l}/guides`}>{l === "vi" ? "Hướng dẫn" : "Guides"}</a></p></Spec></div></>;
}
function Fields({ l }: { l: Locale }) {
  const t = TEXT[l], s = searchTexts[l], options = ["ai", "development", "content-creation"].map(id => ({ id, label: label(l, "domains", id) })), area = l === "vi" ? "Lĩnh vực" : "Area";
  return <><div className="board-row"><Spec name={t.usual} wide><SearchField label={s.label} placeholder={s.placeholder} /></Spec><Spec name={`${t.filled}, ${t.focus}`} force="focus" wide><SearchField label={s.label} hideLabel defaultValue={l === "vi" ? "kiểm thử" : "test"} action={<Button icon="search">{s.submit}</Button>} /></Spec></div>
    <div className="board-row"><Spec name={t.usual} wide><Field label={t.name} hint={t.hint} defaultValue="watlas-2026-12.json" /></Spec><Spec name={t.error} wide><Field label={t.name} hint={t.hint} error={t.wrong} defaultValue="notes.json" /></Spec><Spec name={t.off} wide><Field label={t.name} disabled defaultValue="watlas-2026-12.json" /></Spec></div>
    <div className="board-row"><Spec name={t.usual}><Select label={area} any={t.any} options={options} /></Spec><Spec name={t.on}><Select label={area} any={t.any} options={options} defaultValue="development" /></Spec><Spec name={t.usual}><Chip onRemove={nothing} removeLabel="AI">AI</Chip></Spec><Spec name={t.hover} force="hover"><Chip onRemove={nothing} removeLabel="Development">Development</Chip></Spec></div></>;
}
function Choices({ l }: { l: Locale }) {
  const t = TEXT[l], w = workspaceTexts[l], name = useId(), [view, setView] = useState<"topic" | "compare">("topic"), views = [{ id: "topic" as const, label: t.topic }, { id: "compare" as const, label: t.compare }];
  return <div className="board-two"><fieldset className="checklist"><legend>{w.checklist}</legend><Check label={t.second} note={w.required} defaultChecked /><Check label={t.item} note={w.required} /><Check label={t.third} note={`${w.required}, ${t.missing}`} missing /><Check label={t.second} note={t.locked} checked readOnly disabled /></fieldset>
    <div><fieldset className="choices"><legend>{t.choose}</legend>{t.yes.map((x, i) => <Choice key={x} name={name} label={x} note={w.leadsTo(t.steps[i]!)} defaultChecked={!i} />)}</fieldset>
      <div className="board-row"><Spec name={t.on}><Switch label={t.view} value={view} options={views} onChange={setView} /></Spec><Spec name={t.on}><Options label={t.view} value={view} options={views} onChange={setView} /></Spec></div></div></div>;
}
function Lists({ l }: { l: Locale }) {
  const t = TEXT[l], all = items(l), long = [...all].sort((a, b) => b.title.length - a.title.length)[0]!, at = (d: string) => all.find(w => w.domain === d)!;
  return <><Entry l={l} item={at("ai")} lead summary field /><div className="board-two board-list"><Entry l={l} item={at("development")} field save /><Entry l={l} item={long} summary /><Spec name={t.hover} force="hover" at="h3 a"><Entry l={l} item={at("content-creation")} field /></Spec><Spec name={t.focus} force="focus" at="h3 a"><Entry l={l} item={at("development")} /></Spec></div></>;
}
function Covers({ l }: { l: Locale }) {
  const cs = collections(l).slice(0, 2), path = collections(l).find(c => c.id.startsWith("path-")) ?? collections(l)[2]!;
  return <><div className="board-two">{cs.map(c => <div key={c.id} data-field={definition(l, c.workflowIds[0]!)!.domain} className="board-cover"><Cover l={l} ids={c.workflowIds} height={150} /><h3>{c.title}</h3></div>)}</div><div className="board-path"><h3>{path.title}</h3><Chain l={l} ids={path.workflowIds} /></div></>;
}
function Route({ l }: { l: Locale }) {
  const t = TEXT[l], w = workspaceTexts[l], kinds: Kind[] = ["start", "action", "decision", "checkpoint", "end"], states: [StepState, string][] = [["open", t.open], ["active", t.activeStep], ["done", t.done], ["skipped", t.skipped]];
  return <><table className="board-steps" data-field="development"><thead><tr><td />{kinds.map(k => <th key={k} scope="col">{t.kinds[k]}</th>)}</tr></thead><tbody>{states.map(([s, name]) => <tr key={s}><th scope="row">{name}</th>{kinds.map(k => <td key={k}><StepSign kind={k} state={s} /></td>)}</tr>)}</tbody></table>
    <div className="board-gauges"><Progress label={w.progressBar} text={w.progress(2, 5)} field="development" states={["done", "done", "active", "open", "open"]} /><Progress label={w.progressBar} text={w.done(1)} field="ai" states={["done", "active", "maybe", "maybe"]} /></div>
    <div className="board-row">{items(l).slice(0, 3).map(x => <Spec key={x.id} name={x.title}><Figure w={definition(l, x.id)!} step={16} /></Spec>)}</div>
    <div className="board-row"><Sign field="ai" /> <Sign field="development" /> <Sign field="content-creation" /><Facts l={l} item={item(l, items(l)[0]!.id)!} field /></div></>;
}
function Reading({ l }: { l: Locale }) {
  const t = TEXT[l], b = workspaceTexts[l].blocks;
  return <div className="prose"><Callout kind="Warning" title={b.Warning!}><p>{t.warn}</p></Callout><Code l={l} lang="bash" value={"git bisect start\ngit bisect bad\ngit bisect good v2.4.0\ngit bisect run node --test test/cart.test.mjs --test-name-pattern \"totalQuantity\""} /><Callout kind="ExpectedOutput" title={b.ExpectedOutput!}><p>{t.expect}</p></Callout><Code l={l} title={b.PromptBlock} value={t.prompt} prompt /><Callout kind="Tip" title={b.Tip!}><p>{t.tip}</p></Callout></div>;
}
function Messages({ l }: { l: Locale }) {
  const w = workspaceTexts[l], s = savedTexts[l], q = searchTexts[l], one = items(l)[0]!;
  return <><div className="board-stack"><Notice>{w.updated}</Notice><Notice kind="success">{w.kept}</Notice><Notice kind="warning">{w.blocked}</Notice><Notice kind="error" title={q.failed.split(". ")[0]} actions={<><Button look="text">{q.retry}</Button><Button look="text">{q.reload}</Button></>}>{q.failed.split(". ")[1]}</Notice><Toast l={l} t={{ id: 1, text: s.removed(one.title), undo: nothing }} /></div>
    <div className="board-two"><Empty title={s.noProgress} actions={<ButtonLink look="plain" href={`#/${l}/explore`}>{w.explore}</ButtonLink>} /><Loading>{q.loading}</Loading></div><div className="board-row"><Bookmark l={l} item={one} named /><span><Key>J</Key> <Key>K</Key> <Key>X</Key></span></div></>;
}
function Confirming({ l }: { l: Locale }) { const s = savedTexts[l], [q, ...rest] = s.confirmForget(items(l)[0]!.title).split("? "); return <div className="board-confirm confirm"><ConfirmBody title={`${q}?`} action={s.forget} cancel={TEXT[l].keep} onConfirm={nothing} onClose={nothing}>{rest.join("? ")}</ConfirmBody></div>; }
