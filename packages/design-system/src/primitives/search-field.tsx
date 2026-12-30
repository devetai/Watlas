import { type ComponentPropsWithRef, type ReactNode, useId } from "react";
import { classNames } from "./class-names";
import { Icon } from "./icon";
import "./search-field.css";

export type SearchFieldProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
  label: string;
  /** Only where a heading beside the field already says what it is for. */
  hideLabel?: boolean;
  /** Button at the end, inside the line. */
  action?: ReactNode;
  /** Taller, for the search of Home. */
  large?: boolean;
};

export function SearchField({ label, hideLabel, action, large, className, id, ...rest }: SearchFieldProps) {
  const own = useId();
  const field = id ?? own;
  return (
    <div className={classNames("search-field", className)} data-large={large || undefined}>
      <label htmlFor={field} className={hideLabel ? "said" : undefined}>{label}</label>
      <div className="search-box">
        <Icon name="search" />
        <input autoComplete="off" {...rest} id={field} type="search" />
        {action}
      </div>
    </div>
  );
}
