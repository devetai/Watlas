import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { deleteMergedBranch } from "./delete-merged-branch.mjs";

test("only a branch whose commits are all in the integration branch is deleted", () => {
  const directory = mkdtempSync(join(tmpdir(), "watlas-branches-"));
  const git = (...args) => execFileSync("git", ["-C", join(directory, "work"), "-c", "user.name=An", "-c", "user.email=an@example.com", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  const commit = text => git("commit", "-q", "--allow-empty", "-m", text);
  const heads = () => git("ls-remote", "--heads", "origin").split("\n").map(line => line.split("refs/heads/")[1]).sort();
  const remove = (branch, run = git) => deleteMergedBranch(branch, "release/watlas-v2", run);
  try {
    execFileSync("git", ["init", "-q", "--bare", "-b", "main", join(directory, "origin")]);
    execFileSync("git", ["init", "-q", "-b", "main", join(directory, "work")]);
    git("remote", "add", "origin", join(directory, "origin"));
    commit("start");
    git("push", "-q", "origin", "main", "main:release/watlas-v2");
    for (const name of ["feat/open", "feat/done", "feat/late"]) {
      git("switch", "-qc", name, "main");
      commit(name);
      git("push", "-q", "origin", name);
    }
    git("switch", "-qc", "release/watlas-v2", "main");
    git("merge", "-q", "--no-ff", "-m", "merge", "feat/done", "feat/late");
    git("push", "-q", "origin", "release/watlas-v2");

    assert.throws(() => remove("feat/open"), /1 commits/);
    for (const name of ["main", "release/watlas-v2", "release/other", "", undefined]) assert.throws(() => remove(name), /not a branch to delete/);
    git("push", "-q", "origin", "release/watlas-v2:refs/heads/feat/new");
    assert.throws(() => remove("feat/new"), /nothing was merged/);
    git("push", "-q", "origin", ":refs/heads/feat/new");
    assert.match(remove("feat/done"), /^deleted [0-9a-f]{40}\./);
    assert.equal(remove("feat/done"), "already gone");
    // Somebody pushes between the look and the deletion.
    const late = (...args) => {
      if (args[0] === "push") {
        git("switch", "-q", "feat/late");
        commit("newer work");
        git("push", "-q", "origin", "feat/late");
      }
      return git(...args);
    };
    assert.throws(() => remove("feat/late", late));
    assert.deepEqual(heads(), ["feat/late", "feat/open", "main", "release/watlas-v2"]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
