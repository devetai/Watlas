import type { ReactNode } from "react";

export type VisuallyHiddenProps = { children: ReactNode };

/** Words for screen readers. The rule is `.said` of the foundations, because labels and live regions use it as well. */
export function VisuallyHidden({ children }: VisuallyHiddenProps) {
  return <span className="said">{children}</span>;
}
