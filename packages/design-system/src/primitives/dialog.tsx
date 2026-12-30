import { type ComponentPropsWithoutRef, type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { classNames } from "./class-names";
import { IconButton } from "./icon-button";
import "./dialog.css";

export type DialogProps = Omit<ComponentPropsWithoutRef<"dialog">, "open" | "onClose" | "onCancel" | "onClick" | "onPointerDownCapture" | "children"> & {
  open: boolean;
  /** Escape, a press beside the dialog, or its close button. The dialog stays when the caller keeps `open`. */
  onClose: () => void;
  /** Name of the dialog. */
  label: string;
  /** Shows the name as a title with a close button. The value is the name of that button. */
  closeLabel?: string;
  /** Fills the screen of a phone. */
  screen?: boolean;
  children: ReactNode;
};

/** The backdrop belongs to the dialog element, and so does its padding: only the place tells them apart. */
const isBeside = (event: MouseEvent<HTMLDialogElement>) => {
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  return event.target === event.currentTarget && (x < left || x > right || y < top || y > bottom);
};

/**
 * The native modal dialog: the browser holds the focus inside, closes with Escape and gives the focus back.
 * The focus starts on the first control, or on the element with `data-first`.
 */
export function Dialog({ open, onClose, label, closeLabel, screen, className, children, ...rest }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const beganBeside = useRef(false);
  const [closes, setCloses] = useState(0);
  // It runs again after a close by the browser. If the caller has kept `open`, the dialog comes back.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the browser changes the element without React
  useEffect(() => {
    const element = dialog.current;
    if (!element || open === element.open) return;
    if (open) {
      element.showModal();
      element.querySelector<HTMLElement>("[data-first]")?.focus();
    } else element.close();
  }, [open, closes]);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape does the same as a press on the backdrop
    <dialog
      {...rest}
      ref={dialog}
      className={classNames("dialog", className)}
      aria-label={label}
      data-screen={screen || undefined}
      // Escape asks the caller, who may keep the dialog. A file field inside sends an event with this name too.
      onCancel={event => {
        // Chrome lets nobody stop a second Escape in a row: it closes, and onClose below hears of it.
        if (event.target !== event.currentTarget || !event.cancelable) return;
        event.preventDefault();
        onClose();
      }}
      // The caller's own close arrives here as well. Any other one is the browser's.
      onClose={() => {
        if (!open) return;
        onClose();
        setCloses(times => times + 1);
      }}
      // A drag that begins or ends inside is no press beside the dialog: it selects words or moves a map.
      onPointerDownCapture={event => {
        beganBeside.current = isBeside(event);
      }}
      onClick={event => {
        if (beganBeside.current && isBeside(event)) onClose();
      }}
    >
      {open && closeLabel && (
        <header className="dialog-head">
          <h2>{label}</h2>
          <IconButton icon="close" label={closeLabel} onClick={onClose} />
        </header>
      )}
      {open && children}
    </dialog>
  );
}
