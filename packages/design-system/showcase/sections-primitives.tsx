import { useId, useState } from "react";
import { Breadcrumb } from "../src/primitives/breadcrumb";
import { Button, ButtonLink, type ButtonLook } from "../src/primitives/button";
import { Callout } from "../src/primitives/callout";
import { Checkbox } from "../src/primitives/checkbox";
import { Chip } from "../src/primitives/chip";
import { ChoiceGroup } from "../src/primitives/choice";
import { Code } from "../src/primitives/code";
import { ConfirmDialog, ConfirmQuestion } from "../src/primitives/confirm-dialog";
import { Dialog } from "../src/primitives/dialog";
import { DialogHead } from "../src/primitives/dialog-head";
import { Dropdown } from "../src/primitives/dropdown";
import { Empty } from "../src/primitives/empty";
import { IconButton } from "../src/primitives/icon-button";
import { Key } from "../src/primitives/key";
import { Link } from "../src/primitives/link";
import { Loading } from "../src/primitives/loading";
import { Notice } from "../src/primitives/notice";
import { OptionList } from "../src/primitives/option-list";
import { Pagination } from "../src/primitives/pagination";
import { Progress } from "../src/primitives/progress";
import { Prose } from "../src/primitives/prose";
import { SearchField } from "../src/primitives/search-field";
import { Segmented } from "../src/primitives/segmented";
import { SegmentedPanels } from "../src/primitives/segmented-panels";
import { Select } from "../src/primitives/select";
import { type FieldId, Sign } from "../src/primitives/sign";
import { TextField } from "../src/primitives/text-field";
import { Toast, Toasts, toast } from "../src/primitives/toast";
import type { SectionInfo } from "./app";
import { type Locale, nameOf, stepOf } from "./data";
import { type Held, Part, Row, Spec, Two } from "./spec";
import { STATE, texts } from "./texts";

type P = { locale: Locale };
const nothing = () => {};
const FIELDS: readonly FieldId[] = ["ai", "development", "content-creation"];
const HELD: readonly [name: string, held?: Held][] = [[STATE.usual], [STATE.hover, "hover"], [STATE.focus, "focus"], [STATE.active, "active"]];

function Buttons({ locale }: P) {
  const t = texts[locale];
  const why = useId();
  const words: Record<ButtonLook, string> = { main: t.resume, plain: t.map, text: t.reset };
  return (
    <>
      <Part
        name="Button, ButtonLink"
        path="primitives/button"
        note="main: mỗi khung nhìn một nút. plain: đứng cạnh. text: còn lại. Nút khóa phải nói lý do: lockedBy là id của câu đó."
        code={`<Button iconEnd="next" onClick={go}>Tiếp tục</Button>\n<Button lockedBy="gate" onClick={showMissing}>Hoàn thành bước</Button>\n<p id="gate">Còn 1 mục bắt buộc cần đánh dấu.</p>\n<ButtonLink look="plain" href="/kham-pha/">Khám phá</ButtonLink>`}
      >
        {(["main", "plain", "text"] as const).map(look => (
          <Row key={look}>
            {HELD.map(([name, held]) => (
              <Spec key={name} name={name} held={held}>
                <Button look={look} icon={look === "text" ? "reset" : undefined} iconEnd={look === "main" ? "next" : undefined}>{words[look]}</Button>
              </Spec>
            ))}
            {look !== "text" && <Spec name="large"><Button look={look} size="large">{words[look]}</Button></Spec>}
            {look === "main" && <Spec name={STATE.locked}><Button lockedBy={why}>{t.complete}</Button><p id={why} className="show-small muted">{t.locked}</p></Spec>}
            {look === "main" && <Spec name={STATE.busy}><Button busy>{t.retry}</Button></Spec>}
            {look === "plain" && <Spec name="ButtonLink"><ButtonLink look="plain" href="#buttons">{t.explore}</ButtonLink></Spec>}
          </Row>
        ))}
      </Part>
      <Part name="IconButton" path="primitives/icon-button" note="44 px cho ngón tay, 37,5 px cho chuột. Tên hiện khi trỏ vào hoặc dùng bàn phím; Escape tắt tên." code={`<IconButton icon="close" label="Đóng" onClick={close} />`}>
        <Row>
          <Spec name={STATE.usual}><IconButton icon="close" label={t.close} /></Spec>
          <Spec name={STATE.hover} held="hover"><IconButton icon="copy" label={t.copy} /></Spec>
          <Spec name={STATE.focus} held="focus"><IconButton icon="search" label={t.search} /></Spec>
          <Spec name={STATE.on}><IconButton icon="saved" label={t.saved} aria-pressed /></Spec>
          <Spec name={STATE.off}><IconButton icon="save" label={t.save} disabled /></Spec>
        </Row>
      </Part>
      <Part name="Link" path="primitives/link" note="Trong đoạn văn: gạch chân. quiet: tên trong danh sách. alone: đứng một mình, cao ít nhất 24 px." code={`<Link href="/vi/huong-dan/">Hướng dẫn</Link>\n<Link quiet href="/vi/huong-dan/">Hướng dẫn</Link>`}>
        <Row>
          {HELD.slice(0, 3).map(([name, held]) => <Spec key={name} name={name} held={held}><p><Link href="#buttons">{t.guides}</Link></p></Spec>)}
          <Spec name="quiet"><p><Link quiet alone href="#buttons">{t.guides}</Link></p></Spec>
          <Spec name={`quiet, ${STATE.hover}`} held="hover"><p><Link quiet alone href="#buttons">{t.guides}</Link></p></Spec>
        </Row>
      </Part>
    </>
  );
}

function Fields({ locale }: P) {
  const t = texts[locale];
  const options = FIELDS.map(value => ({ value, label: nameOf(locale, value) }));
  return (
    <>
      <Part name="SearchField" path="primitives/search-field" note="Viền đậm lên khi đang nhập. large: ô tìm của Home." code={`<SearchField label="Từ khóa" placeholder="Tên công việc, công cụ…" value={q} onChange={e => setQ(e.target.value)} />`}>
        <Row>
          <Spec name={STATE.usual} wide><SearchField label={t.find} placeholder={t.placeholder} /></Spec>
          <Spec name={`${STATE.filled}, ${STATE.focus}`} held="focus" at="input" wide><SearchField label={t.find} hideLabel defaultValue={t.query} action={<Button>{t.search}</Button>} /></Spec>
        </Row>
        <Spec name="large" wide><SearchField large label={t.find} placeholder={t.placeholderShort} action={<Button type="submit">{t.search}</Button>} /></Spec>
      </Part>
      <Part name="TextField" path="primitives/text-field" note="Gợi ý luôn ở đó. Lỗi có dấu, có chữ và được đọc cùng ô." code={`<TextField label="Tên tệp sao lưu" hint="Chỉ nhận tệp .json." error={error} />`}>
        <Row>
          <Spec name={STATE.usual} wide><TextField label={t.file} hint={t.fileHint} defaultValue="watlas-2026-12.json" /></Spec>
          <Spec name={STATE.error} wide><TextField label={t.file} hint={t.fileHint} error={t.fileError} defaultValue="notes.json" /></Spec>
          <Spec name={STATE.off} wide><TextField label={t.file} disabled defaultValue="watlas-2026-12.json" /></Spec>
        </Row>
      </Part>
      <Part name="Select" path="primitives/select" note="Danh sách mở ra có dáng vẻ của Watlas ở trình duyệt cho phép; nơi khác là danh sách của hệ thống." code={`<Select label="Lĩnh vực" any="tất cả" options={fields} value={field} onChange={e => setField(e.target.value)} />`}>
        <Row>
          <Spec name={STATE.usual}><Select label={t.field} any={t.all} options={options} /></Spec>
          <Spec name={STATE.on}><Select label={t.field} any={t.all} options={options} defaultValue="development" /></Spec>
          <Spec name={STATE.hover} held="hover"><Select label={t.field} any={t.all} options={options} /></Spec>
          <Spec name={STATE.focus} held="focus"><Select label={t.field} any={t.all} options={options} /></Spec>
        </Row>
      </Part>
      <Part name="Chip" path="primitives/chip" note="Một bộ lọc đang bật; nhấn để bỏ." code={`<Chip removeLabel="Bỏ lọc: AI" onClick={remove}>AI</Chip>`}>
        <Row>{HELD.slice(0, 3).map(([name, held], i) => { const label = nameOf(locale, FIELDS[i] ?? "ai"); return <Spec key={name} name={name} held={held}><Chip removeLabel={t.removeFilter(label)}>{label}</Chip></Spec>; })}</Row>
      </Part>
    </>
  );
}

function Choices({ locale }: P) {
  const t = texts[locale];
  const [view, setView] = useState("list");
  const decision = stepOf(locale, "reproducible");
  const views = [{ value: "list", label: t.list }, { value: "topics", label: t.byTopic }];
  const [first, second] = stepOf(locale, "verify").checklist ?? [];
  return (
    <>
      <Part name="Checkbox" path="primitives/checkbox" note="Cả hàng bấm được. missing: người đọc đã thử đi tiếp mà chưa đánh dấu." code={`<Checkbox label="Đã ghi phiên bản" note="Bắt buộc" checked={on} onChange={e => setOn(e.target.checked)} />`}>
        <Two>
          <div>
            <Checkbox label={t.version} note={t.required} defaultChecked />
            <Checkbox label={first?.label} note={t.required} />
            <Checkbox label={second?.label} note={t.missing} missing />
            <Checkbox label={t.version} note={STATE.locked} checked readOnly disabled />
          </div>
          <div>
            <Spec name={STATE.hover} held="hover"><Checkbox label={t.version} /></Spec>
            <Spec name={STATE.focus} held="focus"><Checkbox label={t.version} defaultChecked /></Spec>
          </div>
        </Two>
      </Part>
      <Part name="ChoiceGroup" path="primitives/choice" note="Một trong vài khả năng, trong biểu mẫu. Nhánh của workflow dùng DecisionOptions." code={`<ChoiceGroup legend="Lỗi có lặp không?" options={options} value={value} onChange={setValue} />`}>
        <Two>
          <ChoiceGroup legend={decision.label} defaultValue="stable" options={(decision.options ?? []).map((option, i) => ({ value: option.id, label: option.label, note: t.leadsTo(stepOf(locale, i ? "instrument" : "isolate").label) }))} />
          <ChoiceGroup legend={decision.label} disabled defaultValue="stable" options={(decision.options ?? []).map(option => ({ value: option.id, label: option.label }))} />
        </Two>
      </Part>
      <Part name="Segmented" path="primitives/segmented" note="Hai đến bốn cách xem cùng một nội dung. Không phải tab, vì không có bảng nào thay chỗ." code={`<Segmented label="Cách xem" value={view} options={views} onChange={setView} />`}>
        <Row>
          <Spec name={STATE.on}><Segmented label={t.view} value={view} options={views} onChange={setView} /></Spec>
          <Spec name={STATE.hover} held="hover" at="button:last-child"><Segmented label={t.view} value="list" options={views} onChange={nothing} /></Spec>
        </Row>
      </Part>
      <Part name="SegmentedPanels" path="primitives/segmented-panels" note="Cùng hình dáng, nhưng mọi nội dung có sẵn trong trang và không cần script." code={`<SegmentedPanels label="Workflow mẫu theo lĩnh vực" name="sample" options={[{ value: "ai", field: "ai", label: "AI", panel: <HeroRoute … /> }]} />`}>
        <SegmentedPanels label={t.field} name={`panels-${useId()}`} options={FIELDS.map(value => ({ value, field: value, label: <><Sign field={value} /> {nameOf(locale, value)}</>, panel: <p>{nameOf(locale, value)}</p> }))} />
      </Part>
      <Part name="OptionList" path="primitives/option-list" note="Cùng lựa chọn, xếp dọc, cho Dropdown." code={`<OptionList label="Nền" value={theme} options={themes} onChange={setTheme} />`}>
        <Row><Spec name={STATE.on}><OptionList label={t.view} value={view} options={views} onChange={setView} /></Spec></Row>
      </Part>
      <Part name="Dropdown" path="primitives/dropdown" note="Đóng bằng Escape, khi bấm ra ngoài hoặc khi rời đi bằng bàn phím." code={`<Dropdown label="Cách xem"><OptionList … /></Dropdown>`}>
        <Row>
          <Spec name="có chữ"><Dropdown label={t.view}><OptionList label={t.view} value={view} options={views} onChange={setView} /></Dropdown></Spec>
          <Spec name="chỉ có icon"><Dropdown label={t.theme} icon="light" iconOnly><OptionList label={t.view} value={view} options={views} onChange={setView} /></Dropdown></Spec>
        </Row>
      </Part>
    </>
  );
}

function Navigation({ locale }: P) {
  const t = texts[locale];
  const page = (n: number) => ({ href: `#page-${n}`, number: String(n), label: t.page(n), current: n === 2 });
  return (
    <>
      <Part name="Breadcrumb" path="primitives/breadcrumb" note="Các trang ở trên trang này. Trang này là tiêu đề, không lặp lại." code={`<Breadcrumb label="Vị trí trang" items={[{ href: "/vi/", label: "Thư viện" }]} />`}>
        <Breadcrumb label={t.position} items={[{ href: "#home", label: t.home }, { href: "#dev", label: nameOf(locale, "development") }, { href: "#debugging", label: nameOf(locale, "debugging") }]} />
      </Part>
      <Part name="Pagination" path="primitives/pagination" note="Là liên kết, nên chạy được khi không có script." code={`<Pagination label="Các trang" pages={pages} next={{ href: "?page=3", label: "Trang sau" }} />`}>
        <Pagination label={t.pages} pages={[1, 2, 3, 4, 5].map(page)} previous={{ href: "#page-1", label: t.previousPage }} next={{ href: "#page-3", label: t.nextPage }} />
        <Pagination label={`${t.pages} 2`} pages={[1, 2].map(n => ({ ...page(n), current: n === 1 }))} next={{ href: "#page-2", label: t.nextPage }} />
      </Part>
    </>
  );
}

const COMMAND = 'git bisect start\ngit bisect bad\ngit bisect good v2.4.0\ngit bisect run node --test test/cart.test.mjs --test-name-pattern "totalQuantity"';
function Reading({ locale }: P) {
  const t = texts[locale];
  const labels = { copy: t.copy, copied: t.copied, failed: t.copyFailed };
  const step = stepOf(locale, "isolate");
  return (
    <Part name="Prose, Code, Callout, Key" note="primitives/prose, code, callout, key: nội dung của một bước." code={`import { Prose } from "@watlas/design-system/primitives/prose";\nimport { Code } from "@watlas/design-system/primitives/code";\nimport { Callout } from "@watlas/design-system/primitives/callout";\n\n<Prose>\n  <p>…</p>\n  <Callout kind="warning" title="Cần chú ý"><p>…</p></Callout>\n  <Code title="Bash" value={command} labels={labels} />\n</Prose>`}>
      <Prose lang={locale}>
        <h3>{step.label}</h3>
        <p>{step.checklist?.[0]?.label}. <a href="#reading">{t.guides}</a>, <code>git bisect</code>, <strong>{t.required}</strong>.</p>
        <ol><li>{stepOf(locale, "capture").label}</li><li>{stepOf(locale, "verify").label}</li></ol>
        <ul><li>{t.expectedText}</li><li>{t.version}</li></ul>
        <Callout kind="warning" title={t.warning}><p>{t.warningText}</p></Callout>
        <Code title="Bash" value={COMMAND} labels={labels} />
        <Callout kind="expected" title={t.expected}><p>{t.expectedText}</p></Callout>
        <Code title={t.prompt} kind="prompt" value={t.promptText} labels={labels} />
        <Callout kind="tip" title={t.tip}><p>{t.tipText}</p></Callout>
      </Prose>
      <Row><Spec name="Key"><Key>J</Key> <Key>K</Key> <Key>Enter</Key></Spec></Row>
    </Part>
  );
}

function Messages({ locale }: P) {
  const t = texts[locale];
  return (
    <>
      <Part name="Notice" path="primitives/notice" note="Đứng cạnh việc nó nói đến. Đặt trong vùng role=status có sẵn; riêng lỗi được đọc ngay." code={`<div role="status">{message && <Notice kind="warning">{message}</Notice>}</div>`}>
        <Notice>{t.updated}</Notice>
        <Notice kind="success">{t.kept}</Notice>
        <Notice kind="warning">{t.blocked}</Notice>
        <Notice kind="error" title={t.failedTitle} actions={<><Button look="text" icon="reset">{t.retry}</Button><Button look="text">{t.reload}</Button></>}>{t.failed}</Notice>
      </Part>
      <Part name="Toast, Toasts" path="primitives/toast" note="Một việc vừa xảy ra. Tự đi sau 6 giây, trừ khi có Hoàn tác. Toasts đặt một lần trong trang." code={`<Toasts closeLabel="Đóng" />\n\ntoast("Đã bỏ lưu.", { undo: { label: "Hoàn tác", onAct: undo } });`}>
        <Toast text={t.toast} undo={{ label: t.undo, onAct: nothing }} closeLabel={t.close} onClose={nothing} />
        <Toast text={t.copied} closeLabel={t.close} onClose={nothing} />
        <Toast text={t.blocked} kind="error" closeLabel={t.close} onClose={nothing} />
        <Row><Button look="plain" onClick={() => toast(t.toast, { undo: { label: t.undo, onAct: nothing } })}>toast()</Button></Row>
        <Toasts closeLabel={t.close} />
      </Part>
      <Part name="Progress" path="primitives/progress" note="Mỗi bước một đoạn. Nét đứt: còn tùy nhánh." code={`<Progress label="Tiến độ" text="2/5 bước" field="development" states={["done", "done", "active", "open", "open"]} />`}>
        <Progress label={t.progressBar} text={t.progress} field="development" states={["done", "done", "active", "open", "open"]} />
        <Progress label={t.progressBar} text={t.progressOpen} field="ai" states={["done", "active", "maybe", "maybe"]} />
        <Progress label={t.progressBar} text={t.done} field="content-creation" states={["done", "done", "done", "done"]} />
      </Part>
      <Part name="Loading, Skeleton" path="primitives/loading" note="Chữ trước, các vạch chỉ giữ chỗ." code={`<Loading lines={5}>Đang tải…</Loading>`}><Loading>{t.loading}</Loading></Part>
      <Part name="Empty" path="primitives/empty" note="Một câu và một lối đi tiếp. Không có hình." code={`<Empty title="Chưa có gì ở đây" actions={<ButtonLink href="/vi/kham-pha/">Khám phá</ButtonLink>} />`}>
        <Empty title={t.none} actions={<ButtonLink look="plain" href="#messages">{t.explore}</ButtonLink>}>{t.noneHow}</Empty>
      </Part>
    </>
  );
}

function Dialogs({ locale }: P) {
  const t = texts[locale];
  const [open, setOpen] = useState<"map" | "question">();
  const close = () => setOpen(undefined);
  return (
    <>
      <Part name="Dialog, DialogHead" note="primitives/dialog và primitives/dialog-head. Hộp thoại của trình duyệt: giữ bàn phím bên trong, đóng bằng Escape, trả lại chỗ cũ. screen: phủ cả điện thoại." code={`<Dialog open={open} onClose={close} label="Sơ đồ" screen>\n  <DialogHead title="Sơ đồ" closeLabel="Đóng" onClose={close} />\n  …\n</Dialog>`}>
        <Row><Button look="plain" icon="map" onClick={() => setOpen("map")}>{t.map}</Button></Row>
        <Dialog open={open === "map"} onClose={close} label={t.mapTitle} screen>
          <DialogHead title={t.mapTitle} closeLabel={t.close} onClose={close} />
          <div className="show-dialog"><p>{t.hint}</p><Link href="#dialogs">{t.guides}</Link></div>
        </Dialog>
      </Part>
      <Part name="ConfirmDialog" path="primitives/confirm-dialog" note="Hỏi trước khi mất gì đó. Bàn phím bắt đầu ở câu trả lời an toàn." code={`<ConfirmDialog open={open} title="Xóa tiến độ của workflow này?" action="Xóa tiến độ" cancel="Không, giữ nguyên" onConfirm={forget} onClose={close}>Không lấy lại được.</ConfirmDialog>`}>
        <Row><Button look="plain" onClick={() => setOpen("question")}>{t.forget}</Button></Row>
        <div className="confirm show-confirm"><ConfirmQuestion title={t.forgetTitle} action={t.forget} cancel={t.keep} onConfirm={nothing} onClose={nothing}>{t.forgetText}</ConfirmQuestion></div>
        <ConfirmDialog open={open === "question"} title={t.forgetTitle} action={t.forget} cancel={t.keep} onConfirm={nothing} onClose={close}>{t.forgetText}</ConfirmDialog>
      </Part>
    </>
  );
}

export const primitiveSections: readonly SectionInfo[] = [
  { id: "buttons", title: "Nút và liên kết", Content: Buttons },
  { id: "fields", title: "Ô nhập và bộ lọc", Content: Fields },
  { id: "choices", title: "Lựa chọn", Content: Choices },
  { id: "navigation", title: "Điều hướng", Content: Navigation },
  { id: "reading", title: "Nội dung của một bước", Content: Reading },
  { id: "messages", title: "Thông báo, đang tải, chưa có gì", Content: Messages },
  { id: "dialogs", title: "Hộp thoại", Content: Dialogs },
];
