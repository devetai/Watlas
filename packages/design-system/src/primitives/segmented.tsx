import type { ReactNode } from "react";
import type { FieldId } from "./sign";
import "./segmented.css";

export type SegmentedProps<T extends string> = {
  /** Name of the group. */
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  /** The chosen part takes the color of this field: only where the choice is a field. */
  field?: FieldId;
};

/** Two to four views of the same content. Pressed buttons and not ARIA tabs, because no panel is exchanged. */
export function Segmented<T extends string>({ label, value, options, onChange, field }: SegmentedProps<T>) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form
    <div className="switch" role="group" aria-label={label} data-field={field}>
      {options.map(option => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
