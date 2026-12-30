import { type ComponentPropsWithRef, type ReactNode, useId } from "react";
import "./check.css";
import "./choice.css";

export type ChoiceProps = Omit<ComponentPropsWithRef<"input">, "type"> & { label: ReactNode; note?: ReactNode };

/** One of several. Put choices into a ChoiceGroup. */
export function Choice({ label, note, ...rest }: ChoiceProps) {
  return (
    <label className="check">
      <input {...rest} type="radio" />
      <span><span className="check-name">{label}</span>{note && <small>{note}</small>}</span>
    </label>
  );
}

export type ChoiceOption = { value: string; label: ReactNode; note?: ReactNode; disabled?: boolean };
export type ChoiceGroupProps = {
  legend: ReactNode;
  options: readonly ChoiceOption[];
  /** Name in a form. Without one the group makes its own, so that two groups never share a choice. */
  name?: string;
  /** null: nothing is chosen yet, and the caller holds the choice from the start. */
  value?: string | null;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
};

export function ChoiceGroup({ legend, options, name, value, defaultValue, onChange, disabled }: ChoiceGroupProps) {
  const own = useId();
  return (
    <fieldset className="choices" disabled={disabled}>
      <legend>{legend}</legend>
      {options.map(option => (
        <Choice
          key={option.value}
          name={name ?? own}
          value={option.value}
          label={option.label}
          note={option.note}
          disabled={option.disabled}
          checked={value === undefined ? undefined : option.value === value}
          defaultChecked={value === undefined && defaultValue !== undefined ? option.value === defaultValue : undefined}
          onChange={() => onChange?.(option.value)}
        />
      ))}
    </fieldset>
  );
}
