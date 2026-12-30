import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Dropdown } from "../primitives/dropdown";
import { Icon } from "../primitives/icon";
import { Key } from "../primitives/key";
import { OptionList } from "../primitives/option-list";
import { Segmented } from "../primitives/segmented";
import { type FieldId, Sign } from "../primitives/sign";
import { type ThemeChoice, themeChoices } from "../theme/theme";
import { BrandMark } from "./brand-mark";
import "./site-header.css";

export type SiteHeaderLink = {
  href: string;
  label: string;
  /** page: this page. location: a page inside it. */
  current?: "page" | "location";
};
export type SiteHeaderProps = {
  /** Link that passes the header: `href` is the id of `<main class="page" tabindex="-1">`. */
  skip: { href: string; label: string };
  home: { href: string; label: string; current?: boolean };
  /** Name of the navigation. */
  navLabel: string;
  /** Explore first: the menu shows the fields under it. The last one stands at the end of the menu, after the pages of the reader. */
  pages: readonly SiteHeaderLink[];
  fields: readonly { id: FieldId; href: string; label: string; current?: boolean }[];
  saved: SiteHeaderLink;
  /** The workflow of the last visit, in the menu. */
  resume?: { href: string; label: string };
  search: {
    label: string;
    /** The page also listens to "/". A key without Control needs a way to turn it off (WCAG 2.1.4), so the site leaves it false. */
    shortcut: boolean;
    /** The key with Control or Command that the page listens to, as `aria-keyshortcuts` writes it. */
    keys?: string;
    /** Pressed, but the panel is still on its way. */
    busy?: boolean;
    onOpen: () => void;
    /** The pointer or the focus is on the button: what the search needs can load. */
    onIntent?: () => void;
  };
  /** `label` is set where the link does not lead to the same page. Without another language there is no link. */
  language?: { href: string; lang: string; name: string; label?: string };
  theme: { label: string; value: ThemeChoice; names: Readonly<Record<ThemeChoice, string>>; onChange: (value: ThemeChoice) => void };
  menuLabel: string;
  /** The menu of a phone has opened: `resume` is needed only now. */
  onMenu?: () => void;
};

const PageLink = ({ href, label, current }: SiteHeaderLink) => <a href={href} aria-current={current}>{label}</a>;

export function SiteHeader({ skip, home, navLabel, pages, fields, saved, resume, search, language, theme, menuLabel, onMenu }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useId();
  const themes = themeChoices.map(value => ({ value, label: theme.names[value], icon: value }));
  const [first, ...others] = pages;
  const last = others.at(-1);
  // Back shows a kept page as it was left, with the menu open over a choice already made.
  useEffect(() => {
    const close = (event: PageTransitionEvent) => {
      if (event.persisted) setOpen(false);
    };
    addEventListener("pageshow", close);
    return () => removeEventListener("pageshow", close);
  }, []);
  const turn = () => {
    if (!open) onMenu?.();
    setOpen(!open);
  };
  const leave = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !open) return;
    setOpen(false);
    button.current?.focus();
  };
  return (
    <>
      <a className="skip" href={skip.href}>{skip.label}</a>
      <header className="masthead">
        <div className="wrap">
          <a className="brand" href={home.href} aria-label={home.label} aria-current={home.current ? "page" : undefined}><BrandMark />watlas</a>
          <nav className="nav wide" aria-label={navLabel}>{pages.map(page => <PageLink key={page.href} {...page} />)}</nav>
          <div className="prefs">
            <button
              type="button"
              className="search-open"
              aria-label={search.label}
              aria-haspopup="dialog"
              aria-busy={search.busy || undefined}
              aria-keyshortcuts={`${search.shortcut ? "/ " : ""}${search.keys ?? "Control+K"}`}
              onClick={search.onOpen}
              onPointerEnter={search.onIntent}
              onFocus={search.onIntent}
            >
              <Icon name="search" />
              <span className="search-word">{search.label}</span>
              {search.shortcut && <span className="search-key" aria-hidden="true"><Key>/</Key></span>}
            </button>
            <span className="wide"><PageLink {...saved} /></span>
            {language && <a className="language" href={language.href} hrefLang={language.lang} lang={language.lang} aria-label={language.label}>{language.name}</a>}
            <span className="wide">
              <Dropdown icon={theme.value} iconOnly end label={`${theme.label}: ${theme.names[theme.value]}`}>
                <OptionList label={theme.label} value={theme.value} options={themes} onChange={theme.onChange} />
              </Dropdown>
            </span>
            <button type="button" ref={button} className="menu-button" aria-expanded={open} aria-controls={menu} onClick={turn} onKeyDown={leave}>
              <Icon name={open ? "close" : "menu"} />
              <span>{menuLabel}</span>
            </button>
          </div>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: listens for Escape of the controls inside */}
          <div id={menu} className="menu" data-open={open || undefined} onKeyDown={leave}>
            <nav aria-label={navLabel}>
              {first && (
                <div className="menu-lead">
                  <PageLink {...first} />
                  <div className="menu-fields">
                    {fields.map(field => <a key={field.id} href={field.href} aria-current={field.current ? "page" : undefined}><Sign field={field.id} />{field.label}</a>)}
                  </div>
                </div>
              )}
              {others.slice(0, -1).map(page => <PageLink key={page.href} {...page} />)}
              <div className="menu-lead">
                <PageLink {...saved} />
                {resume && <a className="menu-resume" href={resume.href}>{resume.label}</a>}
              </div>
              {last && <PageLink {...last} />}
            </nav>
            <div className="menu-theme">
              <span aria-hidden="true">{theme.label}</span>
              <Segmented label={theme.label} value={theme.value} options={themes} onChange={theme.onChange} />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
