import type { ReactNode } from "react";
import type { FieldId } from "../primitives/sign";
import "./progress-summary.css";

export type ProgressSummaryProps = {
  title: string;
  href: string;
  lang?: string;
  field: FieldId;
  /** Where the reader is: "You are at <em>…</em>". */
  at: ReactNode;
  /** Strip of the route with its states. */
  strip: ReactNode;
  /** The same in words: "2 of 5 steps". */
  count: string;
  /** Going on, and deleting. */
  actions: ReactNode;
};

/** A workflow under way, as a row of a `ul`. */
export function ProgressSummary({ title, href, lang, field, at, strip, count, actions }: ProgressSummaryProps) {
  return (
    <li className="progress-row" data-field={field}>
      <div>
        <h3 lang={lang}><a href={href}>{title}</a></h3>
        <p>{at}</p>
      </div>
      <div className="progress-way">{strip}<p>{count}</p></div>
      <div className="progress-acts">{actions}</div>
    </li>
  );
}
