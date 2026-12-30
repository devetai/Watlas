// Deletes a feature branch on GitHub after it was merged into the integration branch. The cleanup workflow serves the default branch only: a job
// that can write must run trusted code of that branch, so it is not started from another one (ADR-024). This runs by hand, with the rights of
// the person who merged.
//   node scripts/release/delete-merged-branch.mjs <branch> [--into=release/watlas-v2]
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const lasting = /^(?:main|master|release\/.*)$/;

/** Deletes `branch` only if every commit of it is in `into`. The lease makes sure that nobody has pushed since it was looked at. */
export function deleteMergedBranch(branch, into = "release/watlas-v2", git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim()) {
  if (!branch || lasting.test(branch) || branch === into) throw new Error(`${branch || "No branch"}: not a branch to delete`);
  git("check-ref-format", `refs/heads/${branch}`);
  const tip = name => git("ls-remote", "--heads", "origin", `refs/heads/${name}`).split(/\s/)[0];
  const head = tip(branch);
  if (!head) return "already gone";
  const base = tip(into);
  if (!base) throw new Error(`${into} does not exist on origin`);
  git("fetch", "--quiet", "origin", head, base);
  const missing = git("rev-list", "--count", `${base}..${head}`);
  // A branch that points into the history of the integration branch brought no work of its own, or was merged without a merge commit: look before.
  if (git("rev-list", "--count", `${head}..${base}`) === "0") throw new Error(`${branch} is the same as ${into}: nothing was merged from it`);
  if (missing !== "0") throw new Error(`${branch} has ${missing} commits that ${into} does not have`);
  git("push", `--force-with-lease=refs/heads/${branch}:${head}`, "origin", `:refs/heads/${branch}`);
  if (tip(branch)) throw new Error(`${branch} still exists`);
  return `deleted ${head}. An open pull request that has this branch as its base must be pointed elsewhere by hand.`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const into = process.argv.find(argument => argument.startsWith("--into="))?.slice(7);
  console.log(`${process.argv[2]}: ${deleteMergedBranch(process.argv[2], into)}`);
}
