import { createHash } from "node:crypto";
import { appendFileSync, cpSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { fixtureRoot, loadCatalog, loadSnapshot, serializeCatalog, loadRelease, releaseRoot } from "../src/index";
import { parseRestricted } from "../src/restricted";
import { parseStep, rejectHiddenText } from "../src/text-safety";
import release from "../release.json" with { type: "json" };
import snapshot from "../snapshot.json" with { type: "json" };

// Some cases parse the whole corpus several times while other suites run.
vi.setConfig({ testTimeout: 30_000 });

const published = Object.keys(release.files).filter(file => file.endsWith("/workflow.json")).length;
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
  expect(loadSnapshot().map(w => w.definition.id)).toEqual(["ai-assisted-development", "technical-blog"]);
  expect(loadCatalog()).toHaveLength(published);
  const serialized = serializeCatalog();
  expect(serialized).toEqual(serializeCatalog());
  expect(JSON.parse(serialized).workflows.find((entry: { definition: { id: string } }) => entry.definition.id === "technical-blog").content.draft).toContainEqual(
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

it("validates all three domains and curated collections from the reviewed revision", () => {
  const data = loadRelease();
  expect(data.sourceRevision).toMatch(/^[a-f0-9]{40}$/);
  expect(data.workflows).toHaveLength(published);
  for (const domain of ["ai","development","content-creation"]) {
    expect(data.workflows.filter(entry => entry.definition.domain === domain)).not.toHaveLength(0);
  }
  expect(data.discovery.collections.every(c => c.workflowIds.length >= 3)).toBe(true);
  expect(new Set(data.discovery.collections.flatMap(c => c.workflowIds)).size).toBe(published);
  expect(data.discovery.workflows.every(w => w.prerequisites.length && w.outputs.length)).toBe(true);
});
it("rejects a changed release metadata file before parsing", () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "watlas-release-"));
  temporary.push(dir);
  cpSync(releaseRoot,dir,{recursive:true});
  appendFileSync(join(dir,"discovery.json")," ");
  expect(() => loadRelease(dir)).toThrow(/digest/);
});
it("rejects invalid reviewed revision", () => {
  expect(() => loadRelease(releaseRoot,{sourceRevision:"main",files:{}})).toThrow(/revision/);
});

it("bounds workflow count and file count before opening a snapshot", () => {
  const excessiveWorkflows = Object.fromEntries(Array.from({length:301}, (_, i) => [`example-${i}/workflow.json`, "x"]));
  const excessiveFiles = Object.fromEntries(Array.from({length:5001}, (_, i) => [`example/vi/node-${i}.mdx`, "x"]));
  for (const manifest of [excessiveWorkflows, excessiveFiles]) {
    expect(() => loadRelease("missing-directory", {sourceRevision:"0".repeat(40),files:manifest})).toThrow(/Invalid snapshot size/);
  }
});

it.each([
  ["right-to-left override", "Chạy `rm \u202E txt`"], ["zero-width space", "[mốc](/\u200B/evil.com)"],
  ["invisible tag character", "```\nnpm test\u{E0069}\n```"], ["terminal escape", "Gõ \u001B[31m"],
  ["private use", "Biểu tượng \uE000"], ["entity that decodes to an override", "Chạy &#8238; lệnh"],
  ["entity in a title", '<Tip title="a&#x200B;b">\n\nMột\n\n</Tip>'],
])("rejects text a reviewer cannot see: %s", (_name, source) => {
  expect(() => parseStep(source)).toThrow(/Hidden character U\+/);
});
it("checks hidden characters in every workflow and catalog string, and keeps ordinary text", () => {
  expect(() => rejectHiddenText({ nodes: [{ label: "Kiểm tra\u2066" }] })).toThrow(/U\+2066/);
  expect(() => rejectHiddenText({ "a\u200Db": 1 })).toThrow(/U\+200D/);
  rejectHiddenText({ label: "Kiểm tra – “kỹ” ✅ → xong\n\tdòng hai", count: 1, none: null });
});
it.each([
  ["lists", `${"- ".repeat(24_995)}a`], ["emphasis", `${"*".repeat(24_000)}a${"*".repeat(24_000)}`],
  ["mixed emphasis", "*_".repeat(24_995)], ["braces", "{".repeat(24_000) + "}".repeat(24_000)], ["quotes", ">".repeat(49_990)],
])("refuses deep nesting of %s before the parser starts", (_name, source) => {
  const started = performance.now();
  expect(() => parseStep(source)).toThrow(/Nesting resource limit/);
  expect(performance.now() - started).toBeLessThan(500);
});
