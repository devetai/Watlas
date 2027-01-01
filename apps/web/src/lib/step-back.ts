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
  addEventListener("popstate", () => {
    end();
    requestAnimationFrame(() => {
      if (document.activeElement === document.body && had instanceof HTMLElement) had.focus({ preventScroll: true });
    });
  }, { signal });
  // Another way may have been taken meanwhile. This page can come back later and must not remember it.
  setTimeout(() => { if (!signal.aborted) end(); }, 1000);
  history.back();
}

/** At once, or when the step back has arrived: it would take away what is opened before. */
export function afterStepBack(act: () => void) {
  if (onTheWay) addEventListener("popstate", () => setTimeout(act), { once: true });
  else act();
}
