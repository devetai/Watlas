import { Icon, type IconName } from "./icon";
import "./option-list.css";

export type OptionListProps<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string; icon?: IconName }[];
  onChange: (value: T) => void;
};

/** The choice of Segmented as a list with a tick, for a Dropdown. */
export function OptionList<T extends string>({ label, value, options, onChange }: OptionListProps<T>) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form
    <div className="options" role="group" aria-label={label}>
      {options.map(option => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.icon && <Icon name={option.icon} />}
          <span>{option.label}</span>
          {option.value === value && <Icon name="check" />}
        </button>
      ))}
    </div>
  );
}
