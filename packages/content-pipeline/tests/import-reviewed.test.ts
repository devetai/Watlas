import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect, it, vi } from "vitest";
import { importReviewedContent } from "../src/import-reviewed";
import { loadRelease, releaseRoot } from "../src/index";
import release from "../release.json" with { type: "json" };

// An import starts one real Git process per content file, so its duration follows
// the size of the library. Same limit as one Git call in the importer.
vi.setConfig({ testTimeout: 30_000 });

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const published = Object.keys(release.files).filter(file => file.endsWith("/workflow.json")).length;
const temp: string[] = [];
const git = (source: string, ...args: string[]) => execFileSync("git", ["-C", source, ...args], {
  env: { ...process.env, GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.invalid",
    GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.invalid" },
}).toString().trim();
const files = [
  ["schemas/workflow.v1.schema.json", "packages/contracts/src/workflow.v1.schema.json"],
  ["schemas/taxonomy.vi.json", "packages/search/src/taxonomy.json"],
];

function write(path: string, data: string | Buffer) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
function fixture() {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "watlas-import-"));
  temp.push(dir);
  const root = join(dir, "platform");
  const source = join(dir, "source");
  mkdirSync(root);
  mkdirSync(source);
  git(source, "init", "-q");
  for (const [peer, local] of files) {
    const data = readFileSync(join(repo, local));
    write(join(root, local), data);
    write(join(source, peer), data);
  }
  cpSync(releaseRoot, join(source, "content"), { recursive: true });
  cpSync(releaseRoot, join(root, "content-release"), { recursive: true });
  const manifest = join(root, "packages/content-pipeline/release.json");
  write(manifest, JSON.stringify(release));
  git(source, "add", ".");
  git(source, "commit", "-qm", "reviewed content");
  const revision = git(source, "rev-parse", "HEAD");
  return { root, source, revision, manifest };
}

afterEach(() => {
  vi.unstubAllEnvs();
  for (const dir of temp.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function unchanged(root: string, manifest: string) {
  expect(JSON.parse(readFileSync(manifest, "utf8"))).toEqual(release);
  expect(loadRelease(join(root, "content-release")).workflows).toHaveLength(published);
  expect(existsSync(join(root, ".reviewed-content-backup"))).toBe(false);
}

it("fails closed when another import owns the lock", () => {
  const { root, source, revision, manifest } = fixture();
  const lock = join(root, ".reviewed-content-lock");
  mkdirSync(lock);
  expect(() => importReviewedContent(root, source, revision)).toThrow(/Another import/);
  expect(existsSync(lock)).toBe(true);
  unchanged(root, manifest);
});

it("ignores ambient Git repository context and imports the reviewed object", () => {
  const { root, source, revision, manifest } = fixture();
  vi.stubEnv("GIT_DIR", join(root, "nonexistent-repo"));
  vi.stubEnv("GIT_WORK_TREE", root);
  vi.stubEnv("GIT_OBJECT_DIRECTORY", join(root, "nonexistent-objects"));
  expect(importReviewedContent(root, source, revision)).toBe(published);
  const pin = JSON.parse(readFileSync(manifest, "utf8"));
  expect(pin).toEqual({ ...release, sourceRevision: revision });
  expect(loadRelease(join(root, "content-release"), pin).workflows).toHaveLength(published);
  expect(existsSync(join(root, ".reviewed-content-lock"))).toBe(false);
});

it("rejects a changed contract and keeps the original snapshot", () => {
  const { root, source, manifest } = fixture();
  writeFileSync(join(source, "schemas/taxonomy.vi.json"), "{}");
  git(source, "add", ".");
  git(source, "commit", "-qm", "bad taxonomy");
  expect(() => importReviewedContent(root, source, git(source, "rev-parse", "HEAD"))).toThrow(/contract differs/);
  unchanged(root, manifest);
  expect(existsSync(join(root, ".reviewed-content-lock"))).toBe(false);
});

it("does not follow source symlinks", () => {
  const { root, source, manifest } = fixture();
  const target = join(source, "content/technical-blog/vi/draft.mdx");
  rmSync(target);
  symlinkSync("/etc/passwd", target);
  git(source, "add", ".");
  git(source, "commit", "-qm", "bad path");
  expect(() => importReviewedContent(root, source, git(source, "rev-parse", "HEAD"))).toThrow(/path or mode/);
  unchanged(root, manifest);
  expect(existsSync(join(root, ".reviewed-content-lock"))).toBe(false);
});

it("rejects missing objects instead of fetching from a promisor remote", () => {
  const { root, source, revision, manifest } = fixture();
  const object = git(source, "rev-parse", `${revision}:content/discovery.json`);
  rmSync(join(source, ".git/objects", object.slice(0, 2), object.slice(2)));
  git(source, "config", "remote.origin.promisor", "true");
  git(source, "config", "extensions.partialClone", "origin");
  git(source, "config", "remote.origin.url", "ext::must-not-run");
  expect(() => importReviewedContent(root, source, revision)).toThrow(/fsck|cat-file/);
  unchanged(root, manifest);
  expect(existsSync(join(root, ".reviewed-content-lock"))).toBe(false);
});

it("cannot replace the reviewed commit with local replacement refs", () => {
  const { root, source, revision, manifest } = fixture();
  writeFileSync(join(source, "schemas/taxonomy.vi.json"), "{}");
  git(source, "add", ".");
  git(source, "commit", "-qm", "bad replacement");
  const replacement = git(source, "rev-parse", "HEAD");
  git(source, "replace", revision, replacement);
  expect(importReviewedContent(root, source, revision)).toBe(published);
  expect(JSON.parse(readFileSync(manifest, "utf8"))).toEqual({ ...release, sourceRevision: revision });
});

it("rehashes Git objects and rejects corrupted bytes at a reviewed loose-object path", () => {
  const { root, source, revision, manifest } = fixture();
  const object = git(source, "rev-parse", `${revision}:content/technical-blog/vi/draft.mdx`);
  const loose = join(source, ".git/objects", object.slice(0, 2), object.slice(2));
  const modified = Buffer.from("Changed content which could pass MDX validation.");
  chmodSync(loose, 0o644);
  writeFileSync(loose, deflateSync(Buffer.concat([Buffer.from(`blob ${modified.length}\0`), modified])));
  // Ordinary cat-file can return different bytes while claiming the old object ID.
  expect(git(source, "cat-file", "blob", object)).toBe(modified.toString());
  expect(() => importReviewedContent(root, source, revision)).toThrow(/fsck/);
  unchanged(root, manifest);
  expect(existsSync(join(root, ".reviewed-content-lock"))).toBe(false);
});

it("rejects more than 300 workflow definitions before changing the pinned release", () => {
  const { root, source, manifest } = fixture();
  for (let i=0;i<271;i++) write(join(source,"content",`excess-${i}`,"workflow.json"),"{}");
  git(source,"add",".");
  git(source,"commit","-qm","oversized corpus");
  expect(() => importReviewedContent(root,source,git(source,"rev-parse","HEAD"))).toThrow(/Invalid source content size/);
  unchanged(root,manifest);
  expect(existsSync(join(root,".reviewed-content-lock"))).toBe(false);
});
