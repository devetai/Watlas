import type { ReactNode } from "react";
import "./site-footer.css";

export type SiteFooterProps = {
  /** Where progress is kept. */
  note: ReactNode;
  /** Guides. Leave them out where the page lists them itself. */
  links?: readonly { href: string; label: string }[];
  /** License and terms. */
  legal: ReactNode;
};

export function SiteFooter({ note, links, legal }: SiteFooterProps) {
  return (
    <footer className="colophon">
      <div className="wrap">
        <p>{note}</p>
        {links && links.length > 0 && <ul>{links.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>}
        <p>{legal}</p>
      </div>
    </footer>
  );
}
