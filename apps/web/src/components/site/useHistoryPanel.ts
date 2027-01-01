import { useCallback, useEffect, useState } from "react";
import { afterStepBack, stepBack } from "../../lib/step-back";

const wordsIn = (state: unknown) => {
  const words = (state as { search?: unknown } | null)?.search;
  return typeof words === "string" ? words : null;
};
const write = (state: object) => {
  // Browsers refuse many changes in a short time. The panel works without its place in the history; only Back is then less exact.
  try {
    history.replaceState(state, "");
  } catch { /* See above. */ }
};

/**
 * The search panel has an entry in the history, but no address of its own: Back closes it, and Back from a result shows the same list
 * again. A page keeps its address, its filters and its canonical link.
 */
export function useHistoryPanel() {
  const [open, setOpen] = useState(false);
  const [words, setWords] = useState("");

  useEffect(() => {
    const follow = () => {
      const known = wordsIn(history.state);
      setOpen(known !== null);
      if (known !== null) setWords(known);
    };
    // A page that was loaded again, for example by Back from a result.
    follow();
    addEventListener("popstate", follow);
    return () => removeEventListener("popstate", follow);
  }, []);

  const show = useCallback(() => {
    // A second press while the panel is on its way keeps what is typed.
    if (open) return;
    afterStepBack(() => {
      if (wordsIn(history.state) === null) {
        try {
          history.pushState({ ...history.state, search: "" }, "");
        } catch { /* As in write. */ }
      }
      setWords("");
      setOpen(true);
    });
  }, [open]);
  /** Says whether it goes back in the history: the browser then moves the page to its old place, a moment later. */
  const close = useCallback(() => {
    setOpen(false);
    const back = wordsIn(history.state) !== null;
    if (back) stepBack();
    return back;
  }, []);
  const type = useCallback((next: string) => {
    setWords(next);
    if (wordsIn(history.state) !== null) write({ ...history.state, search: next });
  }, []);
  const follow = useCallback((href: string) => {
    const target = new URL(href, location.href);
    // A place in this page: the panel would cover it.
    if (target.pathname === location.pathname && target.search === location.search) {
      write({ ...history.state, search: undefined });
      setOpen(false);
    }
    location.assign(target);
  }, []);
  return { open, words, show, close, type, follow };
}
