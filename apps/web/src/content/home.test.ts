import { expect, it } from "vitest";
import { isLearningPath, readDiscovery } from "../catalog-discovery";
import { LOCALES } from "../i18n/locale";
import { curated, readHome } from "./home";
import home from "./home.json";

const library = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

it.each(LOCALES)("fills every place of the home page in %s", locale => {
  const { featured, collections, samples } = readHome(locale);
  const own = readDiscovery(locale);
  expect(featured).toHaveLength(Math.min(home.featured.length, own.workflows.length));
  expect(collections).toHaveLength(Math.min(home.collections.length, own.collections.filter(entry => !isLearningPath(entry)).length));
  expect(samples.map(({ domain }) => domain)).toEqual(["ai", "development", "content-creation"]);
  expect(collections.some(isLearningPath)).toBe(false);
});

it("keeps the chosen order in the source language", () => {
  expect(readHome("vi").featured.map(({ id }) => id)).toEqual(home.featured);
  expect(readHome("vi").collections.map(({ id }) => id)).toEqual(home.collections);
});

it("gives the place of a missing translation to the next entry", () => {
  expect(curated(["c", "a"], [{ id: "a" }, { id: "b" }], library).map(({ id }) => id)).toEqual(["a", "b"]);
});

it("stops at an unknown ID and at a sample of another field", () => {
  expect(() => curated(["gone"], library, library)).toThrow("gone");
  expect(() => readHome("vi", { ...home, featured: ["gone"] })).toThrow("gone");
  expect(() => readHome("vi", { ...home, collections: ["gone"] })).toThrow("gone");
  expect(() => readHome("vi", { ...home, samples: { ai: ["gone"] } })).toThrow("gone");
  expect(() => readHome("vi", { ...home, samples: { ai: ["debug-reproduction"] } })).toThrow("debug-reproduction");
});

it("holds IDs only, no words", () => {
  const { featured, collections, samples } = home;
  expect([...featured, ...collections, ...Object.values(samples).flat()].filter(id => !/^[a-z][a-z0-9-]*$/.test(id))).toEqual([]);
});
