import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { blockers } from "./readiness.mjs";
import { peerFiles } from "./mirrors.mjs";
import { writeWorkspace } from "./workspace.mjs";

test("a new repository is ready only after real decisions, a license and corrected documents", () => {
  const directory = mkdtempSync(join(tmpdir(), "watlas-readiness-"));
  try {
    writeWorkspace(directory);
    const git = (...args) => execFileSync("git", ["-C", directory, "-c", "user.name=t", "-c", "user.email=1+t@users.noreply.github.com", ...args], { encoding: "utf8" });
    const answers = { contentLicense: "CC BY-SA 4.0", codeLicense: "MIT", platformLicense: "reserved", contributionTerms: "DCO", conductContact: "GitHub", authorshipConfirmed: "approved 2027-01-01", visibilityApproved: "approved 2027-01-01" };
    for (const path of peerFiles) assert.ok(existsSync(join(directory, path)), path);
    git("init", "-q", "-b", "main");
    assert.deepEqual(blockers(directory, answers).slice(-1), ["Nothing is committed"]);
    git("add", "-A"); git("commit", "-qm", "kit");
    const open = blockers(directory, {}).join("\n");
    for (const path of ["README.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "docs/community/GOVERNANCE.md", "docs/community/WORKFLOW_AUTHORING.md", ".github/ISSUE_TEMPLATE/content-proposal.yml"]) assert.ok(open.includes(`${path} still says`), path);
    assert.equal(open.match(/Owner decision/g).length, 7);

    for (const path of git("ls-files").split("\n").filter(path => /\.(?:md|yml)$/.test(path) && !path.startsWith("content/"))) {
      const text = readFileSync(join(directory, path), "utf8");
      writeFileSync(join(directory, path), text.replace(/chưa(?=\s+(?:có\s+giấy|nhận|được\s+chọn|công\s+khai)|\s+có\*\*)/gi, "đã"));
    }
    const grant = readFileSync(join(directory, "LICENSE"), "utf8");
    writeFileSync(join(directory, "LICENSE"), grant.replace("all rights reserved", "MIT")); rmSync(join(directory, "DCO"));
    git("add", "-A"); git("commit", "-qm", "decided");
    assert.deepEqual(blockers(directory, { ...answers, visibilityApproved: "no" }), ["Owner decision: approval to make the repository public (visibilityApproved)", "LICENSE is not the approved text", "DCO is not the approved text"]);
    git("revert", "--no-edit", "HEAD"); git("checkout", "-q", "HEAD~1", "--", "*.md", "*.yml"); git("commit", "-qm", "approved texts");
    assert.deepEqual(blockers(directory, answers), []);
    writeFileSync(join(directory, "LICENSES/MIT.txt"), "changed");
    git("commit", "-qam", "edit a license");
    assert.deepEqual(blockers(directory, answers), ["LICENSES/MIT.txt is not the approved text"]);
    git("revert", "--no-edit", "HEAD");
    const [step] = readdirSync(join(directory, "content/safe-refactoring/vi"));
    writeFileSync(join(directory, "content/safe-refactoring/vi", step), "x");
    git("commit", "-qam", "edit");
    assert.match(blockers(directory, answers).join(), /content differs/);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});
