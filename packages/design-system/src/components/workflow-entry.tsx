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
  /** WorkflowState, under the entry. */
  state?: ReactNode;
  level?: "h2" | "h3" | "h4";
  /** Set by WorkflowLead, which has the styles. */
  size?: "lead" | "title";
};

/** What WorkflowEntry and SaveEntry share. Pages use one of the two. */
export function EntryBase({ title, href, summary, lang, field, figure, facts, save, state, level: Title = "h3", size, split }: WorkflowEntryProps & { save?: ReactNode; split?: boolean | undefined }) {
  return (
    <>
      <article className="entry" data-field={field} data-size={size} data-split={split || undefined} data-save={save ? true : undefined}>
        <Title lang={lang}><a href={href}>{title}</a></Title>
        {summary && <p lang={lang}>{summary}</p>}
        {(figure || facts || save) && <div className="entry-foot">{figure}{facts}{save}</div>}
      </article>
      {state}
    </>
  );
}

/** A workflow in a list. No box: the title is the link, the rest helps to choose. */
export const WorkflowEntry = (props: WorkflowEntryProps) => <EntryBase {...props} />;
