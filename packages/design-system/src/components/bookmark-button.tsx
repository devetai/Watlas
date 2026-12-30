import { classNames } from "../primitives/class-names";
import { Button } from "../primitives/button";
import { IconButton } from "../primitives/icon-button";

export type BookmarkButtonProps = {
  saved: boolean;
  onToggle: (saved: boolean) => void;
  /** What is saved has not been read yet: a press does nothing. */
  busy?: boolean;
  /** Id of the element that says why nothing can be saved, for example a damaged storage. A press does nothing. */
  lockedBy?: string;
} & (
  | {
    /** The icon alone. Name with the workflow in it: "Save: Debug a bug". */
    label: string;
    words?: undefined;
    workflow?: undefined;
  }
  | {
    /** Words beside the icon: "Save workflow". */
    words: string;
    /** Title of the workflow. Screen readers hear it after the words. */
    workflow: string;
    label?: undefined;
  }
);

export function BookmarkButton({ saved, onToggle, busy, lockedBy, label, words, workflow }: BookmarkButtonProps) {
  const icon = saved ? "saved" : "save";
  const press = () => {
    if (!busy && !lockedBy) onToggle(!saved);
  };
  if (words !== undefined) {
    return <Button look="text" icon={icon} aria-label={`${words}: ${workflow}`} aria-pressed={saved} busy={busy} lockedBy={lockedBy} onClick={press}>{words}</Button>;
  }
  return (
    <IconButton
      icon={icon}
      label={label}
      aria-pressed={saved}
      aria-busy={busy || undefined}
      aria-disabled={lockedBy ? true : undefined}
      aria-describedby={classNames(lockedBy)}
      onClick={press}
    />
  );
}
