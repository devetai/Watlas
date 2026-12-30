import type { ReactNode } from "react";
import type { FieldId } from "../primitives/sign";
import "./workflow-entry.css";

export type WorkflowEntryProps = {
  title: string;
  href: string;
  summary?: string;
  /** Language of title and summary when it is not that of the page. */
  lang?: string;
  /** Colors the drawing. */
  field?: FieldId;
  /** Figure of the route. */
  figure?: ReactNode;
  facts?: ReactNode;
  /** BookmarkButton. */
  save?: ReactNode;
  /** WorkflowState, under the entry. */
  state?: ReactNode;
  level?: "h2" | "h3" | "h4";
  /** medium: in an order of large numbers. lead: the first of a group. title: the one a page begins with. lead and title once in a view. */
  size?: "small" | "medium" | "lead" | "title";
  /** Words on the left and facts on the right, for a list as wide as the page. */
  split?: boolean;
};

/** A workflow in a list. No box: the title is the link, the rest helps to choose. */
export function WorkflowEntry({ title, href, summary, lang, field, figure, facts, save, state, level: Title = "h3", size = "small", split }: WorkflowEntryProps) {
  return (
    <>
      <article className="entry" data-field={field} data-size={size === "small" ? undefined : size} data-split={split || undefined} data-save={save ? true : undefined}>
        <Title lang={lang}><a href={href}>{title}</a></Title>
        {summary && <p lang={lang}>{summary}</p>}
        {(figure || facts || save) && <div className="entry-foot">{figure}{facts}{save}</div>}
      </article>
      {state}
    </>
  );
}
