import type { ReactNode } from "react";
import { useEffect } from "react";
import { counted, formatNumber } from "../../../../../apps/web/src/i18n/locale";
import { anchors, pageTexts } from "../../../../../apps/web/src/i18n/pages";
import { savedTexts } from "../../../../../apps/web/src/i18n/saved";
import { collections, definition, DOMAINS, items, label, type Locale } from "../data";
import { curve, read } from "../route";
import { Jump, to, usePlace } from "../router";
import { openSearch } from "../shell";
import { Button, ButtonLink, Sign } from "../ui";
/** Texts of AboutVi.astro and AboutEn.astro, unchanged. */
const REPO = "https://github.com/devetai/watlas/blob/main/", MIT = <a href="https://spdx.org/licenses/MIT-0.html">MIT-0</a>, license = <a href={`${REPO}LICENSE`}>LICENSE</a>;
type Part = { id: string; title: string; text: ReactNode };
const parts = (l: Locale): { title: string; summary: string; next: string; parts: Part[] } => l === "vi" ? {
  title: "Giới thiệu Watlas", summary: "Watlas là thư viện workflow tương tác dành cho developer và tech creator.", next: "Khám phá workflow",
  parts: [
    { id: "hoc", title: "Học bằng cách thực hành", text: <p>Chọn workflow phù hợp, đọc yêu cầu rồi thực hiện các bước theo hướng dẫn. Sơ đồ giúp bạn hiểu các lựa chọn và mối liên hệ giữa những bước trong quy trình. Watlas không tự chạy tác vụ thay bạn. Đọc <a href={to(l, "guides")}>hướng dẫn sử dụng</a> để bắt đầu.</p> },
    { id: "noi-dung", title: "Nội dung và ngôn ngữ", text: <p>Thư viện tập trung vào AI, Development và Content Creation, với nội dung tiếng Việt trước. Phiên bản nội dung tiếng Việt gồm {formatNumber(l, items(l).length)} workflow thuộc ba lĩnh vực, được tổ chức thành {formatNumber(l, collections(l).length)} bộ sưu tập. Nội dung được kiểm định và cập nhật theo từng giai đoạn.</p> },
    { id: "rieng-tu", title: "Tiến độ và quyền riêng tư", text: <p>Xem danh sách đã lưu và tiến độ tại <a href={to(l, "my-workflows")}>Workflow của tôi</a>. Dữ liệu được lưu trong trình duyệt đang sử dụng. Watlas chưa có tài khoản hoặc cơ chế đồng bộ giữa các thiết bị. Xóa dữ liệu của trang web sẽ làm mất thông tin đã lưu cục bộ.</p> },
    { id: "dong-gop", title: "Đóng góp và bản quyền", text: <p>Bạn có thể <a href={`${REPO}CONTRIBUTING.md`}>đề xuất workflow hoặc báo lỗi nội dung</a> trên GitHub. Phần mềm của bên thứ ba trong trang web được liệt kê tại <a href="https://watlas.devet.dev/third-party-notices.txt">thông báo bản quyền</a>.</p> },
    { id: anchors.vi.license, title: "Bạn được dùng lại những gì", text: <><dl>
      <div><dt>Bài viết</dt><dd><p><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.vi">CC BY-SA 4.0</a>. Dùng tự do, kể cả cho công việc. Ghi nguồn Watlas kèm liên kết tới bài, nêu phần đã sửa, và giữ cùng giấy phép cho bản sửa.</p></dd></div>
      <div><dt>Mã mẫu và prompt trong bài</dt><dd><p>{MIT}. Dùng tự do, không cần ghi nguồn.</p></dd></div>
      <div><dt>Trang web, thiết kế, tên và logo Watlas</dt><dd><p>Giữ toàn bộ bản quyền.</p></dd></div></dl>
      <p>Phần không thuộc giấy phép được ghi ngay trên trang của workflow đó. Phạm vi chính xác nằm trong {license}.</p></> },
  ],
} : {
  title: "About Watlas", summary: "Watlas is a library of interactive workflows for developers and tech creators.", next: "Explore workflows",
  parts: [
    { id: "learn", title: "Learn by doing", text: <p>Pick a workflow that fits your task, read what you need, and follow the steps. The map shows the choices and how the steps connect. Watlas does not run anything for you. Read the <a href={to(l, "guides")}>guides</a> to get started.</p> },
    { id: "content", title: "Content and languages", text: <p>The library covers AI, development, and content creation. It is written in Vietnamese first and has {counted(items("vi").length, "workflow")} in that language. {counted(items(l).length, "workflow")} and {counted(collections(l).length, "collection")} are available in English. Each one appears only after a technical review and a language review. The first translations and their reviews were made with AI assistance. If something doesn’t read right, please report it.</p> },
    { id: "privacy", title: "Progress and privacy", text: <p>Find your saved list and your progress in <a href={to(l, "my-workflows")}>My workflows</a>. They are stored in the browser you are using, and they are the same in both languages. Watlas has no accounts and does not sync between devices. If you clear the site data, that information is gone.</p> },
    { id: "contribute", title: "Contributing and copyright", text: <p>You can <a href={`${REPO}CONTRIBUTING.md`}>suggest a workflow or report a mistake</a> on GitHub. The third-party software on this site is listed in the <a href="https://watlas.devet.dev/third-party-notices.txt">third-party notices</a>.</p> },
    { id: anchors.en.license, title: "What you may reuse", text: <><dl>
      <div><dt>Texts</dt><dd><p><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.en">CC BY-SA 4.0</a>. Use them freely, including at work. Credit Watlas with a link to the page, say what you changed, and keep the same license for your version.</p></dd></div>
      <div><dt>Code samples and prompts in the texts</dt><dd><p>{MIT}. Use them freely. No credit needed.</p></dd></div>
      <div><dt>The website, its design, and the Watlas name and logo</dt><dd><p>All rights reserved.</p></dd></div></dl>
      <p>Anything these licenses do not cover is named on the page of that workflow. The exact scope is in the {license} file.</p></> },
  ],
};
const MISSING = {
  vi: { title: "Không tìm thấy trang", text: "Trang bạn tìm không tồn tại hoặc đường dẫn đã thay đổi.", home: "Về thư viện workflow", other: "This page does not exist.", go: "Go to the English library" },
  en: { title: "Page not found", text: "This page does not exist, or its address has changed.", home: "Back to the library", other: "Trang này không tồn tại.", go: "Về thư viện tiếng Việt" },
};
/** An address without a page: says so and offers three ways on. */
export function NotFound() {
  const { locale: l } = usePlace(), t = MISSING[l], o: Locale = l === "vi" ? "en" : "vi";
  return <div className="wrap about-missing"><h1>{t.title}</h1><p className="lead">{t.text}</p>
    <div className="about-ways"><ButtonLink href={to(l, "explore")} iconEnd="next">{pageTexts[l].saved.explore}</ButtonLink><Button look="plain" icon="search" onClick={openSearch}>{pageTexts[l].shell.search}</Button><ButtonLink look="text" href={to(l)}>{t.home}</ButtonLink></div>
    <p className="muted" lang={o}>{t.other} <a href={to(o)}>{t.go}</a></p></div>;
}
/** The whole library in one drawing: a line for each way through each workflow, by field and length. A longer line has more steps, an opening is the point where one chooses. */
function Library({ l }: { l: Locale }) {
  const all = DOMAINS.map(d => ({ d, ws: items(l).filter(w => w.domain === d).map(w => read(definition(l, w.id)!)).sort((a, b) => b.rows.length - a.rows.length || b.ways.length - a.ways.length) })), row = items(l).length > 40 ? 6.5 : 13, most = Math.max(...all.flatMap(f => f.ws.map(g => g.rows.length))), step = 240 / (most - 1);
  return <figure className="about-library"><div>{all.map(({ d, ws }) => <div key={d} data-field={d}><p><Sign field={d} />{label(l, "domains", d)} <span>{formatNumber(l, ws.length)}</span></p>
    <svg viewBox={`0 0 240 ${row * ws.length}`} preserveAspectRatio="none" height={row * ws.length} aria-hidden="true"><path d={ws.map((g, i) => g.offsets(g.rows, row * .44, 0).map(y => curve(g.rows.map((_, k) => Math.round(k * step)), y.map(v => v + row * (i + .5)))).join("")).join("")} /></svg></div>)}</div><figcaption>{NOTE[l]}</figcaption></figure>;
}
const NOTE = { vi: "Cả thư viện trong một hình: mỗi đường là một workflow, đường càng dài càng nhiều bước, chỗ mở ra là chỗ phải chọn.", en: "The whole library in one picture: every line is a workflow, a longer line has more steps, and where it opens you choose." };
export default function About() {
  const { locale: l, parts: [section], query } = usePlace(), at = query.get("at"), known = section === "about";
  // After the frame, because a new page first goes to its top.
  useEffect(() => { if (at) requestAnimationFrame(() => document.getElementById(at)?.scrollIntoView()); }, [at, l]);
  if (!known) return <NotFound />;
  const t = parts(l);
  return <><header className="wrap grid about-top"><div><h1>{t.title}</h1><p>{t.summary}</p></div><Library l={l} /></header>
    <div className="sheet"><div className="wrap grid about">
      <nav aria-label={savedTexts[l].onPage}><ul>{t.parts.map(p => <li key={p.id}><Jump target={p.id}>{p.title}</Jump></li>)}</ul></nav>
      <div className="about-text">{t.parts.map(p => <section key={p.id} aria-labelledby={p.id}><h2 id={p.id} tabIndex={-1}>{p.title}</h2>{p.text}</section>)}<ButtonLink href={to(l, "explore")} iconEnd="next">{t.next}</ButtonLink></div>
    </div></div></>;
}
