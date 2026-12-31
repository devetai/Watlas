import { type FocusEvent, type ReactNode, useEffect, useRef, useSyncExternalStore } from "react";
import { Icon } from "./icon";
import { IconButton } from "./icon-button";
import "./toast.css";

export type ToastAction = { label: string; onAct: () => void };
export type ToastProps = {
  /** A sentence. It can mark a name in another language. */
  text: ReactNode;
  kind?: "success" | "error";
  /** Takes back what the message tells. */
  undo?: ToastAction;
  closeLabel: string;
  onClose: () => void;
};

export function Toast({ text, kind = "success", undo, closeLabel, onClose }: ToastProps) {
  const act = () => {
    // The act may show a message of its own, so this one leaves first.
    onClose();
    undo?.onAct();
  };
  return (
    <div className="toast">
      <Icon name={kind === "error" ? "warning" : "check"} />
      <span>{text}</span>
      {undo && <button type="button" className="toast-undo" onClick={act}>{undo.label}</button>}
      <IconButton icon="close" label={closeLabel} onClick={onClose} />
    </div>
  );
}

type Message = Pick<ToastProps, "text" | "kind" | "undo"> & { id: number };
let shown: Message | null = null;
let count = 0;
const watchers = new Set<() => void>();
const set = (message: Message | null) => {
  shown = message;
  for (const watcher of watchers) watcher();
};
const subscribe = (watcher: () => void) => {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
};

/** Says what has just happened, one message at a time, from any part of the page. Call it in the browser only. */
export const toast = (text: ReactNode, more: Pick<ToastProps, "kind" | "undo"> = {}) => set({ id: ++count, text, ...more });
export const dismissToast = () => set(null);

export type ToastsProps = { closeLabel: string };

/**
 * The place of the messages, once in a page. The status region is always there; only its content changes.
 * A message leaves after 6 seconds. With a way back, or while the focus is in it, it stays until it is used, closed or replaced.
 * When it leaves with the focus in it, the focus returns to the control it came from, or else to `<main tabindex="-1">`.
 */
export function Toasts({ closeLabel }: ToastsProps) {
  const now = useSyncExternalStore(subscribe, () => shown, () => null);
  const region = useRef<HTMLDivElement>(null);
  const cameFrom = useRef<Element>(null);
  const inside = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: looks after the focus each time the message changes
  useEffect(() => {
    if (!inside.current || region.current?.contains(document.activeElement)) return;
    inside.current = false;
    const from = cameFrom.current;
    if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true });
    if (document.activeElement === document.body) document.querySelector("main")?.focus({ preventScroll: true });
  }, [now]);
  useEffect(() => {
    if (!now || now.undo) return;
    const leave = () => {
      if (region.current?.contains(document.activeElement)) timer = setTimeout(leave, 2000);
      else dismissToast();
    };
    let timer = setTimeout(leave, 6000);
    return () => clearTimeout(timer);
  }, [now]);
  const enter = (event: FocusEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget)) cameFrom.current = event.relatedTarget;
    inside.current = true;
  };
  const exit = (event: FocusEvent) => {
    // Without a next element the window has lost the focus, or the message has gone.
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) inside.current = false;
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: an output element holds only running text
    <div ref={region} className="toasts" role="status" onFocus={enter} onBlur={exit}>
      {now && <Toast key={now.id} text={now.text} kind={now.kind} undo={now.undo} closeLabel={closeLabel} onClose={dismissToast} />}
    </div>
  );
}
