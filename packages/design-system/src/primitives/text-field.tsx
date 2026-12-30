import { type ComponentPropsWithRef, useId } from "react";
import { classNames } from "./class-names";
import { Icon } from "./icon";
import "./text-field.css";

export type TextFieldProps = ComponentPropsWithRef<"input"> & {
  label: string;
  hint?: string;
  /** Says what is wrong and what to do. It is read out with the field. */
  error?: string;
};

export function TextField({ label, hint, error, className, id, ...rest }: TextFieldProps) {
  const own = useId();
  const field = id ?? own;
  const help = hint || error ? `${field}-help` : undefined;
  return (
    <div className={classNames("field", className)}>
      <label htmlFor={field}>{label}</label>
      <input {...rest} id={field} aria-invalid={error ? true : undefined} aria-describedby={classNames(rest["aria-describedby"], help)} />
      {help && (
        <div id={help} className="field-help">
          {hint && <p>{hint}</p>}
          {error && <p className="field-error"><Icon name="warning" />{error}</p>}
        </div>
      )}
    </div>
  );
}
