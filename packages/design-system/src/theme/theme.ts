/**
 * Light, dark or the choice of the system. The app owns the storage key and passes it in; Watlas uses "watlas:theme". Stored are the
 * three words of ThemeChoice, as version 1 stores them, so a reader keeps the choice whichever version a page has.
 */
export type ThemeChoice = "system" | "light" | "dark";
export const themeChoices: readonly ThemeChoice[] = ["system", "light", "dark"];

/** Anything unknown, also nothing, means: follow the system. */
export function parseTheme(value: unknown): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system";
}

/**
 * JavaScript for an inline script in the head, before the first style. It sets `data-theme` before the first paint. With "system" and
 * with blocked storage it leaves the attribute out: the CSS then follows the system.
 */
export function themeScript(key: string): string {
  // "<" could close the script element.
  const name = JSON.stringify(key).replaceAll("<", "\\u003c");
  return `try{const t=localStorage.getItem(${name});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;
}

export type ThemeStore = {
  /** For `useSyncExternalStore`. Hears choices of this page and of other tabs; returns the way to stop. */
  subscribe: (listener: () => void) => () => void;
  /** What the page shows now. */
  get: () => ThemeChoice;
  /** What static HTML contains. React shows it first and corrects it after hydration, so the two never differ. */
  getServer: () => ThemeChoice;
  /** Shows the choice and keeps it. False: this page changes, but the browser stores nothing. */
  set: (choice: ThemeChoice) => boolean;
};

/** One store for a page, however many controls it has: they all show the same choice. Touches no browser object until it is used. */
export function createThemeStore(key: string): ThemeStore {
  const listeners = new Set<() => void>();
  const show = (choice: ThemeChoice) => {
    document.documentElement.dataset.theme = choice;
    for (const listener of listeners) listener();
  };
  const follow = (event: StorageEvent) => {
    // No key: another tab has cleared everything.
    if (event.key === key || event.key === null) show(parseTheme(event.newValue));
  };
  return {
    subscribe(listener) {
      if (listeners.size === 0) addEventListener("storage", follow);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) removeEventListener("storage", follow);
      };
    },
    get: () => parseTheme(document.documentElement.dataset.theme),
    getServer: () => "system",
    set(choice) {
      show(choice);
      try {
        localStorage.setItem(key, choice);
        return true;
      } catch {
        return false;
      }
    }
  };
}
