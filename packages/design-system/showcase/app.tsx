import { type ReactNode, useEffect, useState } from "react";
import { Segmented } from "../src/primitives/segmented";
import { type ThemeChoice, themeChoices } from "../src/theme/theme";
import type { Locale } from "./data";
import { baseSections } from "./sections-base";
import { componentSections } from "./sections-components";
import { primitiveSections } from "./sections-primitives";

export type SectionInfo = {
  id: string;
  title: string;
  /** The parts stand on the ground of the page and not on a sheet. */
  ground?: boolean;
  Content: (props: { locale: Locale }) => ReactNode;
};
const sections: readonly SectionInfo[] = [...baseSections, ...primitiveSections, ...componentSections];

const WIDTHS = ["full", "320", "390", "768", "1440"] as const;
type Width = (typeof WIDTHS)[number];
type View = { locale: Locale; theme: ThemeChoice; width: Width };
const START: View = { locale: "vi", theme: "system", width: "full" };
const THEME_NAMES: Record<ThemeChoice, string> = { system: "Theo hệ thống", light: "Sáng", dark: "Tối" };

/** The address holds the choices, so that a picture or a link shows the same: ?lang=en&theme=dark&width=390&only=buttons */
const address = (view: View, more: Record<string, string> = {}) => `?${new URLSearchParams({ lang: view.locale, theme: view.theme, width: view.width, ...more })}`;

export function Showcase() {
  const [view, setView] = useState(START);
  const [only, setOnly] = useState<string>();
  const [framed, setFramed] = useState(false);
  const [ready, setReady] = useState(false);
  // The address is read after the first drawing: static HTML knows only the first choices.
  useEffect(() => {
    const asked = new URLSearchParams(location.search);
    setView({
      locale: asked.get("lang") === "en" ? "en" : "vi",
      theme: themeChoices.find(theme => theme === asked.get("theme")) ?? "system",
      width: WIDTHS.find(width => width === asked.get("width")) ?? "full"
    });
    setOnly(asked.get("only") ?? undefined);
    setFramed(asked.has("framed"));
    setReady(true);
  }, []);
  useEffect(() => {
    if (view.theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = view.theme;
  }, [view.theme]);
  const change = (more: Partial<View>) => {
    const next = { ...view, ...more };
    setView(next);
    history.replaceState(null, "", address(next));
  };

  const shown = only ? sections.filter(section => section.id === only) : sections;
  const content = shown.map(({ id, title, ground, Content }) => (
    <section key={id} id={id} className="wrap show-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <div className="show-sheet" data-ground={ground || undefined}><Content locale={view.locale} /></div>
    </section>
  ));
  if (only || framed) return <main data-ready={ready || undefined}>{!only && <h1 className="said">Hệ thống thiết kế 2.0</h1>}{content}</main>;
  return (
    <main data-ready={ready || undefined}>
      <header className="wrap show-head">
        <h1>Hệ thống thiết kế 2.0</h1>
        <p className="lead">Màu, chữ, thành phần và hình vẽ của Watlas ở mọi trạng thái. Nội dung mẫu lấy từ workflow thật.</p>
        <div className="show-switches">
          <Segmented label="Nền" value={view.theme} options={themeChoices.map(value => ({ value, label: THEME_NAMES[value] }))} onChange={theme => change({ theme })} />
          <Segmented label="Ngôn ngữ của nội dung mẫu" value={view.locale} options={[{ value: "vi", label: "Tiếng Việt" }, { value: "en", label: "English" }]} onChange={locale => change({ locale })} />
          <Segmented label="Chiều rộng" value={view.width} options={WIDTHS.map(value => ({ value, label: value === "full" ? "Cả trang" : `${value} px` }))} onChange={width => change({ width })} />
        </div>
        {view.width === "full" && (
          <nav aria-label="Các phần"><ul className="show-list">{sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ul></nav>
        )}
      </header>
      {view.width === "full" ? content : (
        // A frame of its own, because media queries ask for the width of the window.
        <div className="show-frames">
          <iframe key={address(view)} className="show-frame" title={`Các thành phần ở ${view.width} px`} width={view.width} src={address({ ...view, width: "full" }, { framed: "1" })} />
        </div>
      )}
    </main>
  );
}
