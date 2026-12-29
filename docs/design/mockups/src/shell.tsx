import { type ReactNode, useEffect, useRef, useState } from "react";
import { controlTexts } from "../../../../apps/web/src/i18n/controls";
import { anchors, pageTexts } from "../../../../apps/web/src/i18n/pages";
import { searchTexts } from "../../../../apps/web/src/i18n/search";
import { collection, DOMAINS, guides, inLocale, item, label, type Locale } from "./data";
import { type Place, to, usePlace } from "./router";
import { box, changed, recent, useStore, workflowsWithProgress } from "./store";
import { Dropdown, Icon, IconButton, Key, Options, Sign, Switch, Toasts, useKeys } from "./ui";

export const Mark = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 1H4.1L8.05 23 12 1 15.95 23 19.9 1H21V23H3ZM6.8 1H10.85L8.83 12.3ZM14.7 1H18.75L16.73 12.3Z" /></svg>;
type Theme = "system" | "light" | "dark";
/** System, light or dark, as on the site. `?theme=` in the address of the file sets it for pictures. */
export const useTheme = () => {
  useStore(); const known = box.getItem("theme") ?? new URLSearchParams(location.search).get("theme"), theme: Theme = known === "light" || known === "dark" ? known : "system";
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  return [theme, (t: Theme) => { box.setItem("theme", t); changed(); }] as const;
};
/** The same page in the other language with its filters. A keyword and a page number belong to their language. A page without a translation leads to the library, and the link says so. */
export function otherLanguage(p: Place) {
  const l: Locale = p.locale === "vi" ? "en" : "vi", [section, id] = p.parts, query = new URLSearchParams(p.query); for (const k of ["q", "page", "search", "map"]) query.delete(k);
  const exact = !id || (section === "workflows" ? inLocale(l, id) : section === "collections" ? !!collection(l, id) : section === "guides" ? guides(l).some(g => g.id === id) : true);
  return { l, exact, href: exact ? to(l, p.path, query) : to(l) };
}
/** The unfinished workflow that was opened last. */
export function useLatest(l: Locale) {
  useStore(); const seen = recent() as string[], open = workflowsWithProgress(l).filter(({ w, read }) => read.session?.status === "in-progress" && (l === "vi" || inLocale(l, w.id)));
  return open.sort((a, b) => (seen.indexOf(a.w.id) + 1 || 999) - (seen.indexOf(b.w.id) + 1 || 999));
}
export const openSearch = () => dispatchEvent(new Event("mockup:search"));

export function Shell({ children }: { children: ReactNode }) {
  const place = usePlace(), l = place.locale, t = pageTexts[l].shell, c = controlTexts[l], [theme, setTheme] = useTheme(), [open, setOpen] = useState(false), [keys] = useKeys(), menu = useRef<HTMLButtonElement>(null), other = otherLanguage(place), [section, id] = place.parts, latest = useLatest(l)[0];
  // A new page starts at its top with nothing focused, as after a page load; a page that sets its own focus keeps it.
  useEffect(() => { document.documentElement.lang = l; setOpen(false); const h = document.querySelector("h1")?.textContent; document.title = h ? `${h} · Watlas` : "Watlas"; const at = document.activeElement; if (at instanceof HTMLElement && at.closest(".masthead")) at.blur(); }, [l, place.path]);
  const link = (path: string, name: ReactNode) => <a key={path} href={to(l, path)} aria-current={section === path ? (id ? "location" : "page") : undefined}>{name}</a>;
  const themes = [{ id: "system" as const, label: c.system, icon: "system" as const }, { id: "light" as const, label: c.light, icon: "light" as const }, { id: "dark" as const, label: c.dark, icon: "dark" as const }];
  const language = <a className="language" href={other.href} lang={other.l} hrefLang={other.l} aria-label={other.exact ? undefined : pageTexts[other.l].shell.library}>{other.l === "en" ? "English" : "Tiếng Việt"}</a>;
  return <>
    <button type="button" className="skip" onClick={() => document.getElementById("main")?.focus()}>{t.skip}</button>
    <header className="masthead"><div className="wrap">
      <a className="brand" href={to(l)} aria-label={t.brand} aria-current={section ? undefined : "page"}><Mark />watlas</a>
      <nav className="nav wide" aria-label={t.navigation}>{link("explore", t.explore)}{link("collections", t.collections)}{link("guides", t.guides)}{link("about", t.about)}</nav>
      <div className="prefs">
        <button type="button" className="search-open" aria-label={t.search} aria-haspopup="dialog" aria-keyshortcuts={keys ? "/ Control+K" : "Control+K"} onClick={openSearch}><Icon name="search" /><span className="search-word">{t.search}</span>{keys && <span className="search-key" aria-hidden="true"><Key>/</Key></span>}</button>
        <span className="wide">{link("my-workflows", t.saved)}</span>
        {language}
        <span className="wide"><Dropdown icon={theme} iconOnly end label={`${c.theme}: ${c[theme]}`}><Options label={c.theme} value={theme} options={themes} onChange={setTheme} /></Dropdown></span>
        <button type="button" ref={menu} className="menu-button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} /><span>Menu</span></button>
      </div>
      <div id="menu" className="menu" hidden={!open} onKeyDown={e => { if (e.key === "Escape") { setOpen(false); menu.current?.focus(); } }}>
        <nav aria-label={t.navigation}>
          <div className="menu-lead">{link("explore", t.explore)}<div className="menu-fields">{DOMAINS.map(d => <a key={d} href={to(l, `explore/${d}`)} aria-current={section === "explore" && id === d ? "page" : undefined}><Sign field={d} />{label(l, "domains", d)}</a>)}</div></div>
          {link("collections", t.collections)}{link("guides", t.guides)}
          <div className="menu-lead">{link("my-workflows", t.saved)}{latest && <a className="menu-resume" href={to(l, `workflows/${latest.w.id}/work`)}>{searchTexts[l].resume(item(l, latest.w.id)?.title)}</a>}</div>
          {link("about", t.about)}
        </nav>
        <div className="menu-theme"><span aria-hidden="true">{c.theme}</span><Switch label={c.theme} value={theme} options={themes} onChange={setTheme} /></div>
      </div>
    </div></header>
    <main id="main" tabIndex={-1}>{children}</main>
    <Toasts />
    <footer className="colophon"><div className="wrap">
      <p>{pageTexts[l].saved.note}</p>
      {section && section !== "guides" && <ul>{guides(l).map(g => <li key={g.id}><a href={to(l, `guides/${g.id}`)}>{g.title}</a></li>)}</ul>}
      <p>{pageTexts[l].workflow.rights}. <a href={to(l, "about", { at: anchors[l].license })}>{pageTexts[l].workflow.terms}</a></p>
    </div></footer>
  </>;
}
