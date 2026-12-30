import type { ComponentPropsWithRef } from "react";
import { classNames } from "../primitives/class-names";
import "./drawing.css";

export type DrawingProps = ComponentPropsWithRef<"svg"> & {
  /** Only for a drawing that says something no words beside it say. Without a name it is hidden from assistive technology. */
  label?: string;
};

/** Frame of a flat drawing: line style, and whether it is spoken. */
export function Drawing({ label, className, children, ...rest }: DrawingProps) {
  return (
    <svg className={classNames("route-art", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...rest}>
      {children}
    </svg>
  );
}
