import { type ComponentPropsWithRef, useId } from "react";
import { classNames } from "./class-names";
import { Icon } from "./icon";
import "./select.css";

export type SelectOption = { value: string; label: string; /** Choices with the same group stand under its name. */ group?: string };
export type SelectProps = Omit<ComponentPropsWithRef<"select">, "children" | "multiple" | "size"> & {
  label: string;
  /** Only where the choices themselves say what they are for. */
  hideLabel?: boolean;
  options: readonly SelectOption[];
  /** Words of the first, empty choice. */
  any?: string;
};

const choices = (options: readonly SelectOption[]) => options.map(option => <option key={option.value} value={option.value}>{option.label}</option>);

export function Select({ label, hideLabel, options, any, className, id, ...rest }: SelectProps) {
  const own = useId();
  const field = id ?? own;
  const groups = [...new Set(options.map(option => option.group))];
  return (
    <span className={classNames("select", className)}>
      <label htmlFor={field} className={hideLabel ? "said" : undefined}>{label}</label>
      <span className="select-box">
        <select {...rest} id={field}>
          {any !== undefined && <option value="">{any}</option>}
          {groups.map(group => {
            const inside = choices(options.filter(option => option.group === group));
            return group ? <optgroup key={group} label={group}>{inside}</optgroup> : inside;
          })}
        </select>
        <Icon name="down" />
      </span>
    </span>
  );
}
