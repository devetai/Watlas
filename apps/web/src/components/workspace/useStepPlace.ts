import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { stepBack } from "../../lib/step-back";

export const WORKSPACE = "#workflow-workspace";
type Place = { step: string | null; map: boolean };

const isMap = () => (history.state as { map?: unknown } | null)?.map === true;
const read = (known: (id: string) => boolean): Place => {
  const step = new URLSearchParams(location.search).get("step");
  return { step: step !== null && known(step) ? step : null, map: isMap() };
};
const write = (method: "pushState" | "replaceState", state: object, url: URL) => {
  // Browsers refuse many changes in a short time. The step is shown without its place in the history; only Back is then less exact.
  try {
    history[method](state, "", url);
  } catch { /* See above. */ }
};
const addressOf = (step: string | null) => {
  const url = new URL(location.href);
  if (step === null) url.searchParams.delete("step");
  else url.searchParams.set("step", step);
  return url;
};

/**
 * After a reload, or Back from another page: to where the reader was. While the page loads, the browser goes to the place of the fragment on
 * its own, also after this. So the place is held until the page is loaded, or until the reader moves.
 */
export function returnToPlace() {
  const top = (history.state as { top?: unknown } | null)?.top;
  if (typeof top !== "number") return;
  scrollTo(0, top);
  const held = new AbortController();
  const { signal } = held;
  addEventListener("scroll", () => {
    if (Math.abs(scrollY - top) > 1) scrollTo(0, top);
  }, { signal });
  for (const move of ["wheel", "touchstart", "pointerdown", "keydown", "popstate"]) addEventListener(move, () => held.abort(), { signal, passive: true });
  const loaded = () => setTimeout(() => held.abort(), 250);
  if (document.readyState === "complete") loaded();
  else addEventListener("load", loaded, { signal });
}

/**
 * Which step is on screen, when it is not the current one, and whether the map covers a small screen. A step that the reader picks is an entry
 * of the history with an address; the map is an entry without one. Work with the engine changes the present entry, so Back never touches it.
 * `onArrive` is called when the browser brought another step, or the workspace itself.
 */
export function useStepPlace(known: (id: string) => boolean, onArrive: () => void) {
  const [place, setPlace] = useState<Place>({ step: null, map: false });
  const now = useRef(place);
  const latest = useRef({ known, onArrive });
  latest.current = { known, onArrive };
  const show = useCallback((next: Place) => {
    now.current = next;
    setPlace(next);
  }, []);

  useLayoutEffect(() => {
    // Without the fragment the overview is shown: "Continue" there means the current step.
    if (location.hash !== WORKSPACE && new URLSearchParams(location.search).has("step")) write("replaceState", history.state ?? {}, addressOf(null));
    show(read(latest.current.known));
  }, [show]);
  useEffect(() => {
    const travel = () => {
      const before = now.current.step;
      const next = read(latest.current.known);
      show(next);
      if (next.step !== before) {
        latest.current.onArrive();
        return;
      }
      // Back that only closed the map or the search: the browser now gives the focus to the place of the fragment. The reader keeps it.
      const had = document.activeElement;
      requestAnimationFrame(() => {
        if (document.activeElement?.id === WORKSPACE.slice(1) && had instanceof HTMLElement && had.isConnected) had.focus({ preventScroll: true });
      });
    };
    const turn = ({ oldURL }: HashChangeEvent) => {
      const title = document.querySelector<HTMLElement>("#workflow-overview h1");
      if (title && location.hash !== WORKSPACE && oldURL.endsWith(WORKSPACE)) {
        // The pressed link is gone with its view.
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
      }
      if (location.hash === WORKSPACE) latest.current.onArrive();
      // A link led to the overview: "Continue" there means the current step, not the one that was read last.
      else if (history.state === null && new URLSearchParams(location.search).has("step")) {
        write("replaceState", {}, addressOf(null));
        show({ step: null, map: false });
      }
    };
    // The fragment decides which view is shown, so the skip link of the header must not change it here.
    const skip = (event: MouseEvent) => {
      if (location.hash !== WORKSPACE || !(event.target instanceof Element && event.target.closest('a[href="#main"]'))) return;
      event.preventDefault();
      latest.current.onArrive();
    };
    // The page is short until the script is ready, so the browser cannot bring back the place where the reader was. The entry keeps it.
    const rest = () => {
      if (location.hash === WORKSPACE) write("replaceState", { ...history.state, top: scrollY }, new URL(location.href));
    };
    addEventListener("scrollend", rest);
    addEventListener("popstate", travel);
    addEventListener("hashchange", turn);
    document.addEventListener("click", skip);
    return () => {
      removeEventListener("scrollend", rest);
      removeEventListener("popstate", travel);
      removeEventListener("hashchange", turn);
      document.removeEventListener("click", skip);
    };
  }, [show]);

  const open = useCallback((step: string | null, picked = false) => {
    const url = addressOf(step);
    // What is picked on the map takes the place of the map.
    if (url.href !== location.href || now.current.map) write(picked && !now.current.map ? "pushState" : "replaceState", {}, url);
    show({ step, map: false });
  }, [show]);
  const openMap = useCallback(() => {
    if (now.current.map) return;
    write("pushState", { map: true }, new URL(location.href));
    show({ ...now.current, map: true });
  }, [show]);
  const closeMap = useCallback(() => {
    if (!now.current.map) return;
    show({ ...now.current, map: false });
    if (isMap()) stepBack();
  }, [show]);
  return { ...place, open, openMap, closeMap };
}
