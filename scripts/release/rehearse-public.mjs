// Local-only public metadata rehearsal. Never creates a deployable provider
// package or uses real production settings; the isolated dist is discarded.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const web = join(root, "apps/web");
const outputRoot = join(root, "release-output");
const requireWeb = createRequire(join(web, "package.json"));
const astroPackage = requireWeb.resolve("astro/package.json");
const astroBin = join(dirname(astroPackage), JSON.parse(readFileSync(astroPackage, "utf8")).bin.astro);
const env = {
  ...process.env,
  ASTRO_TELEMETRY_DISABLED: "1",
  WATLAS_PUBLIC_INDEXING: "1",
  WATLAS_SITE_URL: "https://example.com"
};

function run(args, cwd = root) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Public metadata rehearsal failed");
}

mkdirSync(outputRoot, { recursive: true });
const temp = mkdtempSync(join(outputRoot, "public-rehearsal-"));
try {
  const dist = join(temp, "dist");
  run(["--import", "tsx", "packages/content-pipeline/src/cli.ts", "build"]);
  run([astroBin, "build", "--outDir", dist], web);
  run(["scripts/quality/check-release-artifacts.mjs", dist]);
  console.log("Public metadata rehearsal PASS (synthetic example.com; no deployment).");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
