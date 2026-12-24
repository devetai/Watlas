import { createHash } from "node:crypto";
import { appendFileSync, cpSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { fixtureRoot, loadCatalog, loadSnapshot, serializeCatalog } from "../src/index";
import { parseRestricted } from "../src/restricted";
import snapshot from "../snapshot.json" with { type: "json" };

const temporary: string[] = [];
function copy() {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "watlas-"));
  temporary.push(dir);
  cpSync(fixtureRoot, dir, { recursive: true });
  return dir;
}
afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const path = "technical-blog/vi/draft.mdx";
it("builds a stable reviewed catalog with normalized component data", () => {
  expect(loadCatalog().map(w => w.id)).toEqual(["ai-assisted-development", "technical-blog"]);
  const serialized = serializeCatalog();
  expect(serialized).toEqual(serializeCatalog());
  expect(JSON.parse(serialized).workflows[1].content.draft).toContainEqual(
    expect.objectContaining({ type: "component", name: "ExpectedOutput" }),
  );
});
it("rejects unpinned changes and extra files", () => {
  const dir = copy();
  appendFileSync(join(dir, path), "edited");
  expect(() => loadSnapshot(dir)).toThrow(/digest/);
  writeFileSync(join(dir, "extra.js"), "");
  expect(() => loadSnapshot(dir)).toThrow(/file list/);
});
it("identifies unsafe syntax even when the content is pinned", () => {
  const dir = copy();
  const mdx = "{alert(1)}";
  writeFileSync(join(dir, path), mdx);
  const hash = createHash("sha256").update(mdx).digest("hex");
  expect(() => loadSnapshot(dir, { ...snapshot, [path]: hash })).toThrow(/syntax/);
});
it("refuses traversal before touching a manifest entry", () => {
  expect(() => loadSnapshot(fixtureRoot, { "../workflow.json": "x" })).toThrow(/manifest path/);
});
it("refuses symlinks even when target bytes match", () => {
  const dir = copy();
  rmSync(join(dir, path));
  symlinkSync(join(fixtureRoot, path), join(dir, path));
  expect(() => loadSnapshot(dir)).toThrow(/Invalid or oversized/);
});
it("bounds files before parsing", () => {
  const dir = copy();
  writeFileSync(join(dir, path), "a".repeat(50_001));
  expect(() => loadSnapshot(dir)).toThrow(/oversized/);
});
it.each([
  "import x from 'file'", "export const x = 1", "{process.env}", "<script />",
  "<Tip {...props} />", "<Tip title={value} />", "<Tip onClick='x' />",
  "[x](javascript:alert)", "[x](//example.com)", "[x](data:text/html,bad)",
  "![image](https://example.org/image.svg)", "<svg />",
])("rejects unsafe MDX %s", source => {
  expect(() => parseRestricted(source)).toThrow();
});
it("preserves code literally and supports local and HTTPS links", () => {
  expect(parseRestricted("`{code}` [local](/vi) [remote](https://example.org)")[0]?.children)
    .toEqual(expect.arrayContaining([
      { type: "inlineCode", value: "{code}" },
      expect.objectContaining({ url: "/vi" }),
      expect.objectContaining({ url: "https://example.org/" }),
    ]));
});
