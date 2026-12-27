import assert from "node:assert/strict";
import { test } from "node:test";
import { firstKnownGood, knownGood, nextVersion, releaseNotes, releaseTags } from "./version.mjs";

test("package.json names the line, tags decide the patch number", () => {
  assert.equal(nextVersion("0.15.0", []), "v0.15.0");
  assert.equal(nextVersion("0.15.0", ["v0.15.0"]), "v0.15.1");
  assert.equal(nextVersion("0.15.0", ["v0.15.9", "v0.15.10", "v0.9.99", "nightly", "v1.2"]), "v0.15.11");
  assert.equal(nextVersion("0.16.0", ["v0.15.11"]), "v0.16.0");
  assert.equal(nextVersion("1.0.0", ["v0.99.3"]), "v1.0.0");
  // Reverting the first release of a line also reverts package.json.
  assert.equal(nextVersion("0.15.0", ["v0.15.3", "v0.16.0"]), "v0.16.1");
  assert.throws(() => nextVersion("0.15.2", []), /release line/);
  assert.throws(() => nextVersion("1.0", []), /release line/);
  assert.deepEqual(releaseTags(["v0.2.0", "x", "v0.10.0"]), ["v0.10.0", "v0.2.0"]);
});

test("a withdrawn release is not known-good, but its number stays used", () => {
  const tags = ["v0.15.1", "v0.15.2", "withdrawn/v0.15.2", "v0.15.0"];
  assert.deepEqual(knownGood(tags, tags), ["v0.15.1", "v0.15.0"]);
  assert.deepEqual(knownGood(["v0.15.2", "v0.15.0"], tags), ["v0.15.0"]);
  assert.equal(nextVersion("0.15.0", tags), "v0.15.3");
  assert.deepEqual(knownGood(["v0.15.0", "withdrawn/v0.15.0"], ["v0.15.0", "withdrawn/v0.15.0"]), []);
  assert.match(firstKnownGood, /^[0-9a-f]{40}$/);
});

test("notes identify the exact release and list its changes", () => {
  const notes = releaseNotes({ version: "v0.15.1", previous: "v0.15.0", revision: "a".repeat(40), changes: ["Fix one", "Fix two (#9)"], files: 270, manifestSha256: "b".repeat(64) });
  for (const part of ["these 270 files", "## Changes since v0.15.0\n\n- Fix one\n- Fix two (#9)", "a".repeat(40), "b".repeat(64), "Check out `v0.15.1`"]) assert.ok(notes.includes(part), part);
});
