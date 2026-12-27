import { readFileSync } from "node:fs";
import { start, transition, type Workflow } from "@watlas/workflow-core";
import { expect, it } from "vitest";
import { applyImport, BackupError, createBackup, planImport } from "./backup";
import { bookmarksKey } from "./bookmarks";
import { progressKey } from "./progress";
import { recentKey } from "./recent";

const w: Workflow = JSON.parse(readFileSync(new URL(
  "../../../../experiments/phase-0/fixtures/technical-blog/workflow.json", import.meta.url), "utf8"));
const id = w.id;
const fresh = start(w);
const ahead = transition(w, fresh, { type: "toggle", nodeId: "outline", itemId: "outline", checked: true });
const known = new Set([id, "other"]);
const graphs = async () => w;

function memory(entries: Record<string, string> = {}, failOn?: string) {
  const data = new Map(Object.entries(entries));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { if (key === failOn) throw new Error("quota"); data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  };
}
const saved = (ids: string[]) => JSON.stringify({ storageVersion: 1, workflowIds: ids });
const file = (change: object = {}) => JSON.stringify({ format: "watlas-backup", version: 1, exportedAt: "", bookmarks: ["other"], sessions: { [id]: ahead }, ...change });

it("restores into an empty browser exactly what was exported", async () => {
  const source = memory({ [progressKey(id)]: JSON.stringify(ahead), [bookmarksKey]: saved(["other"]) });
  const backup = createBackup([...known], source, new Date(0));
  expect(backup).toMatchObject({ sessions: 1, bookmarks: 1, skipped: 0 });
  const target = memory();
  const plan = await planImport(backup.text, known, target, graphs);
  expect(target.data.size).toBe(0);
  applyImport(plan, false, target);
  expect(target.data).toEqual(source.data);
  expect(await planImport(backup.text, known, target, graphs)).toMatchObject({ added: [], conflicts: [], unchanged: 1, newBookmarks: 0 });
});

it("reports what it could not export", () => {
  expect(createBackup([id], memory({ [progressKey(id)]: "{bad", [bookmarksKey]: "{bad" }), new Date(0))).toMatchObject({ sessions: 0, skipped: 2 });
});

it("keeps different progress unless the reader chooses to replace it", async () => {
  const existing = { [progressKey(id)]: JSON.stringify(fresh), [bookmarksKey]: saved(["mine"]) };
  const store = memory(existing);
  const plan = await planImport(file(), known, store, graphs);
  expect(plan).toMatchObject({ added: [], conflicts: [{ id }], newBookmarks: 1 });
  applyImport(plan, false, store);
  expect(store.getItem(progressKey(id))).toBe(existing[progressKey(id)]);
  expect(store.getItem(bookmarksKey)).toBe(saved(["mine", "other"]));
  applyImport(plan, true, store);
  expect(store.getItem(progressKey(id))).toBe(JSON.stringify(ahead));
});

it("counts damaged, incompatible and unknown entries without writing them", async () => {
  const plan = await planImport(file({ sessions: { [id]: { ...ahead, graphSignature: "x" }, gone: ahead, other: "text" } }), known, memory(), graphs);
  expect(plan).toMatchObject({ added: [], rejected: 2, unknown: 1 });
});

it.each([
  ["{", /không phải/], ["[]", /không phải/], [file({ format: "x" }), /không phải/], [file({ version: 2 }), /phiên bản/],
  [file({ sessions: [] }), /hỏng/], [file({ bookmarks: ["../x"] }), /hỏng/], [file({ bookmarks: "a" }), /hỏng/], ["x".repeat(5_000_001), /quá lớn/],
])("rejects a file that is not a usable backup %#", async (text, reason) => {
  await expect(planImport(text, known, memory(), graphs)).rejects.toThrow(reason);
});

it("changes nothing when a graph is missing, another tab wrote, or storage is full", async () => {
  await expect(planImport(file(), known, memory(), async () => { throw new Error("offline"); })).rejects.toThrow(BackupError);
  const raced = memory();
  const plan = await planImport(file(), known, raced, graphs);
  raced.setItem(progressKey(id), JSON.stringify(fresh));
  expect(() => applyImport(plan, true, raced)).toThrow(/tab khác/);
  expect(raced.getItem(progressKey(id))).toBe(JSON.stringify(fresh));
  const full = memory({ [progressKey(id)]: JSON.stringify(fresh) }, bookmarksKey);
  const before = new Map(full.data);
  expect(() => applyImport({ ...plan, added: [], conflicts: [{ id, raw: JSON.stringify(ahead), current: JSON.stringify(fresh) }] }, true, full)).toThrow(/giữ nguyên/);
  expect(full.data).toEqual(before);
});

it("respects a removal made during the review and skips saved workflows it does not know", async () => {
  const store = memory({ [bookmarksKey]: saved([id]) });
  const plan = await planImport(file({ sessions: {}, bookmarks: ["other", "zz-1", "zz-2"] }), known, store, graphs);
  expect(plan).toMatchObject({ bookmarks: ["other"], newBookmarks: 1, unknown: 2 });
  store.setItem(bookmarksKey, saved([]));
  applyImport(plan, false, store);
  expect(store.getItem(bookmarksKey)).toBe(saved(["other"]));
});

it("carries the order of work, after the order already known here", async () => {
  const source = memory({ [progressKey(id)]: JSON.stringify(ahead), [recentKey]: saved([id, "other"]) });
  const { text } = createBackup([...known], source, new Date(0));
  const target = memory({ [recentKey]: saved(["other"]) });
  applyImport(await planImport(text, known, target, graphs), false, target);
  expect(target.getItem(recentKey)).toBe(saved(["other", id]));
  // Files without the field, or with a damaged one, stay usable.
  for (const recent of [undefined, "x", [1, "../x"]]) expect((await planImport(file({ recent }), known, memory(), graphs)).recent).toEqual([]);
});
