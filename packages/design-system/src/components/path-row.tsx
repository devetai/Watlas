import type { ReactNode } from "react";
import "./path-row.css";

export type PathRowProps = {
  title: string;
  href: string;
  lang?: string;
  facts?: ReactNode;
  /** Chain of its workflows. */
  chain: ReactNode;
  /** A sentence under the chain. */
  note?: ReactNode;
  level?: "h2" | "h3" | "h4";
};

/** A learning path as a line of a list: its name, and its route beside it. Put rows into a `ul`. PathEntry says more. */
export function PathRow({ title, href, lang, facts, chain, note, level: Title = "h3" }: PathRowProps) {
  return (
    <li className="grid path-row">
      <div className="path-what">
        <Title className="path-name" lang={lang}><a href={href}>{title}</a></Title>
        {facts}
      </div>
      <div className="path-route">
        {chain}
        {note && <p>{note}</p>}
      </div>
    </li>
  );
}
