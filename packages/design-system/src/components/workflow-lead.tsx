import { WorkflowEntry, type WorkflowEntryProps } from "./workflow-entry";
import "./workflow-lead.css";

export type WorkflowLeadProps = Omit<WorkflowEntryProps, "size"> & {
  /** lead: the first of a group. title: the one a page begins with. Each once in a view. */
  size?: "lead" | "title";
};

/** The workflow that a group or a page begins with. Apart from WorkflowEntry, because most lists have none. */
export const WorkflowLead = ({ size = "lead", ...rest }: WorkflowLeadProps) => <WorkflowEntry {...rest} size={size} />;
