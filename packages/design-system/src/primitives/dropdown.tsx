import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import type { IconName } from "./icon";
import { IconButton } from "./icon-button";
import "./dropdown.css";

export type DropdownProps = {
  label: string;
  icon?: IconName;
  /** Shows the icon alone; the label becomes its name and tooltip. */
  iconOnly?: boolean;
  /** The panel ends where the button ends: for a button at the right edge. */
  end?: boolean;
  children: ReactNode;
};

/** A small panel under a button. It closes with Escape, with a press outside, and when the focus leaves. */
export function Dropdown({ label, icon, iconOnly, end, children }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useId();

  useEffect(() => {
    if (!open) return;
    const leave = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    addEventListener("pointerdown", leave);
    addEventListener("focusin", leave);
    return () => {
      removeEventListener("pointerdown", leave);
      removeEventListener("focusin", leave);
    };
  }, [open]);

  const close = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    setOpen(false);
    button.current?.focus();
  };
  const shared = { ref: button, "aria-expanded": open, "aria-controls": open ? panel : undefined, onClick: () => setOpen(!open) };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: listens for Escape of the controls inside
    <div className="dropdown" ref={box} onKeyDown={close}>
      {iconOnly && icon
        ? <IconButton icon={icon} label={label} {...shared} />
        : <Button look="plain" icon={icon} iconEnd="down" {...shared}>{label}</Button>}
      {open && <div id={panel} className="dropdown-panel" data-end={end || undefined}>{children}</div>}
    </div>
  );
}
