import type { ReactNode } from "react";
import { Checkbox } from "../primitives/checkbox";

export type ChecklistItem = {
  id: string;
  label: string;
  /** "Required". With `missing` it says so: "Required, missing". */
  note?: string;
  checked: boolean;
  missing?: boolean;
};
export type ChecklistProps = {
  legend: string;
  items: readonly ChecklistItem[];
  onToggle: (id: string, checked: boolean) => void;
  /** Only for reading: the step is not the current one. */
  disabled?: boolean;
  lang?: string;
  children?: ReactNode;
};

export function Checklist({ legend, items, onToggle, disabled, lang, children }: ChecklistProps) {
  return (
    <fieldset className="checklist" disabled={disabled}>
      <legend>{legend}</legend>
      {items.map(item => (
        <Checkbox
          key={item.id}
          label={lang ? <span lang={lang}>{item.label}</span> : item.label}
          note={item.note}
          checked={item.checked}
          missing={item.missing}
          onChange={event => onToggle(item.id, event.target.checked)}
        />
      ))}
      {children}
    </fieldset>
  );
}
