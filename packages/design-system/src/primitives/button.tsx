import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";
import { classNames } from "./class-names";
import { Icon, type IconName } from "./icon";
import "./button.css";

/** main: one in a view. plain: beside it. text: everything else. */
export type ButtonLook = "main" | "plain" | "text";
type Content = { look?: ButtonLook; icon?: IconName; iconEnd?: IconName; /** The one action that a page is about. */ size?: "large" | undefined; children?: ReactNode };

export type ButtonProps = Omit<ComponentPropsWithRef<"button">, "disabled" | "aria-disabled" | "aria-busy"> & Content & {
  /**
   * Locks the button. The value is the id of the element that says why, so a lock without a reason cannot be written.
   * The button stays in the tab order and still calls onClick: the caller can then show what is missing.
   */
  lockedBy?: string;
  /** The act is running: further presses do nothing. */
  busy?: boolean;
};
export type ButtonLinkProps = ComponentPropsWithRef<"a"> & Content & { href: string };

const content = ({ icon, iconEnd, children }: Content) => (
  <>
    {icon && <Icon name={icon} />}
    {children && <span>{children}</span>}
    {iconEnd && <Icon name={iconEnd} />}
  </>
);

/** Without words it needs an aria-label. */
export function Button({ look = "main", size, icon, iconEnd, children, className, lockedBy, busy, onClick, type = "button", ...rest }: ButtonProps) {
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    // Neither state may send a form.
    if (busy || lockedBy) event.preventDefault();
    if (!busy) onClick?.(event);
  };
  return (
    <button
      {...rest}
      type={type}
      data-size={size}
      className={classNames("button", look, className)}
      aria-disabled={lockedBy ? true : undefined}
      aria-describedby={classNames(rest["aria-describedby"], lockedBy)}
      aria-busy={busy || undefined}
      onClick={press}
    >
      {content({ icon, iconEnd, children })}
    </button>
  );
}

/** Looks like a button and leads to a page. */
export function ButtonLink({ look = "main", size, icon, iconEnd, children, className, ...rest }: ButtonLinkProps) {
  return <a {...rest} data-size={size} className={classNames("button", look, className)}>{content({ icon, iconEnd, children })}</a>;
}
