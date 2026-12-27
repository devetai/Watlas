// Checks of the parts that stay noindex whatever release-policy.json says: private candidate,
// private host output, staging. They need a noindex build, so an indexed site is built closed for
// them and then built again as it was. The indexed host output has its own rehearsal.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readReleaseSettings } from "../../apps/web/src/release-site.ts";

const cwd = fileURLToPath(new URL("../../", import.meta.url));
const closed = { ...process.env, WATLAS_PUBLIC_INDEXING: "0", WATLAS_SITE_URL: "" };
function run(command, args, env) {
  const result = spawnSync(command, args, { cwd, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Failed: ${command} ${args.join(" ")}`);
}
const build = env => { run("pnpm", ["build"], env); run("pnpm", ["release:manifest"], env); };

const { publicIndexing } = readReleaseSettings(process.env);
if (publicIndexing) build(closed);
try {
  run(process.execPath, ["--test", "scripts/release/candidate-gate.test.mjs", "scripts/release/candidate-package.test.mjs",
    "scripts/release/vercel-output.test.mjs", "scripts/quality/staging-smoke.test.mjs", "scripts/quality/public-smoke.test.mjs"], closed);
  run("pnpm", ["staging:smoke"], closed);
} finally { if (publicIndexing) build(process.env); }
