import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { compareContent, resetNotice, withdrawnNotice, type Comparison } from "./compare";
import { lintContent, parseDraft, type Issue } from "./editorial";
import { assertAccepted, contentObjects } from "./import-reviewed";
import { MAX_CONTENT_BYTES, MAX_CONTENT_FILES, contentFileLimit } from "./limits";
import { checkReviews, contentDigest, type Review, type Reviews } from "./reviews";

// Decides whether a change of this repository may publish content. It reads both
// revisions as Git objects and never runs, imports or checks out what is reviewed,
// so a maintainer can judge a pull request with the rules of main.

const CONTENT = "content-release/";
const PIN = "packages/content-pipeline/release.json";
const REVIEWS = "packages/content-pipeline/reviews.json";
const RULES = ["packages/content-pipeline/maintainers.json", "packages/content-pipeline/founding-reviews.json"];
/** All that may travel with a content change. Everything else could change the rules, for people or for agents. */
const companions = (path: string) => path.startsWith(CONTENT) || path === PIN || path === REVIEWS ||
  /^docs\/delivery\/(?:(?:phases|reports|tasks)\/)?[\w-]+\.md$/.test(path) && !/\/(?:agents|claude)\.md$/i.test(path);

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

export type Verdict = {
  published: boolean;
  comparison?: Comparison;
  /** Review records that this change adds or edits. */
  records: string[];
  /** What a person must look at although nothing is wrong. */
  notices: string[];
  issues: Issue[];
};

const states = [`${CONTENT.slice(0, -1)}`, PIN, REVIEWS];
/** The earlier main revision with exactly this content, pin and reviews: a revert publishes nothing new. */
function restoredFrom(repository: string, base: string, head: string): string | undefined {
  const state = (revision: string) => {
    try { return git(repository, ["rev-parse", ...states.map(path => `${revision}:${path}`)]).toString(); } catch { return undefined; }
  };
  const wanted = state(head);
  return git(repository, ["rev-list", "--first-parent", base, "--", ...states]).toString().split("\n").filter(Boolean).find(revision => state(revision) === wanted);
}

/** Everything between the common ancestor of two revisions and the second one. With `source`,
 * the content is also compared with the commit of the content repository that it names. */
export function checkChange(repository: string, base: string, head: string, source?: string): Verdict {
  const commit = (revision: string) => git(repository, ["rev-parse", "--verify", "--end-of-options", `${revision}^{commit}`]).toString().trim();
  const to = commit(head);
  const from = git(repository, ["merge-base", commit(base), to]).toString().trim();
  const paths = git(repository, ["diff", "--name-only", "-z", "--no-renames", from, to]).toString("utf8").split("\0").filter(Boolean);
  const notices = RULES.filter(path => paths.includes(path)).map(path => `${path} changed: it decides whose reviews count. Only the owner may approve this.`);
  const content = paths.some(path => path.startsWith(CONTENT) || path === PIN);
  if (!content && !paths.includes(REVIEWS)) return { published: false, records: [], notices, issues: [] };

  const [before, after] = [readSnapshot(repository, from), readSnapshot(repository, to)];
  const issues = [...after.issues];
  const report = (workflow: string, message: string) => issues.push({ workflow, rule: "gate", message });
  if (content) for (const path of paths.filter(path => !companions(path))) report(path, "Changed together with published content");
  for (const entry of content ? git(repository, ["ls-tree", "-r", "-z", to, "--", "docs/delivery/"]).toString("utf8").split("\0") : []) {
    const path = entry.slice(entry.indexOf("\t") + 1);
    if (paths.includes(path) && !entry.startsWith("100644 ")) report(path, "Not a regular file");
  }
  const restored = restoredFrom(repository, commit(base), to);
  if (restored) notices.push(`Content and reviews are exactly those of ${restored.slice(0, 12)}: an earlier release is restored. It is not compared with the content repository again`);
  const records = Object.keys(after.reviews).filter(id => JSON.stringify(after.reviews[id]) !== JSON.stringify(before.reviews[id]));
  // The day after the commit, because dates are written in the local time of the reviewer.
  // The author of a commit chooses its date, so it counts only when it is not later than now.
  const committed = Date.parse(git(repository, ["show", "-s", "--format=%cI", to]).toString().trim());
  const latest = new Date(Math.min(committed, Date.now()) + 86_400_000).toISOString().slice(0, 10);
  // The base may be newer than the common ancestor and already hold the record.
  const current = JSON.parse(git(repository, ["show", `${commit(base)}:${REVIEWS}`]).toString("utf8")) as Reviews;
  if (!restored) for (const id of records) {
    const { people, digest, technicalReview, editorialReview } = after.reviews[id] as Review;
    // A first record for text that is already published and did not change. checkReviews still wants it in the closed founding list.
    const first = !before.reviews[id] && !current[id] && [...before.files.keys()].some(file => file === id || file.startsWith(`${id}/`)) && digest === contentDigest(before.files, id);
    if (!people && !first) report(id, "A new or edited review record must name its people");
    if (technicalReview > latest || editorialReview > latest) report(id, "The review date is after the commit");
  }
  for (const [id, { exceptions = [] }] of Object.entries(after.reviews)) {
    const added = exceptions.filter(rule => !before.reviews[id]?.exceptions?.includes(rule));
    if (added.length) report(id, `New exception from ${added.join(", ")}: exceptions exist only for workflows older than the standard`);
  }
  const draft = parseDraft(after.files);
  issues.push(...lintContent(draft, after.reviews), ...checkReviews(after.files, draft.workflows.map(entry => entry.definition.id), after.reviews));
  if (draft.issues.length) return { published: content, records, notices, issues };
  const comparison = compareContent(before.files, after.files);
  if (!restored) issues.push(...comparison.issues);
  else {
    const lost = comparison.issues.filter(issue => issue.rule !== "version").map(issue => issue.workflow);
    if (lost.length) notices.push(`Readers lose newer progress or a page: ${lost.join(", ")}. See "Readers' data" in docs/development/INCIDENT_RUNBOOK.md`);
  }
  if (comparison.resets.length) notices.push(resetNotice(comparison.resets));
  if (comparison.withdrawn.length) notices.push(withdrawnNotice(comparison.withdrawn));
  const text = comparison.added.length + comparison.changed.length + comparison.removed.length + comparison.translations.length + comparison.withdrawn.length > 0 || comparison.pagesChanged;
  if (text && before.pin.sourceRevision === after.pin.sourceRevision) report("release.json", "The text changed but the source revision did not");
  if (!/^[a-f0-9]{40}$/.test(after.pin.sourceRevision)) report("release.json", "Invalid source revision");
  // An earlier release was compared when it was published, perhaps with a history that is gone.
  else if (source && !restored) {
    assertAccepted(source, after.pin.sourceRevision);
    if (contentObjects(source, after.pin.sourceRevision, "content") !== contentObjects(repository, to, CONTENT.slice(0, -1))) report("release.json", "The content differs from the source revision it names");
  }
  return { published: content, comparison, records, notices, issues };
}
