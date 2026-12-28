// Reports what still stands between a local content repository and its publication.
// It reads only, publishes nothing, and cannot approve anything: the decisions in
// publication.json belong to the owner. Usage: pnpm content:readiness <repository>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { scanRepository } from "../quality/secret-scan.mjs";
import { mirrors, toPeer } from "./mirrors.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const questions = {
  contentLicense: "license of the texts", codeLicense: "license of code samples, prompts, schema and validator", platformLicense: "whether the platform code stays reserved or gets a license", contributionTerms: "terms for contributors",
  authorshipConfirmed: "confirmation of who wrote the texts and that they may be licensed", conductContact: "contact for the code of conduct", visibilityApproved: "approval to make the repository public"
};

const approvals = ["authorshipConfirmed", "visibilityApproved"];
/** Sentences about the time before the decisions. They are false afterwards. */
const pending = /chưa có giấy phép|chưa nhận|chưa được chọn|chưa có\*\* địa chỉ|chưa công khai/i;

const licenses = ["LICENSES/CC-BY-SA-4.0.txt", "LICENSES/MIT-0.txt", "LICENSES/MIT.txt"];

/** Reasons not to publish, empty when nothing is left. */
export function blockers(repository, decisions) {
  const found = [];
  const read = path => existsSync(join(repository, path)) ? readFileSync(join(repository, path), "utf8") : undefined;
  const git = (...args) => execFileSync("git", ["-C", repository, ...args], { encoding: "utf8", maxBuffer: 64_000_000 });
  for (const [key, question] of Object.entries(questions)) {
    const answer = typeof decisions[key] === "string" ? decisions[key].trim() : "";
    // Two of them are a yes or a no. Only "approved ..." is a yes.
    if (!answer || approvals.includes(key) && !/^approved\b/i.test(answer)) found.push(`Owner decision: ${question} (${key})`);
  }
  for (const path of ["LICENSE", "DCO"]) if (read(path) !== readFileSync(join(root, "companion", path), "utf8")) found.push(`${path} is not the approved text`);
  for (const path of licenses) if (read(path) !== readFileSync(join(root, path), "utf8")) found.push(`${path} is not the approved text`);
  const tracked = git("ls-files", "-z").split("\0").filter(Boolean);
  if (!tracked.length) return [...found, "Nothing is committed"];
  for (const path of ["README.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "docs/community/GOVERNANCE.md"]) if (!tracked.includes(path)) found.push(`Missing ${path}`);
  for (const path of tracked.filter(path => /\.(?:md|yml)$/.test(path) && !path.startsWith("content/"))) {
    if (pending.test((read(path) ?? "").replace(/\s+/g, " "))) found.push(`${path} still says that a decision is pending`);
  }
  for (const { peer, local, substitutions } of mirrors) if (read(peer) !== toPeer(readFileSync(join(root, local), "utf8"), substitutions)) found.push(`${peer} differs from the platform`);
  if (git("status", "--porcelain").trim()) found.push("Uncommitted files");
  const pin = JSON.parse(readFileSync(join(root, "packages/content-pipeline/release.json"), "utf8"));
  // By content, not by commit: a repository with a fresh history holds the same texts.
  const texts = tracked.filter(path => path.startsWith("content/"));
  const same = path => createHash("sha256").update(readFileSync(join(repository, path))).digest("hex") === pin.files[path.slice("content/".length)];
  if (texts.length !== Object.keys(pin.files).length || !texts.every(same)) found.push("The content differs from what the site publishes: import it first");
  for (const { kind, path } of scanRepository(repository).findings) found.push(`${kind} in ${path}`);
  const people = new Set(git("log", "--all", "--format=%ae%n%ce").split("\n").filter(email => email && !/@users\.noreply\.github\.com$|^noreply@github\.com$/.test(email)));
  if (people.size) found.push(`${people.size} personal email address(es) in the commit history`);
  return found;
}

/** Names that become public with the history. Nobody can judge them but their owners. */
export const publicNames = repository => [...new Set(execFileSync("git", ["-C", repository, "log", "--all", "--format=%an%n%cn"], { encoding: "utf8", maxBuffer: 64_000_000 }).split("\n").filter(Boolean))];

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  try {
    if (!process.argv[2]) throw new Error("Usage: pnpm content:readiness <repository>");
    const names = publicNames(resolve(process.argv[2]));
    console.log(`Names in the history that would become public: ${names.join(", ")}`);
    const found = blockers(resolve(process.argv[2]), JSON.parse(readFileSync(join(root, "packages/content-pipeline/publication.json"), "utf8")));
    console.log(found.length ? `NOT READY to publish, ${found.length} open:\n${found.map(item => `- ${item}`).join("\n")}` : "Every check passed. Publishing is still a manual step: docs/community/COMPANION_PUBLICATION.md");
    if (found.length) process.exitCode = 1;
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
