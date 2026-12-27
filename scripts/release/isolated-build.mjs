// Build a revision in its own temporary directory, away from this checkout.
// Shared by the reproducibility check and the rollback rehearsal. Never deploys.
import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const git = (...args) => execFileSync("git", ["-C", projectRoot, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** Full commit SHA of a ref that this repository really has. */
export function resolveRevision(ref) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._/^~-]*$/.test(ref)) throw new Error("Invalid revision");
  try { return git("rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`).trim(); }
  catch { throw new Error(`Unknown revision ${ref}. Run git fetch origin --tags; a shallow clone also needs --unshallow`); }
}

/** Write the sources of a commit, or of the current working tree when revision is null. */
export async function exportSources(target, revision) {
  await mkdir(target, { recursive: true });
  if (revision) {
    const archive = execFileSync("git", ["-C", projectRoot, "archive", "--format=tar", revision], { maxBuffer: 256 * 1024 * 1024 });
    execFileSync("tar", ["-x", "-C", target], { input: archive });
    return;
  }
  // Tracked and new files that are not ignored: what the next commit would hold.
  const names = git("ls-files", "-z", "--cached", "--others", "--exclude-standard").split("\0").filter(Boolean);
  const deleted = new Set(git("ls-files", "-z", "--deleted").split("\0"));
  for (const name of new Set(names)) {
    if (deleted.has(name)) continue;
    await mkdir(dirname(join(target, name)), { recursive: true });
    await cp(join(projectRoot, name), join(target, name));
  }
}

function pnpm(cwd, args, env) {
  const result = spawnSync("pnpm", args, { cwd, encoding: "utf8", timeout: 300_000, maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", WATLAS_PUBLIC_INDEXING: "", WATLAS_SITE_URL: "", VERCEL: "", VERCEL_ENV: "production", ...env } });
  if (result.error || result.status !== 0) {
    throw new Error(`pnpm ${args.join(" ")} failed: ${result.error?.message ?? `${result.stdout}\n${result.stderr}`.slice(-4000)}`);
  }
}

/** Locked install, then exactly the command that the hosting provider runs. */
export async function buildRelease(root, env = {}) {
  pnpm(root, ["install", "--frozen-lockfile", "--prefer-offline"], env);
  pnpm(root, ["build:vercel"], env);
  return JSON.parse(await readFile(join(root, "release-output/manifest.json"), "utf8"));
}

/** Paths whose presence or content differs between two manifests. */
export function manifestDifferences(left, right) {
  const index = manifest => new Map(manifest.files.map(file => [file.path, file.sha256]));
  const [a, b] = [index(left), index(right)];
  return [...new Set([...a.keys(), ...b.keys()])].filter(path => a.get(path) !== b.get(path)).sort();
}
