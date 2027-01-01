/**
 * Back in the history, for a dialog that had an entry there. The dialog gives the focus back, but when the address has a fragment Firefox takes
 * it away again a moment later. The reader keeps it.
 */
export function stepBack() {
  let had: EventTarget | null = null;
  const note = ({ target }: FocusEvent) => { had = target; };
  addEventListener("focusin", note);
  addEventListener("popstate", () => requestAnimationFrame(() => {
    removeEventListener("focusin", note);
    if (document.activeElement === document.body && had instanceof HTMLElement) had.focus({ preventScroll: true });
  }), { once: true });
  history.back();
}
