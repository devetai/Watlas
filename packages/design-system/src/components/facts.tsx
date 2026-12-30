import { Children, type ReactNode } from "react";
import { type FieldId, Sign } from "../primitives/sign";
import "./facts.css";

export type FactsProps = {
  /** Leave it out where a heading or a sign beside it already names the field. */
  field?: { id: FieldId; name: string };
  /** Short facts, each a word or a number with its unit: length, time, level. */
  children: ReactNode;
};

/** Only what helps to choose. Every child becomes one fact. */
export function Facts({ field, children }: FactsProps) {
  return (
    <span className="facts">
      {field && <span><Sign field={field.id} />{field.name}</span>}
      {Children.map(children, fact => <span>{fact}</span>)}
    </span>
  );
}
