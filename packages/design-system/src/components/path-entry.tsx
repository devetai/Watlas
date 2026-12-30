import type { ReactNode } from "react";
import { classNames } from "../primitives/class-names";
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
  /** A sentence under the chain. */
  note?: ReactNode;
  /** large: with text and workflows. stacked: inside running text, where the name is no heading. */
  look: "large" | "stacked";
  level?: "h2" | "h3" | "h4";
};

/** A learning path in a list, with more than PathRow says. Put it into a `ul`. */
export function PathEntry({ title, href, lang, summary, facts, chain, workflows, note, look, level = "h3" }: PathEntryProps) {
  const Title = look === "stacked" ? "p" : level;
  return (
    <li className={classNames(look !== "stacked" && "grid", "path-row")} data-look={look}>
      <div className="path-what">
        <Title className="path-name" lang={lang}><a href={href}>{title}</a></Title>
        {summary && <p className="path-text" lang={lang}>{summary}</p>}
        {look !== "stacked" && facts}
      </div>
      <div className="path-route">
        {chain}
        {workflows && <ol>{workflows.map(item => <li key={item.href} lang={item.lang}><a href={item.href}>{item.title}</a></li>)}</ol>}
        {note && <p>{note}</p>}
      </div>
      {look === "stacked" && facts}
    </li>
  );
}
