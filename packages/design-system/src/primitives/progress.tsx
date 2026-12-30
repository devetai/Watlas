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
  /** The bar fills the width it has. */
  wide?: boolean;
};

export function Progress({ label, text, states, field, wide }: ProgressProps) {
  const counted = states.filter(state => state !== "skipped");
  return (
    <div className="progress" data-field={field} data-wide={wide || undefined}>
      <div
        className="progress-line"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={counted.length}
        aria-valuenow={counted.filter(state => state === "done").length}
        aria-valuetext={text}
      >
        {/* biome-ignore lint/suspicious/noArrayIndexKey: a piece is its place */}
        {states.map((state, index) => <i key={index} data-state={state} />)}
      </div>
      <span>{text}</span>
    </div>
  );
}
