import { useId } from "react";
import "./page-nav.css";

export type PageNavProps = {
  title: string;
  /** Addresses inside the page: "#section-2". The target needs tabIndex -1, so that the focus moves with the page. */
  items: readonly { href: string; label: string }[];
};

/** The sections of a long page. */
export function PageNav({ title, items }: PageNavProps) {
  const id = useId();
  return (
    <nav className="page-nav" aria-labelledby={id}>
      <p id={id}>{title}</p>
      <ol>{items.map(item => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}</ol>
    </nav>
  );
}
