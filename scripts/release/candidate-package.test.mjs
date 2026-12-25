// Runs after the normal production-shaped private build and manifest gate.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const sha = "a".repeat(40);
const candidateEnv = temp => ({ ...process.env,
  RUNNER_TEMP: temp, GITHUB_REPOSITORY: "owner/repo", GITHUB_SHA: sha,
  GITHUB_RUN_ID: "1", GITHUB_RUN_ATTEMPT: "1", QUALITY_RUN_ID: "2", QUALITY_RUN_ATTEMPT: "3",
  WATLAS_PUBLIC_INDEXING: "0", WATLAS_SITE_URL: "",
  PNPM_VERSION: JSON.parse(readFileSync("package.json", "utf8")).packageManager.split("@")[1]
});
const manifestRel = "release-output/manifest.json";
const script = "scripts/release/package-candidate.mjs";
const bytes = path => readFileSync(path);
const digest = buffer => createHash("sha256").update(buffer).digest("hex");

test("package contains exactly verified static assets plus private manifest and provenance", () => {
  const temp = mkdtempSync(join(tmpdir(), "watlas-candidate-test-"));
  try {
    const env = candidateEnv(temp);
    execFileSync(process.execPath, [script], { env, stdio: "pipe" });
    const root = join(temp, "watlas-candidate");
    assert.deepEqual(readdirSync(root).sort(), ["apps", "release-output"]);
    assert.deepEqual(readdirSync(join(root, "apps")), ["web"]);
    assert.deepEqual(readdirSync(join(root, "apps/web")), ["dist"]);
    assert.deepEqual(readdirSync(join(root, "release-output")).sort(), ["manifest.json", "provenance.json"]);
    const manifest = bytes(join(root, manifestRel));
    assert.deepEqual(manifest, bytes(manifestRel));
    const inventory = JSON.parse(manifest.toString("utf8"));
    for (const file of inventory.files) {
      const copied = bytes(join(root, "apps/web/dist", file.path));
      assert.equal(copied.length, file.size);
      assert.equal(digest(copied), file.sha256);
    }
    const provenance = JSON.parse(bytes(join(root, "release-output/provenance.json")).toString("utf8"));
    assert.equal(provenance.policy, "private-preview");
    assert.equal(provenance.source_commit, sha);
    assert.equal(provenance.manifest_sha256, digest(manifest));
    assert.equal(provenance.quality_run_id, "2");
    assert.equal(provenance.quality_run_attempt, "3");
    // Destination collisions must not overwrite the first verified artifact.
    const collision = spawnSync(process.execPath, [script], { env });
    assert.notEqual(collision.status, 0);
    assert.deepEqual(bytes(join(root, manifestRel)), manifest);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("package refuses public indexing, inherited origin and malformed source metadata", () => {
  const temp = mkdtempSync(join(tmpdir(), "watlas-candidate-test-"));
  try {
    for (const override of [
      { WATLAS_PUBLIC_INDEXING: "1" }, { WATLAS_SITE_URL: "https://example.com" },
      { GITHUB_SHA: "a".repeat(7) }, { QUALITY_RUN_ATTEMPT: "0" }, { PNPM_VERSION: "0" }
    ]) {
      assert.notEqual(spawnSync(process.execPath, [script], {
        env: { ...candidateEnv(temp), ...override }
      }).status, 0);
      assert.deepEqual(readdirSync(temp), []);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
