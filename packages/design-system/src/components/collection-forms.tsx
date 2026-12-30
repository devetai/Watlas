import type { ReactNode } from "react";
import "./collection-entry.css";
import "./collection-forms.css";

export type CollectionFormProps = {
  /** right, column: the large one stands on the other side, or beside a column of text. row: all have the same weight. */
  form: "right" | "column" | "row";
  children: ReactNode;
};

/** A CollectionGroup in another form, for a page with several of them. */
export function CollectionForm({ form, children }: CollectionFormProps) {
  return form === "row" ? <div className="collections-row">{children}</div> : <div className="grid collections-group" data-form={form}>{children}</div>;
}
