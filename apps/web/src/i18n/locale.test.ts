import { expect, it } from "vitest";
import { exploreDestination, explorePagePath, explorePaths } from "../lib/explore";
import { bookmarksKey, readBookmarks, setBookmark } from "../lib/bookmarks";
import { progressKey } from "../lib/progress";
import { counted, formatMinutes, formatNumber, homePath, localePath, LOCALES, parsePath, translatedPath } from "./locale";

it("finds the language of an address and the same page in another language", () => {
  expect(parsePath("/")).toEqual({ locale: "vi", rest: "" });
  expect(parsePath("/en/")).toEqual({ locale: "en", rest: "" });
  expect(parsePath("/en/explore/ai/")).toEqual({ locale: "en", rest: "explore/ai/" });
  // Outside a language folder the site speaks its source language.
  expect(parsePath("/404/").locale).toBe("vi");
  expect(parsePath("/english/").locale).toBe("vi");
  expect(translatedPath("/", "en")).toBe("/en/");
  expect(translatedPath("/en/", "vi")).toBe("/");
  expect(translatedPath("/vi/workflows/rag-design/", "en")).toBe("/en/workflows/rag-design/");
  for (const path of ["/vi/explore/page/2/", "/vi/explore/ai/page/3/"]) expect(translatedPath(path, "en"), path).toBeNull();
  for (const locale of LOCALES) expect(translatedPath(homePath(locale), locale)).toBe(homePath(locale));
});

it("writes numbers and counts the way each language does", () => {
  expect([formatNumber("vi", 1234), formatNumber("en", 1234)]).toEqual(["1.234", "1,234"]);
  expect([counted(0, "step"), counted(1, "step"), counted(2, "step"), counted(2, "entry", "entries")]).toEqual(["0 steps", "1 step", "2 steps", "2 entries"]);
  expect([formatMinutes("vi", 45), formatMinutes("en", 45)]).toEqual(["45 phút", "45 min"]);
});

it("keeps a filtered Explore address inside its language", () => {
  expect(localePath("en", "explore/")).toBe("/en/explore/");
  expect(explorePagePath("ai", 2, "en")).toBe(explorePagePath("ai", 2).replace("/vi/", "/en/"));
  expect(explorePaths([{ domain: "ai" }], [{ id: "ai" }, { id: "development" }], "en").every(path => path.startsWith("/en/"))).toBe(true);
  expect(exploreDestination({ q: "rag" } as Parameters<typeof exploreDestination>[0], 1, false, "en")).toMatch(/^\/en\/explore\/\?q=rag$/);
});

it("stores one record per workflow, whatever language the page has", () => {
  const data = new Map<string, string>();
  const store = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } };
  setBookmark(store, "rag-design", true, "en");
  setBookmark(store, "rag-design", true, "vi");
  expect([...data.keys()]).toEqual([bookmarksKey]);
  expect(readBookmarks(store, "vi")).toEqual(readBookmarks(store, "en"));
  expect(progressKey("rag-design")).toBe("watlas:session:v1:rag-design");
  // Only the message about damaged data depends on the language.
  data.set(bookmarksKey, "{bad");
  const messages = LOCALES.map(locale => JSON.stringify(readBookmarks(store, locale)));
  expect(messages[0]).not.toBe(messages[1]);
});
