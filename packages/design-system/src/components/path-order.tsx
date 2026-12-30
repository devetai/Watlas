import type { ReactNode } from "react";
import type { FieldId } from "../primitives/sign";
import "./path-order.css";

export type PathOrderProps = {
  steps: readonly {
    id: string;
    field: FieldId;
    /** Strand of this workflow. The last one leads nowhere and needs none. */
    strand?: ReactNode;
    /** WorkflowEntry. */
    entry: ReactNode;
  }[];
};

/** The workflows of a path from first to last. */
export function PathOrder({ steps }: PathOrderProps) {
  return (
    <ol className="path-order">
      {steps.map((step, index) => (
        <li key={step.id} data-field={step.field}>
          {/* The list already counts for screen readers. */}
          <b aria-hidden="true">{index + 1}</b>
          {index < steps.length - 1 && step.strand}
          <div>{step.entry}</div>
        </li>
      ))}
    </ol>
  );
}
