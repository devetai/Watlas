import type { ReactNode } from "react";
import { classNames } from "../primitives/class-names";
import type { FieldId } from "../primitives/sign";
import "./workflow-entry.css";
import "./collection-entry.css";

export type CollectionEntryProps = {
  title: string;
  href: string;
  summary?: string;
  lang?: string;
  facts?: ReactNode;
  field?: FieldId;
  /** CollectionCover, or the Chain of a path. */
  cover?: ReactNode;
  /** text: a line without a cover. */
  size?: "large" | "medium" | "text";
  level?: "h2" | "h3" | "h4";
};

export function CollectionEntry({ title, href, summary, lang, facts, field, cover, size = "text", level: Title = "h3" }: CollectionEntryProps) {
  return (
    <article className="collections-item entry" data-size={size} data-field={field}>
      {cover}
      <Title lang={lang}><a href={href}>{title}</a></Title>
      {summary && <p lang={lang}>{summary}</p>}
      {facts}
    </article>
  );
}

export type CollectionGroupProps = {
  /** Where the large one stands. row: all have the same weight. */
  form?: "left" | "right" | "column" | "row";
  /** One large entry, two of medium size, then entries of text. */
  children: ReactNode;
};

export function CollectionGroup({ form = "left", children }: CollectionGroupProps) {
  return <div className={classNames(form !== "row" && "grid", "collections-group")} data-form={form}>{children}</div>;
}
