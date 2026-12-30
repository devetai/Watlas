import type { ReactNode } from "react";
import { BrandMark } from "./brand-mark";
import "./site-footer.css";

export type SiteFooterLink = { href: string; label: string; current?: "page" | "location" };
export type SiteFooterProps = {
  /** The name of the site, and a link to its first page. */
  home: { href: string; label: string };
  /** Name of the navigation. It differs from that of the header. */
  navLabel: string;
  pages: readonly SiteFooterLink[];
  /** `label` is set where the link does not lead to the same page. */
  language?: { href: string; lang: string; name: string; label?: string };
  /** Where the source of the site is. */
  source?: { href: string; label: string };
  /** Where progress is kept. */
  note: ReactNode;
  /** License and terms. */
  legal: ReactNode;
};

/** Needs no script. */
export function SiteFooter({ home, navLabel, pages, language, source, note, legal }: SiteFooterProps) {
  return (
    <footer className="colophon">
      <div className="wrap">
        <a className="brand" href={home.href} aria-label={home.label}><BrandMark />watlas</a>
        <nav aria-label={navLabel}>
          <ul>
            {pages.map(page => <li key={page.href}><a href={page.href} aria-current={page.current}>{page.label}</a></li>)}
            {source && <li><a href={source.href}>{source.label}</a></li>}
            {language && <li><a href={language.href} hrefLang={language.lang} lang={language.lang} aria-label={language.label}>{language.name}</a></li>}
          </ul>
        </nav>
        <div className="colophon-words">
          <p>{note}</p>
          <p>{legal}</p>
        </div>
      </div>
    </footer>
  );
}
