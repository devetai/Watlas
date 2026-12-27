import { readFileSync } from "node:fs";
import { start, type Workflow } from "@watlas/workflow-core";
import { expect, it, vi } from "vitest";
import { claimedStatus, readProgress, saveProgress, storedProgressIds, unfinishedIds } from "./progress";

const w: Workflow = JSON.parse(readFileSync(new URL(
  "../../../../experiments/phase-0/fixtures/technical-blog/workflow.json", import.meta.url), "utf8"));
const s = start(w);

it("round trips v1 under the workflow namespace", () => {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
  expect(readProgress(w, store)).toEqual({ session: null, warning: null, requiresReset: false });
  expect(saveProgress(w, s, store)).toBeNull();
  expect([...data.keys()]).toEqual(["watlas:session:v1:technical-blog"]);
  expect(readProgress(w, store)).toEqual({ session: s, warning: null, requiresReset: false });
});

it.each(["", "broken", "null", JSON.stringify({ ...s, storageVersion: 2 }), JSON.stringify({ ...s, progressVersion: 2 })])(
  "protects existing saved bytes %#", raw => {
    const store = { getItem: () => raw, setItem: vi.fn() };
    expect(readProgress(w, store)).toMatchObject({ session: null, requiresReset: true, warning: expect.any(String) });
    expect(store.setItem).not.toHaveBeenCalled();
  },
);
it("tells an updated workflow from damaged data, and keeps both", () => {
  const read = (value: object) => readProgress(w, { getItem: () => JSON.stringify(value) });
  expect(read({ ...s, graphSignature: "earlier" })).toMatchObject({ requiresReset: true, warning: expect.stringContaining("đã được cập nhật") });
  // After a rollback the page is behind the progress, not the other way round.
  expect(read({ ...s, progressVersion: s.progressVersion + 1 })).toMatchObject({ requiresReset: true, warning: expect.stringContaining("bản workflow mới hơn") });
  expect(read({ ...s, completedNodeIds: ["missing"] })).toMatchObject({ requiresReset: true, warning: expect.stringContaining("bị lỗi") });
});
it("finds unfinished and orphaned progress without judging it", () => {
  const data = new Map([["watlas:theme", "dark"], ["watlas:session:v1:a", '{"status":"in-progress"}'],
    ["watlas:session:v1:b", '{"status":"completed"}'], ["watlas:session:v1:c", "{bad"]]);
  const store = { length: data.size, key: (index: number) => [...data.keys()][index] ?? null, getItem: (name: string) => data.get(name) ?? null };
  expect(storedProgressIds(store)).toEqual(["a", "b", "c"]);
  expect(unfinishedIds(store)).toEqual(["a"]);
  expect(["a", "b", "c", "none"].map(id => claimedStatus(id, store))).toEqual(["in-progress", "completed", null, null]);
});
it("rejects an oversized multibyte payload even if JSON would otherwise restore", () => {
  const raw = JSON.stringify({ ...s, junk: "ả".repeat(700000) });
  expect(readProgress(w, { getItem: () => raw }).requiresReset).toBe(true);
});
it("handles unavailable storage and quota failure", () => {
  const fail = () => { throw new Error("blocked"); };
  expect(readProgress(w, { getItem: fail })).toMatchObject({ session: null, requiresReset: false, warning: expect.any(String) });
  expect(saveProgress(w, s, { setItem: fail })).toBeTruthy();
});
it("never writes an invalid session", () => {
  const store = { setItem: vi.fn() };
  expect(saveProgress(w, { ...s, status: "completed" }, store)).toBeTruthy();
  expect(store.setItem).not.toHaveBeenCalled();
});
