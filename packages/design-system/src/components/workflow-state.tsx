import type { ReactNode } from "react";
import "./workflow-state.css";

export type WorkflowStateProps = {
  /** StepSign of the step the reader is at, or of the finished end. */
  sign: ReactNode;
  /** "Done", or "In progress, 2 of 5 steps done". */
  children: ReactNode;
  /** Leads to the step, where the row itself leads to the description. */
  href?: string;
  /** medium: under a WorkflowEntry with a summary; its sign has 22 px. small: in a table or a dense list; 20 px. */
  size?: "small" | "medium";
};

/** What the reader has done with a workflow, for lists. */
export function WorkflowState({ sign, children, href, size = "small" }: WorkflowStateProps) {
  return <span className="workflow-state" data-size={size === "small" ? undefined : size}>{sign}{href ? <a href={href}>{children}</a> : children}</span>;
}
