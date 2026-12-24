import { readFileSync } from "node:fs";
import { start, transition, type Workflow } from "@watlas/workflow-core";
import { expect, it, vi } from "vitest";
import { bookmarksKey, readBookmarks, readMyWorkflows, resetInvalidBookmarks, setBookmark } from "./bookmarks";
import { saveProgress } from "./progress";

const blog: Workflow = JSON.parse(readFileSync(new URL(
  "../../../../experiments/phase-0/fixtures/technical-blog/workflow.json", import.meta.url), "utf8"));
const development: Workflow = JSON.parse(readFileSync(new URL(
  "../../../../experiments/phase-0/fixtures/ai-assisted-development/workflow.json", import.meta.url), "utf8"));
const valid = (ids: string[]) => JSON.stringify({ storageVersion: 1, workflowIds: ids });

function memory(initial: Record<string, string> = {}) {
  const bytes = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key: string) => bytes.get(key) ?? null),
    setItem: vi.fn((key: string, raw: string) => { bytes.set(key, raw); }),
  };
}

it("empty, save, remove, idempotence and separate namespace", () => {
  const storage = memory({ "watlas:theme": "dark", "watlas:session:v1:technical-blog": "preserve" });
  expect(readBookmarks(storage)).toEqual({ status: "ready", ids: [], warning: null });
  expect(setBookmark(storage, blog.id, true)).toEqual({
    error: null, data: { status: "ready", ids: [blog.id], warning: null },
  });
  expect(storage.getItem(bookmarksKey)).toBe(valid([blog.id]));
  expect(setBookmark(storage, blog.id, true).error).toBeNull();
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  expect(setBookmark(storage, development.id, true).data.ids).toEqual([blog.id, development.id]);
  expect(setBookmark(storage, blog.id, false).data.ids).toEqual([development.id]);
  expect(storage.getItem("watlas:theme")).toBe("dark");
  expect(storage.getItem("watlas:session:v1:technical-blog")).toBe("preserve");
});

it("re-reads before mutation, preserving unseen and retired workflow IDs", () => {
  const storage = memory({ [bookmarksKey]: valid(["retired-workflow"]) });
  const snapshot = readBookmarks(storage);
  setBookmark(storage, development.id, true);
  expect(snapshot.ids).toEqual(["retired-workflow"]);
  setBookmark(storage, blog.id, true);
  expect(readBookmarks(storage).ids).toEqual(["retired-workflow", development.id, blog.id]);
  expect(readMyWorkflows([blog, development], storage)).toMatchObject({
    saved: [blog, development], unavailableBookmarkCount: 1,
  });
});

it.each([
  "{broken", "", "null", "[]", JSON.stringify({ storageVersion: 2, workflowIds: [] }),
  JSON.stringify({ storageVersion: 1, workflowIds: ["technical-blog"], extra: "unexpected" }),
  valid(["technical-blog", "technical-blog"]), valid(["../../bad"]), valid(["constructor"]),
  valid([""]), JSON.stringify({ storageVersion: 1, workflowIds: [3] }),
  valid(Array.from({ length: 1001 }, (_, i) => `workflow-${i}`)),
  valid(["ả".repeat(30000)]),
])("rejects invalid stored payload and never silently overwrites %#", raw => {
  const storage = memory({ [bookmarksKey]: raw });
  expect(readBookmarks(storage)).toMatchObject({ status: "invalid", ids: [], warning: expect.any(String) });
  expect(setBookmark(storage, blog.id, true).error).toBeTruthy();
  expect(storage.setItem).not.toHaveBeenCalled();
  expect(storage.getItem(bookmarksKey)).toBe(raw);
});

it("rejects invalid input ID before any write", () => {
  const storage = memory();
  expect(setBookmark(storage, "../evil", true).error).toBeTruthy();
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("respects maximum bookmark capacity", () => {
  const ids = Array.from({ length: 1000 }, (_, i) => `workflow-${i}`);
  const storage = memory({ [bookmarksKey]: valid(ids) });
  expect(setBookmark(storage, blog.id, true).error).toBeTruthy();
  expect(storage.getItem(bookmarksKey)).toBe(valid(ids));
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("read denial never attempts a mutation, even via explicit reset", () => {
  const storage = { getItem: () => { throw new Error("denied"); }, setItem: vi.fn() };
  expect(readBookmarks(storage).status).toBe("unavailable");
  expect(setBookmark(storage, blog.id, true).error).toBeTruthy();
  expect(resetInvalidBookmarks(storage).error).toBeTruthy();
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("write denial does not report success or changed selection", () => {
  const storage = memory({ [bookmarksKey]: valid([development.id]) });
  storage.setItem.mockImplementation(() => { throw new Error("quota"); });
  const result = setBookmark(storage, blog.id, true);
  expect(result).toMatchObject({ data: { status: "ready", ids: [development.id] }, error: expect.any(String) });
  expect(storage.getItem(bookmarksKey)).toBe(valid([development.id]));
});

it("explicit reset recovers corrupt bookmarks but does not alter progress", () => {
  const storage = memory({ [bookmarksKey]: "bad", "watlas:session:v1:technical-blog": "preserve" });
  expect(resetInvalidBookmarks(storage).error).toBeNull();
  expect(storage.getItem(bookmarksKey)).toBe(valid([]));
  expect(storage.getItem("watlas:session:v1:technical-blog")).toBe("preserve");
  storage.setItem(bookmarksKey, valid([blog.id]));
  storage.setItem.mockClear();
  expect(resetInvalidBookmarks(storage).error).toBeTruthy();
  expect(storage.getItem(bookmarksKey)).toBe(valid([blog.id]));
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("dashboard combines saved, in-progress and completed using canonical restored progress", () => {
  const storage = memory();
  setBookmark(storage, blog.id, true);
  setBookmark(storage, development.id, true);
  expect(saveProgress(development, start(development), storage)).toBeNull();
  let session = start(blog);
  const outline = session.activeNodeId;
  const node = blog.nodes.find(n => n.id === outline);
  for (const item of node?.checklist ?? []) {
    session = transition(blog, session, { type: "toggle", nodeId: outline, itemId: item.id, checked: true });
  }
  session = transition(blog, session, { type: "complete", nodeId: outline });
  session = transition(blog, session, { type: "complete", nodeId: session.activeNodeId });
  expect(saveProgress(blog, session, storage)).toBeNull();
  const data = readMyWorkflows([blog, development], storage);
  expect(data.saved).toEqual([blog, development]);
  expect(data.inProgress).toEqual([{ workflow: development, status: "in-progress", completed: 0, total: null }]);
  expect(data.completed).toEqual([{ workflow: blog, status: "completed", completed: 2, total: 2 }]);
  expect(data.needsAttention).toEqual([]);
  expect(data.progressUnavailable).toBe(false);
});

it("dashboard rejects fabricated completion, preserving invalid session bytes", () => {
  const raw = JSON.stringify({ ...start(blog), status: "completed" });
  const storage = memory({ "watlas:session:v1:technical-blog": raw });
  expect(readMyWorkflows([blog, development], storage)).toMatchObject({
    inProgress: [], completed: [], needsAttention: [blog], progressUnavailable: false,
  });
  expect(storage.getItem("watlas:session:v1:technical-blog")).toBe(raw);
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("dashboard distinguishes partial read failure from corrupt progress and known empty", () => {
  const storage = memory({ [bookmarksKey]: valid([development.id]) });
  const getItem = storage.getItem.getMockImplementation();
  storage.getItem.mockImplementation(key => {
    if (key === "watlas:session:v1:technical-blog") throw new Error("denied");
    return getItem?.(key) ?? null;
  });
  expect(saveProgress(development, start(development), storage)).toBeNull();
  expect(readMyWorkflows([blog, development], storage)).toMatchObject({
    saved: [development], inProgress: [{ workflow: development, completed: 0 }],
    completed: [], needsAttention: [], progressUnavailable: true,
  });
});
