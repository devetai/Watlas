import type { ReactNode } from "react";
import { Icon } from "./icon";
import "./notice.css";

export type NoticeKind = "info" | "success" | "warning" | "error";
export type NoticeProps = {
  kind?: NoticeKind;
  title?: string;
  children?: ReactNode;
  /** Text buttons. */
  actions?: ReactNode;
  /** Stands on the ground of the page and not on a sheet. */
  onGround?: boolean;
  compact?: boolean;
};

/**
 * A message beside the work it is about. An error speaks at once. The others are read out only inside a role="status"
 * region that is already mounted, because a region that arrives together with its text is often not heard.
 */
export function Notice({ kind = "info", title, children, actions, onGround, compact }: NoticeProps) {
  return (
    <div
      className="notice"
      role={kind === "error" ? "alert" : undefined}
      data-kind={kind}
      data-ground={onGround || undefined}
      data-compact={compact || undefined}
    >
      {kind !== "info" && <Icon name={kind === "success" ? "check" : "warning"} />}
      <div>
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
        {actions && <div className="actions">{actions}</div>}
      </div>
    </div>
  );
}
