import type { ReactNode } from "react";
import { Button } from "../primitives/button";
import { Notice } from "../primitives/notice";

export type ErrorStateProps = {
  title?: string;
  /** What did not work, and that nothing is lost. */
  children: ReactNode;
  retry: { label: string; onPress: () => void; busy?: boolean };
  /** Further ways on: text buttons. */
  others?: ReactNode;
};

/** A part of the page could not load. Always with a way to try again. */
export function ErrorState({ title, children, retry, others }: ErrorStateProps) {
  return (
    <Notice
      kind="error"
      title={title}
      actions={<><Button look="text" icon="reset" busy={retry.busy} onClick={retry.onPress}>{retry.label}</Button>{others}</>}
    >
      {children}
    </Notice>
  );
}
