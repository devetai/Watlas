let onTheWay = false;

/**
 * Back in the history, for a dialog that had an entry there. The dialog gives the focus back, but when the address has a fragment Firefox takes
 * it away again a moment later. The reader keeps it. A second call before the first has arrived would leave the page.
 */
export function stepBack() {
  if (onTheWay) return;
  onTheWay = true;
  let had: EventTarget | null = null;
  const listening = new AbortController();
  const { signal } = listening;
  const end = () => {
    onTheWay = false;
    listening.abort();
  };
  addEventListener("focusin", ({ target }) => { had = target; }, { signal });
  addEventListener("popstate", () => requestAnimationFrame(() => {
    if (!signal.aborted && document.activeElement === document.body && had instanceof HTMLElement) had.focus({ preventScroll: true });
    end();
  }), { signal });
  // Another way may have been taken meanwhile. This page can come back later and must not remember it.
  setTimeout(end, 1000);
  history.back();
}
