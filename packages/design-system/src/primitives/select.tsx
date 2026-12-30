import { type ComponentPropsWithRef, useId } from "react";
import { classNames } from "./class-names";
import { Icon } from "./icon";
import "./select.css";

export type SelectOption = { value: string; label: string };
export type SelectProps = Omit<ComponentPropsWithRef<"select">, "children" | "multiple" | "size"> & {
  label: string;
  options: readonly SelectOption[];
  /** Words of the first, empty choice. */
  any?: string;
};

export function Select({ label, options, any, className, id, ...rest }: SelectProps) {
  const own = useId();
  const field = id ?? own;
  return (
    <span className={classNames("select", className)}>
      <label htmlFor={field}>{label}</label>
      <span className="select-box">
        <select {...rest} id={field}>
          {any !== undefined && <option value="">{any}</option>}
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <Icon name="down" />
      </span>
    </span>
  );
}
