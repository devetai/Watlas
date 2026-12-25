// Assemble only the verified site and private release metadata in a fresh
// directory outside the checkout. No source, logs or credentials enter it.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";

const env = process.env;
const shaPattern = /^[a-f0-9]{40}$/;
const intPattern = /^[1-9][0-9]*$/;
const sourceRoot = resolve(".");
const requiredPath = "release-output/manifest.json";
if (!isAbsolute(env.RUNNER_TEMP ?? "") ||
    !/^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(env.GITHUB_REPOSITORY ?? "") ||
    !shaPattern.test(env.GITHUB_SHA ?? "") ||
    ![env.GITHUB_RUN_ID, env.GITHUB_RUN_ATTEMPT, env.QUALITY_RUN_ID, env.QUALITY_RUN_ATTEMPT]
      .every(value => intPattern.test(value ?? ""))) throw new Error("Missing or malformed candidate provenance");
if (env.WATLAS_PUBLIC_INDEXING !== "0" || env.WATLAS_SITE_URL) throw new Error("Candidate must use private preview policy");
const pkg = JSON.parse(await readFile("package.json", "utf8"));
if (!env.PNPM_VERSION || pkg.packageManager !== `pnpm@${env.PNPM_VERSION}`) throw new Error("Expected pinned pnpm version");
const candidate = join(env.RUNNER_TEMP, "watlas-candidate");
const verifyScript = join(sourceRoot, "scripts/release/artifact.mjs");
const verify = cwd => execFileSync(process.execPath, [verifyScript, "verify"], { cwd, stdio: "inherit" });

verify(sourceRoot);
// Non-recursive mkdir rejects a pre-existing candidate, including symlinks.
await mkdir(candidate, { mode: 0o700 });
await mkdir(join(candidate, "apps/web"), { recursive: true });
await mkdir(join(candidate, "release-output"));
await cp("apps/web/dist", join(candidate, "apps/web/dist"), { recursive: true, errorOnExist: true, force: false });
await cp(requiredPath, join(candidate, requiredPath), { errorOnExist: true, force: false });
verify(candidate);
// Independently check private indexing/route policy and budgets on copied bytes.
execFileSync(process.execPath, [join(sourceRoot, "scripts/quality/check-release-artifacts.mjs"),
  join(candidate, "apps/web/dist")], { cwd: sourceRoot, stdio: "inherit" });
const { sourceRevision } = JSON.parse(await readFile("generated/catalog.json", "utf8"));
if (!shaPattern.test(sourceRevision ?? "")) throw new Error("Invalid content revision");
const manifestSha = createHash("sha256").update(await readFile(join(candidate, requiredPath))).digest("hex");
await writeFile(join(candidate, "release-output/provenance.json"), `${JSON.stringify({
  format: 1, policy: "private-preview", repository: env.GITHUB_REPOSITORY,
  source_commit: env.GITHUB_SHA, content_revision: sourceRevision,
  candidate_run_id: env.GITHUB_RUN_ID, candidate_run_attempt: env.GITHUB_RUN_ATTEMPT,
  quality_run_id: env.QUALITY_RUN_ID, quality_run_attempt: env.QUALITY_RUN_ATTEMPT,
  manifest_sha256: manifestSha, node: process.version, pnpm: env.PNPM_VERSION
}, null, 2)}\n`, { flag: "wx" });
console.log("Verified private candidate assembled; public deployment not enabled.");
