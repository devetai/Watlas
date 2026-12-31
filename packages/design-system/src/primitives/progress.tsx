import type { FieldId } from "./sign";
import "./progress.css";

/** maybe: a step that is on some ways only, while the way is still open. */
export type ProgressState = "open" | "active" | "done" | "skipped" | "maybe";
export type ProgressProps = {
  /** Name of the bar. */
  label: string;
  /** Says the same in words and stands beside the bar. */
  text: string;
  /** One piece for each step on the way. */
  states: readonly ProgressState[];
  field?: FieldId;
};

export function Progress({ label, text, states, field }: ProgressProps) {
  const counted = states.filter(state => state !== "skipped");
  // As long as a choice can still change the length, no number is given as the end: the words say the range.
  const known = !states.includes("maybe");
  return (
    <div className="progress" data-field={field}>
      <div
        className="progress-line"
        role="progressbar"
        aria-label={label}
        {...(known && { "aria-valuemin": 0, "aria-valuemax": counted.length, "aria-valuenow": counted.filter(state => state === "done").length })}
        aria-valuetext={text}
      >
        {/* biome-ignore lint/suspicious/noArrayIndexKey: a piece is its place */}
        {counted.map((state, index) => <i key={index} data-state={state} />)}
      </div>
      <span>{text}</span>
    </div>
  );
}
