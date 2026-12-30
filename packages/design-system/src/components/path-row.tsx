import type { ReactNode } from "react";
import { classNames } from "../primitives/class-names";
import "./path-row.css";

export type PathRowProps = {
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
  /** row: a line of a list. large: with text and workflows. stacked: inside running text, where the name is no heading. */
  look?: "row" | "large" | "stacked";
  level?: "h2" | "h3" | "h4";
};

/** A learning path in a list. Put rows into a `ul`. */
export function PathRow({ title, href, lang, summary, facts, chain, workflows, note, look = "row", level = "h3" }: PathRowProps) {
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
