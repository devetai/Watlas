import type { MouseEvent } from "react";
import { ButtonLink } from "./button";
import "./pagination.css";

type Step = { href: string; label: string };
export type PaginationProps = {
  /** Name of the navigation. */
  label: string;
  /** `number` is shown, `label` is read: "Page 2 of 5". */
  pages: readonly { href: string; number: string; label: string; current?: boolean }[];
  previous?: Step;
  next?: Step;
  /** For a list that changes in place. Without it the links load the page. */
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
};

export function Pagination({ label, pages, previous, next, onNavigate }: PaginationProps) {
  const follow = (href: string) => onNavigate && ((event: MouseEvent<HTMLAnchorElement>) => onNavigate(event, href));
  return (
    <nav className="pages" aria-label={label}>
      {/* An empty place keeps the numbers in the middle. */}
      {previous ? <ButtonLink look="plain" rel="prev" href={previous.href} onClick={follow(previous.href)}>{previous.label}</ButtonLink> : <span />}
      <ol>
        {pages.map(page => (
          <li key={page.number}>
            <a href={page.href} aria-label={page.label} aria-current={page.current ? "page" : undefined} onClick={follow(page.href)}>{page.number}</a>
          </li>
        ))}
      </ol>
      {next ? <ButtonLink look="plain" rel="next" href={next.href} onClick={follow(next.href)}>{next.label}</ButtonLink> : <span />}
    </nav>
  );
}
