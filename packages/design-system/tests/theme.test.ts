import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThemeStore, parseTheme, themeScript } from "../src/theme/theme";

const key = "watlas:theme";

/** As much of a page as the theme touches. */
function page(stored: Record<string, string> = {}, blocked = false) {
  const data = new Map(Object.entries(stored));
  const heard = new Set<(event: object) => void>();
  const refuse = () => { throw new Error("SecurityError"); };
  return {
    data,
    heard,
    dataset: {} as Record<string, string>,
    get globals() {
      return {
        document: { documentElement: { dataset: this.dataset } },
        localStorage: blocked
          ? { getItem: refuse, setItem: refuse }
          : { getItem: (name: string) => data.get(name) ?? null, setItem: (name: string, value: string) => void data.set(name, value) },
        addEventListener: (_: string, listener: (event: object) => void) => void heard.add(listener),
        removeEventListener: (_: string, listener: (event: object) => void) => void heard.delete(listener)
      };
    }
  };
}
let now: ReturnType<typeof page>;
const open = (...args: Parameters<typeof page>) => {
  now = page(...args);
  for (const [name, value] of Object.entries(now.globals)) vi.stubGlobal(name, value);
};
const otherTab = (name: string | null, newValue: string | null) => {
  for (const listener of now.heard) listener({ key: name, newValue });
};
beforeEach(() => open());
afterEach(() => vi.unstubAllGlobals());

it("reads the words of version 1 and nothing else", () => {
  expect(["light", "dark", "system", "Dark", "", null, undefined].map(parseTheme)).toEqual(["light", "dark", "system", "system", "system", "system", "system"]);
});

describe("script in the head", () => {
  const run = (...args: Parameters<typeof page>) => {
    const opened = page(...args);
    runInNewContext(themeScript(key), opened.globals);
    return opened.dataset;
  };

  it("sets light and dark before the first paint", () => {
    expect(run({ [key]: "dark" })).toEqual({ theme: "dark" });
    expect(run({ [key]: "light" })).toEqual({ theme: "light" });
  });

  it("leaves the attribute out for system, for nothing and for damaged data", () => {
    expect([run({ [key]: "system" }), run(), run({ [key]: "{}" })]).toEqual([{}, {}, {}]);
  });

  it("survives blocked storage", () => {
    expect(run({}, true)).toEqual({});
  });

  it("cannot be closed by the key", () => {
    expect(themeScript("</script>")).not.toContain("<");
  });
});

describe("store", () => {
  it("starts with what static HTML shows, then with what the script has set", () => {
    const store = createThemeStore(key);
    expect(store.getServer()).toBe("system");
    expect(store.get()).toBe("system");
    now.dataset.theme = "dark";
    expect(store.get()).toBe("dark");
  });

  it("writes the same word and the same attribute as version 1, also for system", () => {
    const store = createThemeStore(key);
    for (const choice of ["dark", "light", "system"] as const) {
      expect(store.set(choice)).toBe(true);
      expect([now.data.get(key), now.dataset.theme, store.get()]).toEqual([choice, choice, choice]);
    }
  });

  it("tells every control of the page", () => {
    const store = createThemeStore(key);
    const [one, two] = [vi.fn(), vi.fn()];
    store.subscribe(one);
    const stop = store.subscribe(two);
    store.set("dark");
    stop();
    store.set("light");
    expect([one.mock.calls.length, two.mock.calls.length]).toEqual([2, 1]);
  });

  it("follows another tab, only for its key, and stops when nobody listens", () => {
    const store = createThemeStore(key);
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    otherTab("watlas:bookmarks:v1", "dark");
    expect(store.get()).toBe("system");
    otherTab(key, "dark");
    expect(store.get()).toBe("dark");
    otherTab(key, null);
    expect(store.get()).toBe("system");
    otherTab(key, "dark");
    // Another tab has cleared everything.
    otherTab(null, null);
    expect(store.get()).toBe("system");
    expect(listener).toHaveBeenCalledTimes(4);
    expect(now.data.size).toBe(0);
    stop();
    expect(now.heard.size).toBe(0);
  });

  it("changes the page when storage is blocked, and says that nothing is kept", () => {
    open({}, true);
    const store = createThemeStore(key);
    expect(store.set("dark")).toBe(false);
    expect(store.get()).toBe("dark");
  });
});
