import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { compareContent, type Comparison } from "./compare";
import { lintContent, parseDraft, type Issue } from "./editorial";
import { MAX_CONTENT_BYTES, MAX_CONTENT_FILES, contentFileLimit } from "./limits";
import { checkReviews, type Reviews } from "./reviews";

// Decides whether a change of this repository may publish content. It reads both
// revisions as Git objects and never runs, imports or checks out what is reviewed,
// so a maintainer can judge a pull request with the rules of main.

const CONTENT = "content-release/";
const PIN = "packages/content-pipeline/release.json";
const REVIEWS = "packages/content-pipeline/reviews.json";
/** All that may travel with a content change. Everything else could change the rules. */
const companions = (path: string) => path.startsWith(CONTENT) || path === PIN || path === REVIEWS || /^docs\/.+\.md$/.test(path);

function git(repository: string, args: string[], input?: string): Buffer {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith("GIT_")));
  const result = spawnSync("git", ["--no-replace-objects", "-C", repository, ...args], { env: { ...env, GIT_NO_LAZY_FETCH: "1" }, input, maxBuffer: 64_000_000 });
  if (result.error || result.status !== 0) throw new Error(`git ${args[0]} failed: ${result.error?.message ?? result.stderr}`);
  return result.stdout;
}

type Snapshot = { files: Map<string, string>; pin: { sourceRevision: string; files: Record<string, string> }; reviews: Reviews; issues: Issue[] };

function readSnapshot(repository: string, revision: string): Snapshot {
  const issues: Issue[] = [];
  const entries = git(repository, ["ls-tree", "-r", "-z", revision, "--", CONTENT, PIN, REVIEWS]).toString("utf8").split("\0").filter(Boolean).map(line => {
    const [, mode = "", id = "", path = ""] = /^(\d+) \w+ ([a-f0-9]+)\t(.+)$/s.exec(line) ?? [];
    if (mode !== "100644") throw new Error(`Not a regular file: ${path}`);
    return { id, path };
  });
  if (entries.length > MAX_CONTENT_FILES) throw new Error("Too many content files");
  const batch = git(repository, ["cat-file", "--batch"], entries.map(({ id }) => `${id}\n`).join(""));
  const read = new Map<string, Buffer>();
  let offset = 0;
  let bytes = 0;
  for (const { path } of entries) {
    const end = batch.indexOf(10, offset);
    const size = Number(batch.toString("latin1", offset, end).split(" ")[2]);
    if (path.startsWith(CONTENT)) {
      bytes += size;
      if (size > contentFileLimit(path) || bytes > MAX_CONTENT_BYTES) throw new Error(`Content limits exceeded at ${path}`);
    }
    read.set(path, batch.subarray(end + 1, end + 1 + size));
    offset = end + 2 + size;
  }
  const json = (path: string) => JSON.parse(read.get(path)?.toString("utf8") ?? "null") as unknown;
  const pin = json(PIN) as Snapshot["pin"] | null;
  const reviews = json(REVIEWS) as Reviews | null;
  if (!pin || !reviews) throw new Error(`${revision} has no release pin or review records`);
  const files = new Map<string, string>();
  for (const [path, data] of read) {
    if (!path.startsWith(CONTENT)) continue;
    const name = path.slice(CONTENT.length);
    files.set(name, new TextDecoder("utf-8", { fatal: true }).decode(data));
    if (pin.files[name] !== createHash("sha256").update(data).digest("hex")) issues.push({ workflow: name, rule: "gate", message: "Differs from release.json: content is only changed by content:import" });
  }
  for (const name of Object.keys(pin.files)) if (!files.has(name)) issues.push({ workflow: name, rule: "gate", message: "Listed in release.json but missing" });
  return { files, pin, reviews, issues };
}

export type Verdict = { published: boolean; comparison?: Comparison; issues: Issue[] };

/** Everything between the common ancestor of two revisions and the second one. */
export function checkChange(repository: string, base: string, head: string): Verdict {
  const commit = (revision: string) => git(repository, ["rev-parse", "--verify", "--end-of-options", `${revision}^{commit}`]).toString().trim();
  const to = commit(head);
  const from = git(repository, ["merge-base", commit(base), to]).toString().trim();
  const paths = git(repository, ["diff", "--name-only", "-z", "--no-renames", from, to]).toString("utf8").split("\0").filter(Boolean);
  const content = paths.some(path => path.startsWith(CONTENT) || path === PIN);
  if (!content && !paths.includes(REVIEWS)) return { published: false, issues: [] };

  const [before, after] = [readSnapshot(repository, from), readSnapshot(repository, to)];
  const issues = [...after.issues];
  const report = (workflow: string, message: string) => issues.push({ workflow, rule: "gate", message });
  if (content) for (const path of paths.filter(path => !companions(path))) report(path, "Changed together with published content");
  for (const [id, { exceptions = [] }] of Object.entries(after.reviews)) {
    const added = exceptions.filter(rule => !before.reviews[id]?.exceptions?.includes(rule));
    if (added.length) report(id, `New exception from ${added.join(", ")}: exceptions exist only for workflows older than the standard`);
  }
  const draft = parseDraft(after.files);
  issues.push(...lintContent(draft, after.reviews), ...checkReviews(after.files, draft.workflows.map(entry => entry.definition.id), after.reviews));
  if (draft.issues.length) return { published: content, issues };
  const comparison = compareContent(before.files, after.files);
  issues.push(...comparison.issues);
  const text = comparison.added.length + comparison.changed.length + comparison.removed.length > 0 || comparison.pagesChanged;
  if (text && before.pin.sourceRevision === after.pin.sourceRevision) report("release.json", "The text changed but the source revision did not");
  if (!/^[a-f0-9]{40}$/.test(after.pin.sourceRevision)) report("release.json", "Invalid source revision");
  return { published: content, comparison, issues };
}
