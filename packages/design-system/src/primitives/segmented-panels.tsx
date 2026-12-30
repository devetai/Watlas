import type { ReactNode } from "react";
import type { FieldId } from "./sign";
import "./segmented.css";
import "./segmented-panels.css";

export type SegmentedPanelsProps = {
  /** Name of the group. */
  label: string;
  /** Name of the radio group in the page. */
  name: string;
  /** Two or three. The first one is shown at the start. */
  options: readonly { value: string; label: ReactNode; /** Color of the part while it is chosen. */ field?: FieldId; panel: ReactNode }[];
};

/**
 * Looks like Segmented, but every panel is in the page already and the choice needs no script: radio buttons, and `:has()` shows the panel.
 * A browser without `:has()` keeps the first one. Use Segmented where the choice changes anything else.
 */
export function SegmentedPanels({ label, name, options }: SegmentedPanelsProps) {
  return (
    <div className="panels">
      <fieldset className="switch">
        <legend className="said">{label}</legend>
        {options.map((option, index) => (
          <label key={option.value} data-field={option.field}>
            <input className="said" type="radio" name={name} value={option.value} defaultChecked={index === 0} />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>
      {options.map(option => <div key={option.value} className="panel">{option.panel}</div>)}
    </div>
  );
}
