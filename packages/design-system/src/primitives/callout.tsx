import type { ReactNode } from "react";
import { Icon } from "./icon";
import "./callout.css";

/** tip: beside the work. warning: read before acting. expected: what the reader compares with. */
export type CalloutKind = "tip" | "warning" | "expected";
export type CalloutProps = { kind: CalloutKind; title: string; children: ReactNode };

/** Stands in Prose and takes its letters. */
export function Callout({ kind, title, children }: CalloutProps) {
  return (
    <div className="callout" role="note" data-kind={kind}>
      <p className="callout-title">
        {kind !== "expected" && <Icon name={kind} />}
        {title}
      </p>
      <div>{children}</div>
    </div>
  );
}
