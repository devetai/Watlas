import type { ComponentPropsWithRef } from "react";
import { classNames } from "./class-names";
import "./prose.css";

export type ProseProps = ComponentPropsWithRef<"div">;

/** Reading text: paragraphs, h2 to h4, lists, links, inline code, and Code and Callout between them. */
export function Prose({ className, ...rest }: ProseProps) {
  return <div {...rest} className={classNames("prose", className)} />;
}
