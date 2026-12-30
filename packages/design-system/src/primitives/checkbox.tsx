import type { ComponentPropsWithRef, ReactNode } from "react";
import "./check.css";

export type CheckboxProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
  label: ReactNode;
  /** Small words under the label, such as "required". */
  note?: ReactNode;
  /** The reader tried to go on without it. The note has to say so in words. */
  missing?: boolean;
};

/** One item of a list to check off. The whole row can be pressed. */
export function Checkbox({ label, note, missing, ...rest }: CheckboxProps) {
  return (
    <label className="check" data-missing={missing || undefined}>
      <input {...rest} type="checkbox" aria-invalid={missing || undefined} />
      <span><span className="check-name">{label}</span>{note && <small>{note}</small>}</span>
    </label>
  );
}
