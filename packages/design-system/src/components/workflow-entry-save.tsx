import type { ReactNode } from "react";
import { EntryBase, type WorkflowEntryProps } from "./workflow-entry";
import "./workflow-entry-save.css";

export type SaveEntryProps = Omit<WorkflowEntryProps, "size"> & {
  /** BookmarkButton. */
  save?: ReactNode;
  /** Words on the left and facts on the right, for a list as wide as the page. */
  split?: boolean;
};

/** A WorkflowEntry with a save button. Apart from it, because the page of a workflow lists others without one and pays for no rule of it. */
export const SaveEntry = (props: SaveEntryProps) => <EntryBase {...props} />;
