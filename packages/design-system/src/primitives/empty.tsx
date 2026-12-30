import type { ReactNode } from "react";
import "./empty.css";

export type EmptyProps = {
  title: string;
  children?: ReactNode;
  /** One or two ways on. */
  actions?: ReactNode;
  /** Rank of the title; p where a heading above already says it. */
  level?: "h2" | "h3" | "p";
  /** Nothing else is on the page. */
  large?: boolean;
};

/** Nothing is here: one sentence and a way on. No picture. */
export function Empty({ title, children, actions, level: Title = "h3", large }: EmptyProps) {
  return (
    <div className="empty" data-large={large || undefined}>
      <Title className="empty-title">{title}</Title>
      {children && <p>{children}</p>}
      {actions && <div className="empty-actions">{actions}</div>}
    </div>
  );
}
