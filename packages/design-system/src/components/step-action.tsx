import { useId } from "react";
import { Button } from "../primitives/button";
import "./step-action.css";

export type StepActionProps = {
  label: string;
  /** What is still missing. While it is set the button is locked, and a press asks the caller to show it. */
  missing?: string;
  /** Read out when nothing is missing any more. */
  ready?: string;
  /** Words under a button that is free: what the press will do. */
  note?: string;
  onPress: () => void;
};

/** Begins or finishes a step. The reason of the lock stands under the button. */
export function StepAction({ label, missing, ready, note, onPress }: StepActionProps) {
  const id = useId();
  return (
    <div className="step-action">
      <Button lockedBy={missing ? id : undefined} onClick={onPress}>{label}</Button>
      {/* biome-ignore lint/a11y/useSemanticElements: an output takes its text from a label, so it cannot describe the button */}
      <p id={id} className={missing ?? note ? undefined : "said"} role="status">{missing ?? note ?? ready}</p>
    </div>
  );
}
