import { type ReactNode, useEffect, useRef, useState } from "react";
import { Icon, iconNames } from "../src/primitives/icon";
import { Sign } from "../src/primitives/sign";
import { alias, color, measure, primitive } from "../src/tokens/tokens";
import type { SectionInfo } from "./app";
import { type Locale, nameOf } from "./data";
import { Part, Row, Spec } from "./spec";

const USE: Record<string, string> = {
  ground: "Nền trang", surface: "Tờ trắng, ô nhập", tint: "Nền nhẹ, khi trỏ vào", ink: "Chữ và nút", muted: "Chữ phụ", rule: "Đường chia", edge: "Viền của ô và nút",
  ai: "Lĩnh vực AI", development: "Lĩnh vực Development", "content-creation": "Lĩnh vực Content Creation", "on-field": "Chữ trên màu lĩnh vực", here: "Bạn đang ở đây", error: "Lỗi",
  "act-over": "Nút chính khi trỏ vào", band: "Dải đầu trang", "on-band": "Chữ trên dải đầu trang", veil: "Lớp phủ sau hộp thoại", act: "Nút chính", "on-act": "Chữ trên nút chính", route: "Đường đi của một lĩnh vực", focus: "Viền khi dùng bàn phím",
};
/** What each color stands on. Text needs 4.5, lines and signs need 3; the hair line only divides and carries no meaning. */
const PAIRS: readonly [front: string, back: string, least: number][] = [
  ["ink", "ground", 4.5], ["ink", "surface", 4.5], ["ink", "tint", 4.5], ["muted", "ground", 4.5], ["muted", "surface", 4.5], ["muted", "tint", 4.5],
  ["edge", "ground", 3], ["edge", "surface", 3], ["ai", "ground", 4.5], ["ai", "surface", 4.5], ["development", "ground", 4.5], ["development", "surface", 4.5],
  ["content-creation", "ground", 4.5], ["content-creation", "surface", 4.5], ["on-field", "ai", 4.5], ["on-field", "development", 4.5], ["on-field", "content-creation", 4.5],
  ["here", "ground", 3], ["here", "surface", 3], ["error", "surface", 4.5], ["error", "tint", 4.5], ["on-act", "act", 4.5], ["on-act", "act-over", 4.5], ["on-band", "band", 4.5],
];

const luminance = (rgb: readonly number[]) => rgb.slice(0, 3).reduce((sum, value, i) => {
  const part = value / 255;
  return sum + (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4) * ([0.2126, 0.7152, 0.0722][i] ?? 0);
}, 0);

/** Contrast as the browser paints it, measured again when the theme changes. */
function Contrast() {
  const box = useRef<HTMLUListElement>(null);
  const [ratios, setRatios] = useState<readonly number[]>([]);
  useEffect(() => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const measureAll = () => {
      if (!canvas || !box.current) return;
      const paint = (value: string) => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = value;
        canvas.fillRect(0, 0, 1, 1);
        return luminance([...canvas.getImageData(0, 0, 1, 1).data]);
      };
      setRatios([...box.current.querySelectorAll(".show-swatch")].map(swatch => {
        const style = getComputedStyle(swatch);
        const [a, b] = [paint(style.color), paint(style.backgroundColor)];
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      }));
    };
    measureAll();
    const observer = new MutationObserver(measureAll);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const system = matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", measureAll);
    return () => {
      observer.disconnect();
      system.removeEventListener("change", measureAll);
    };
  }, []);
  return (
    <ul className="show-colors" ref={box}>
      {PAIRS.map(([front, back, least], i) => {
        const ratio = ratios[i];
        return (
          <li key={`${front} ${back}`}>
            <span className="show-swatch show-text" style={{ color: `var(--${front})`, background: `var(--${back})` }} aria-hidden="true">{least < 4.5 ? <i /> : "Aa"}</span>
            <span>{front} / {back}<small data-ratio={ratio?.toFixed(2)} data-least={least}>{ratio ? `${ratio.toFixed(2)} : 1, cần ${least}` : "đang đo"}</small></span>
          </li>
        );
      })}
    </ul>
  );
}

function Colors() {
  return (
    <>
      <Part name="Màu theo ý nghĩa" note="Ba màu lĩnh vực, mực để bấm, đỏ để chỉ chỗ đang đứng. Không có màu nào khác.">
        <ul className="show-colors">
          {[...Object.keys(color), ...Object.keys(alias)].map(name => (
            <li key={name}>
              <span className="show-swatch" style={{ background: `var(--${name})` }} />
              <span>--{name}<small>{USE[name]}</small></span>
            </li>
          ))}
        </ul>
      </Part>
      <Part name="Tương phản đo trên trang"><Contrast /></Part>
    </>
  );
}

const SAMPLE = {
  vi: { display: "Biết việc nào làm trước", title: "Tái hiện và khoanh vùng lỗi phần mềm", text: "Đặt giả thuyết trước khi sửa. Mỗi lần thử chỉ đổi một điều, rồi ghi lại kết quả đã đổi thế nào.", facts: "5 bước, 45 phút, Trung cấp" },
  en: { display: "Know what to do first", title: "Reproduce and isolate a software bug", text: "Write down a hypothesis before you fix anything. Change one thing at a time and note what it did.", facts: "5 steps, 45 min, Intermediate" },
};

function Type({ locale }: { locale: Locale }) {
  const text = SAMPLE[locale];
  return (
    <div className="show-type" lang={locale}>
      <div><small>--display 400, serif</small><p className="editorial-display">{text.display}</p></div>
      <div><small>h1, --title 500, serif</small><h3 className="show-h1">{text.title}</h3></div>
      <div><small>h2, --head 500, serif</small><h3 className="show-h2">{text.title}</h3></div>
      <div><small>h3, --sub 500, serif</small><h3>{text.title}</h3></div>
      <div><small>h4, --entry 500, serif</small><h4>{text.title}</h4></div>
      <div><small>.lead, --read 400, serif</small><p className="lead">{text.text}</p></div>
      <div><small>body, --ui 400, sans</small><p>{text.text}</p></div>
      <div><small>--small 400, sans, --muted</small><p className="show-small muted">{text.facts}</p></div>
      <div><small>--mono 400</small><p><code>git bisect run node --test</code></p></div>
    </div>
  );
}

function Space() {
  return (
    <>
      <Part name="Khoảng cách">
        <ul className="show-bars">{Object.entries(primitive.space).map(([name, value]) => <li key={name}><span>--{name} {value}</span><i style={{ width: `var(--${name})` }} /></li>)}</ul>
      </Part>
      <Part name="Góc" note="Tờ 28, bảng 20, phần nhỏ 10, nút tròn hẳn.">
        <Row>{(["r-l", "r-m", "r-s", "round"] as const).map(name => <Spec key={name} name={`--${name} ${measure[name]}`}><div className="show-corner" style={{ borderRadius: `var(--${name})` }} /></Spec>)}</Row>
      </Part>
    </>
  );
}

const Box = ({ className, children }: { className?: string; children: ReactNode }) => <div className={className}><div className="show-box">{children}</div></div>;
function Layouts() {
  return (
    <>
      <Part name="Trang giới thiệu" note="patterns/editorial.css: Home và About.">
        <div className="show-layout"><div className="wrap grid editorial-start"><Box className="editorial-action">editorial-action</Box><Box className="editorial-sentence">editorial-sentence</Box></div><div className="wrap grid editorial-row"><Box className="editorial-name">editorial-name</Box><Box className="editorial-content">editorial-content</Box></div></div>
      </Part>
      <Part name="Khám phá" note="patterns/discovery.css: Explore và trang lĩnh vực.">
        <div className="show-layout"><div className="wrap discovery-top"><div className="grid discovery-head"><Box className="discovery-title">discovery-title</Box><Box className="discovery-search">discovery-search</Box></div></div></div>
      </Part>
      <Part name="Bộ sưu tập" note="patterns/collection.css: danh sách và một bộ.">
        <div className="show-layout"><div className="wrap grid collection-body"><Box className="collection-side">collection-side</Box><Box className="collection-order">collection-order</Box><Box className="collection-notes">collection-notes</Box></div></div>
      </Part>
      <Part name="Trang đọc" note="patterns/reading.css: hướng dẫn, 65 đến 70 ký tự một dòng.">
        <div className="show-layout"><div className="wrap grid reading-page"><Box className="reading-contents">reading-contents</Box><Box className="reading-text">reading-text</Box></div></div>
      </Part>
      <Part name="Chi tiết workflow" note="patterns/detail.css">
        <div className="show-layout"><div className="wrap grid detail-head"><Box className="detail-main">detail-main</Box><Box className="detail-ends">detail-ends</Box></div></div>
      </Part>
      <Part name="Khu làm việc" note="patterns/workspace.css: một cột, hai cột từ 48rem, ba cột từ 75rem.">
        <div className="show-layout"><div className="wrap workspace"><div className="workspace-body" data-view="guide"><Box>workspace-map</Box><Box>workspace-step</Box><Box>workspace-side</Box></div></div></div>
      </Part>
      <Part name="Workflow của tôi" note="patterns/desk.css">
        <div className="show-layout"><div className="wrap grid desk-two"><Box className="desk-main">desk-main</Box><Box className="desk-aside">desk-aside</Box></div></div>
      </Part>
    </>
  );
}

function Icons({ locale }: { locale: Locale }) {
  return (
    <>
      <Part name="Icon" path="primitives/icon" note="Nét 1,5 px, 20 px. Luôn đi cùng chữ, trừ tìm kiếm, nền, menu, đóng và lưu." code={`<Icon name="search" />`}>
        <ul className="show-icons">{iconNames.map(name => <li key={name}><Icon name={name} />{name}</li>)}</ul>
      </Part>
      <Part name="Sign" path="primitives/sign" note="Dấu của lĩnh vực. Tên lĩnh vực luôn đứng cạnh." code={`<Sign field="ai" />`}>
        <Row>{(["ai", "development", "content-creation"] as const).map(field => <Spec key={field} name={nameOf(locale, field)}><Sign field={field} /></Spec>)}</Row>
      </Part>
    </>
  );
}

export const baseSections: readonly SectionInfo[] = [
  { id: "colors", title: "Màu", Content: Colors },
  { id: "type", title: "Chữ", Content: Type },
  { id: "space", title: "Khoảng cách và góc", Content: Space },
  { id: "layouts", title: "Bố cục", Content: Layouts },
  { id: "icons", title: "Biểu tượng", Content: Icons },
];
