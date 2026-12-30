import type { ComponentPropsWithRef } from "react";
import { classNames } from "./class-names";
import "./link.css";

export type LinkProps = ComponentPropsWithRef<"a"> & {
  href: string;
  /** For titles and lists, where every item is a link: the underline appears on hover. Never inside running text. */
  quiet?: boolean;
  /** Stands alone in a line: gets the smallest height of a target. */
  alone?: boolean;
};

export function Link({ quiet, alone, className, ...rest }: LinkProps) {
  return <a {...rest} className={classNames("link", className)} data-quiet={quiet || undefined} data-alone={alone || undefined} />;
}
