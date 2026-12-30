import type { ReactNode } from "react";
import "./path-row.css";
import "./path-entry.css";

export type PathEntryProps = {
  title: string;
  href: string;
  lang?: string;
  summary?: string;
  facts?: ReactNode;
  /** Chain of its workflows. */
  chain: ReactNode;
  /** Its workflows in order, as a list in two columns. */
  workflows?: readonly { href: string; title: string; lang?: string }[];
  level?: "h2" | "h3" | "h4";
};

/** A learning path in a list, larger than PathRow, with its text and its workflows. Put it into a `ul`. */
export function PathEntry({ title, href, lang, summary, facts, chain, workflows, level: Title = "h3" }: PathEntryProps) {
  return (
    <li className="grid path-row path-entry">
      <div className="path-what">
        <Title className="path-name" lang={lang}><a href={href}>{title}</a></Title>
        {summary && <p className="path-text" lang={lang}>{summary}</p>}
        {facts}
      </div>
      <div className="path-route">
        {chain}
        {workflows && <ol>{workflows.map(item => <li key={item.href} lang={item.lang}><a href={item.href}>{item.title}</a></li>)}</ol>}
      </div>
    </li>
  );
}
