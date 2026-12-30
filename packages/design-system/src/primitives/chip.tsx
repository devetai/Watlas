import type { ComponentPropsWithRef } from "react";
import { classNames } from "./class-names";
import { Icon } from "./icon";
import "./chip.css";

export type ChipProps = Omit<ComponentPropsWithRef<"button">, "aria-label" | "type"> & {
  /** Says what a press does, such as "Remove filter: AI". It has to contain the words shown. */
  removeLabel: string;
};

/** A filter that is on. A press takes it away. */
export function Chip({ removeLabel, className, children, ...rest }: ChipProps) {
  return (
    <button {...rest} type="button" className={classNames("chip", className)} aria-label={removeLabel}>
      <span>{children}</span>
      <Icon name="close" />
    </button>
  );
}
