// Version and notes of a verified release. See docs/development/RELEASE_RUNBOOK.md:
// package.json names the line (major.minor.0); each further release of that line
// takes the next patch number. A tag is a release whose production check passed.
// `known-good [--before=<revision>]` prints the newest release nobody withdrew.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const pattern = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const parse = tag => pattern.exec(tag)?.slice(1).map(Number);
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Release tags, newest version first. Other tags are not releases. */
export const releaseTags = tags => tags.filter(parse).sort((a, b) => compare(parse(b), parse(a)));

// Phase 14: checked in production by hand before releases were recorded.
export const firstKnownGood = "46d272977447cc620e4907aa0f14506f98c9b892";

/** Newest release first, without those that a tag such as withdrawn/v0.15.3 marks as bad. */
export const knownGood = (candidates, tags) => releaseTags(candidates).filter(tag => !tags.includes(`withdrawn/${tag}`));

export function nextVersion(packageVersion, tags) {
  const wanted = parse(`v${packageVersion}`);
  if (!wanted || wanted[2] !== 0) throw new Error("package.json must name a release line such as 0.15.0");
  const [newest] = releaseTags(tags);
  if (!newest) return `v${wanted.join(".")}`;
  const last = parse(newest);
  const line = (last[0] - wanted[0]) || (last[1] - wanted[1]);
  // Also when package.json is older: a reverted release brings back the old number.
  return line < 0 ? `v${wanted.join(".")}` : `v${last[0]}.${last[1]}.${last[2] + 1}`;
}

export function releaseNotes({ version, previous, revision, changes, files, manifestSha256 }) {
  return [
    `All tests passed, and production served exactly these ${files} files when this release was recorded.`, "",
    `## Changes${previous ? ` since ${previous}` : ""}`, "", ...changes.map(change => `- ${change}`), "",
    "## Identity", "", `- Revision: ${revision}`, `- SHA-256 of \`manifest.json\`: \`${manifestSha256}\``, "",
    "## Verify or go back", "",
    `Check out \`${version}\`, run \`pnpm install --frozen-lockfile\` and \`VERCEL_ENV=production pnpm build:vercel\`, and compare \`release-output/manifest.json\` with the attached one. ` +
    "To roll back, follow `docs/development/INCIDENT_RUNBOOK.md`.", ""
  ].join("\n");
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  const lines = text => text.split("\n").filter(Boolean);
  if (git("rev-parse", "--is-shallow-repository") !== "false") throw new Error("Releases need the whole history and its tags");
  if (process.argv[2] === "known-good") {
    const before = /^--before=([A-Za-z0-9][\w./^~-]*)$/.exec(process.argv[3] ?? "")?.[1];
    if (process.argv.length > (before ? 4 : 3)) throw new Error("Usage: version.mjs known-good [--before=<revision>]");
    const [tag] = knownGood(lines(git("tag", ...(before ? ["--no-contains", before] : []))), lines(git("tag")));
    console.log(tag ?? firstKnownGood);
    process.exit();
  }
  const revision = git("rev-parse", "HEAD");
  const [existing] = releaseTags(lines(git("tag", "--points-at", "HEAD")));
  const tags = lines(git("tag"));
  const [previous] = releaseTags(tags);
  const version = existing ?? nextVersion(JSON.parse(await readFile(join(root, "package.json"), "utf8")).version, tags);
  const manifest = await readFile(join(root, "release-output/manifest.json"));
  // The first release has nothing to be compared with: only its own change is listed.
  const changes = lines(git("log", "--no-merges", "--format=%s", ...(previous ? [`${previous}..HEAD`] : ["-1"])));
  await writeFile(join(root, "release-output/release-notes.md"), releaseNotes({
    version, previous, revision, changes, files: JSON.parse(manifest).files.length,
    manifestSha256: createHash("sha256").update(manifest).digest("hex")
  }));
  await writeFile(join(root, "release-output/release.json"), `${JSON.stringify({ version, revision, previous: previous ?? null, recorded: !!existing }, null, 2)}\n`);
  console.log(existing ? `${existing} already records this revision.` : `Next release: ${version}${previous ? ` (after ${previous})` : ""}.`);
}
