// Reports what still stands between a local content repository and its publication.
// It reads only, publishes nothing, and cannot approve anything: the decisions in
// publication.json belong to the owner. Usage: pnpm content:readiness <repository>
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { scanRepository } from "../quality/secret-scan.mjs";
import { mirrors, toPeer } from "./mirrors.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const questions = {
  contentLicense: "license of the texts", codeLicense: "license of code samples, prompts, schema and validator", contributionTerms: "terms for contributors",
  authorshipConfirmed: "confirmation of who wrote the texts and that they may be licensed", conductContact: "contact for the code of conduct", visibilityApproved: "approval to make the repository public"
};

/** Reasons not to publish, empty when nothing is left. */
export function blockers(repository, decisions) {
  const found = [];
  const read = path => existsSync(join(repository, path)) ? readFileSync(join(repository, path), "utf8") : undefined;
  const git = (...args) => execFileSync("git", ["-C", repository, ...args], { encoding: "utf8", maxBuffer: 64_000_000 });
  for (const [key, question] of Object.entries(questions)) if (typeof decisions[key] !== "string" || !decisions[key].trim()) found.push(`Owner decision: ${question} (${key})`);
  if (!existsSync(join(repository, "LICENSE"))) found.push("No LICENSE file");
  for (const path of ["README.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "docs/community/GOVERNANCE.md"]) {
    const text = read(path);
    if (text === undefined) found.push(`Missing ${path}`);
    else if (/chưa có giấy phép|chưa nhận|chưa được chọn|chưa có\*\* địa chỉ/i.test(text)) found.push(`${path} still says that a decision is pending`);
  }
  for (const { peer, local, substitutions } of mirrors) if (read(peer) !== toPeer(readFileSync(join(root, local), "utf8"), substitutions)) found.push(`${peer} differs from the platform`);
  if (git("status", "--porcelain").trim()) found.push("Uncommitted files");
  const pin = JSON.parse(readFileSync(join(root, "packages/content-pipeline/release.json"), "utf8"));
  try {
    const content = git("rev-parse", "HEAD:content").trim();
    if (git("rev-parse", `${pin.sourceRevision}:content`).trim() !== content) found.push("The content differs from the revision that the site uses");
  } catch { found.push("The revision that the site uses is not in this history: import again from here after publication"); }
  for (const { kind, path } of scanRepository(repository).findings) found.push(`${kind} in ${path}`);
  const people = new Set(git("log", "--all", "--format=%ae%n%ce").split("\n").filter(email => email && !/@users\.noreply\.github\.com$/.test(email)));
  if (people.size) found.push(`${people.size} personal email address(es) in the commit history`);
  return found;
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  try {
    if (!process.argv[2]) throw new Error("Usage: pnpm content:readiness <repository>");
    const found = blockers(resolve(process.argv[2]), JSON.parse(readFileSync(join(root, "packages/content-pipeline/publication.json"), "utf8")));
    console.log(found.length ? `NOT READY to publish, ${found.length} open:\n${found.map(item => `- ${item}`).join("\n")}` : "Every check passed. Publishing is still a manual step: docs/community/COMPANION_PUBLICATION.md");
    if (found.length) process.exitCode = 1;
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
