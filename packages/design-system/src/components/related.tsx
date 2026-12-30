import { type ReactElement, useId } from "react";
import "./related.css";

export type RelatedProps = {
  title: string;
  /** WorkflowEntry elements with a key. */
  children: readonly ReactElement[];
};

/** Workflows that go with this one. */
export function Related({ title, children }: RelatedProps) {
  const id = useId();
  return (
    <section className="related" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul>{children.map(entry => <li key={entry.key}>{entry}</li>)}</ul>
    </section>
  );
}
