import { Loading } from "@watlas/design-system/primitives/loading";
import { type Locale, localePath } from "../i18n/locale";
import { savedTexts } from "../i18n/saved";
import type { DashboardWorkflow } from "../lib/bookmarks";
import Desk from "./desk/Desk";
import "@watlas/design-system/patterns/desk.css";
import "./desk/desk.css";

/** The page before the browser has read its data, and then the desk itself. */
export default function MyWorkflows({ locale, title, workflows }: { locale: Locale; title: string; workflows: DashboardWorkflow[] }) {
  const text = savedTexts[locale];
  return (
    <Desk locale={locale} title={title} workflows={workflows} reading={
      <div className="wrap desk-top">
        <header className="desk-head"><h1>{title}</h1><nav><a href={localePath(locale, "explore/")}>{text.explore}</a></nav></header>
        <div className="desk-reading"><Loading lines={4}>{text.reading}</Loading></div>
      </div>
    } />
  );
}
