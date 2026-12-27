import { expect, it } from "vitest";
import { readRecent, recentKey, sortByRecent, touchRecent } from "./recent";

const memory = (raw?: string) => {
  const data = new Map(raw === undefined ? [] : [[recentKey, raw]]);
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
};

it("keeps the newest first without duplicates", () => {
  const store = memory();
  for (const id of ["a", "b", "a", "c"]) touchRecent(id, store);
  expect(readRecent(store)).toEqual(["c", "a", "b"]);
  expect(sortByRecent(["x", "b", "y", "c"], id => id, readRecent(store))).toEqual(["c", "b", "x", "y"]);
});

it.each(["", "{", "null", "[]", '{"storageVersion":2,"workflowIds":["a"]}', '{"storageVersion":1,"workflowIds":"a"}'])("treats %j as no known order", raw => {
  expect(readRecent(memory(raw))).toEqual([]);
});

it("drops values that are not workflow IDs and survives blocked storage", () => {
  expect(readRecent(memory('{"storageVersion":1,"workflowIds":["a","../x",3,"a"]}'))).toEqual(["a"]);
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  expect(readRecent(blocked)).toEqual([]);
  expect(() => touchRecent("a", blocked)).not.toThrow();
});
