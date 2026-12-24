import { readFileSync } from "node:fs";
import { start, type Workflow } from "@watlas/workflow-core";
import { expect, it, vi } from "vitest";
import { readProgress, saveProgress } from "./progress";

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
