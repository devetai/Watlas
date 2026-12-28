import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync, existsSync, readFileSync, rmdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { loadRelease } from "./index";
import { MAX_CONTENT_BYTES, MAX_CONTENT_FILES, MAX_WORKFLOWS, contentFileLimit } from "./limits";

/**
 * The source repository is data, not trusted tooling. Ignore ambient Git context
 * and deny lazy remote object retrieval, even for a partial clone. Missing objects
 * must be supplied and reviewed before running this importer.
 */
function readGit(source: string, args: string[]): Buffer {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith("GIT_")));
  return execFileSync("git", ["--no-replace-objects", "-c", "protocol.allow=never", "-C", source, ...args], {
    maxBuffer: 10_000_000,
    timeout: 30_000,
    env: {
      ...env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0",
      GIT_ALLOW_PROTOCOL: "", GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
    },
  });
}

/** Only what the source accepted may be imported: a state of its main branch, not a step inside a merged proposal. */
export function assertAccepted(source: string, revision: string): void {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error("Specify an exact reviewed commit SHA");
  const succeeds = (args: string[]) => { try { readGit(source, args); return true; } catch { return false; } };
  const branch = ["refs/remotes/origin/main", "refs/heads/main"].find(ref => succeeds(["rev-parse", "--verify", "--quiet", ref]));
  if (!branch) throw new Error("The source repository has no main branch to confirm the commit with");
  if (!readGit(source, ["rev-list", "--first-parent", branch]).toString().split("\n").includes(revision)) throw new Error(`Commit ${revision} is not part of ${branch}: it was not accepted there`);
}

/** Content files of a revision, with the hash that Git gives their bytes. */
export const contentObjects = (repository: string, revision: string, directory: string): string =>
  readGit(repository, ["ls-tree", "-r", "-z", `${revision}:${directory}`]).toString("utf8");

/** `inspect` sees the validated candidate before anything is replaced, and refuses it by throwing. */
export function importReviewedContent(root: string, source: string, revision: string, inspect?: (candidate: string) => void): number {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error("Specify an exact reviewed commit SHA");
  const git = (args: string[]) => readGit(source, args);
  // Serialize all snapshot+manifest mutations. A stale lock after a terminated
  // process requires manual recovery; never clear another process's lock.
  const lock = join(root, ".reviewed-content-lock");
  try {
    mkdirSync(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Error("Another import is running or requires recovery");
    throw error;
  }
  try {
    const target = join(root, "content-release");
    const previous = join(root, ".reviewed-content-backup");
    if (existsSync(previous)) throw new Error("Resolve previous import backup first");
    if (git(["rev-parse", `${revision}^{commit}`]).toString().trim() !== revision) throw new Error("Invalid source revision");
    // cat-file alone trusts loose-object filenames. Reject object hash/path
    // mismatches and corruption before reading a purported reviewed revision.
    git(["fsck", "--strict", "--no-reflogs", "--no-dangling", "--no-progress", revision]);
    for (const [peer, local] of [
      ["schemas/workflow.v1.schema.json", "packages/contracts/src/workflow.v1.schema.json"],
      ["schemas/taxonomy.vi.json", "packages/search/src/taxonomy.json"],
    ]) {
      if (!git(["cat-file", "blob", `${revision}:${peer}`]).equals(readFileSync(join(root, local)))) {
        throw new Error(`Reviewed contract differs: ${peer}`);
      }
    }
    const lines = git(["ls-tree", "-r", "-z", revision, "--", "content/"]).toString("utf8").split("\0").filter(Boolean);
    if (!lines.length || lines.length > MAX_CONTENT_FILES || lines.filter(line => line.endsWith("/workflow.json")).length > MAX_WORKFLOWS) {
      throw new Error("Invalid source content size");
    }
    const temp = mkdtempSync(join(root, ".reviewed-content-"));
    const pinTemp = join(lock, "release.json");
    const files: Record<string, string> = Object.create(null);
    let bytes = 0;
    try {
      for (const line of lines) {
        const match = /^100644 blob ([a-f0-9]{40})\tcontent\/(discovery\.json|[a-z][a-z0-9-]{0,63}\/(?:workflow\.json|vi\/[a-z][a-z0-9-]{0,63}\.mdx))$/.exec(line);
        if (!match) throw new Error(`Unexpected source path or mode: ${line.replace("\t", " ")}`);
        const [, object, path] = match;
        if (!object || !path || Object.hasOwn(files, path)) throw new Error("Invalid duplicate path");
        const data = git(["cat-file", "blob", object]);
        bytes += data.length;
        if (bytes > MAX_CONTENT_BYTES || data.length > contentFileLimit(path)) throw new Error("Content limits exceeded");
        files[path] = createHash("sha256").update(data).digest("hex");
        const location = join(temp, path);
        mkdirSync(dirname(location), { recursive: true });
        writeFileSync(location, data, { flag: "wx" });
      }
      const pin = { sourceRevision: revision, files };
      const checked = loadRelease(temp, pin);
      inspect?.(temp);
      const manifest = join(root, "packages/content-pipeline/release.json");
      writeFileSync(pinTemp, `${JSON.stringify(pin, null, 2)}\n`, { flag: "wx" });
      if (existsSync(target)) renameSync(target, previous);
      try {
        renameSync(temp, target);
        renameSync(pinTemp, manifest);
      } catch (error) {
        if (existsSync(target)) rmSync(target, { recursive: true, force: true });
        if (existsSync(previous)) renameSync(previous, target);
        throw error;
      }
      if (existsSync(previous)) rmSync(previous, { recursive: true, force: true });
      return checked.workflows.length;
    } finally {
      if (existsSync(pinTemp)) rmSync(pinTemp);
      if (existsSync(temp)) rmSync(temp, { recursive: true, force: true });
    }
  } finally {
    rmdirSync(lock);
  }
}
