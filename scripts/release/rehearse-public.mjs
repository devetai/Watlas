// Local-only rehearsal of the indexed site: build, contract, budgets, host output and the smoke
// test that would guard it, on synthetic example.com. Nothing is deployed or kept.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runPublicSmoke } from "../quality/public-smoke.mjs";
import { prepareVercelOutput } from "./vercel-output.mjs";
import { startEmulator } from "./vercel-emulator.mjs";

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
  const dist = join(temp, "apps/web/dist");
  run(["--import", "tsx", "packages/content-pipeline/src/cli.ts", "build"]);
  run([astroBin, "build", "--outDir", dist], web);
  run(["scripts/quality/check-release-artifacts.mjs", dist]);
  run([join(root, "scripts/release/artifact.mjs"), "write"], temp);
  Object.assign(process.env, { WATLAS_PUBLIC_INDEXING: env.WATLAS_PUBLIC_INDEXING, WATLAS_SITE_URL: env.WATLAS_SITE_URL });
  const packaged = join(temp, "vercel");
  mkdirSync(packaged);
  const { output, indexing } = await prepareVercelOutput(temp, packaged, "public-access");
  const host = await startEmulator();
  try {
    await host.activate(output);
    const result = await runPublicSmoke(temp, env.WATLAS_SITE_URL, (url, init) => fetch(new URL(url.pathname, host.origin), init));
    assert.ok(indexing && result.indexing, "The rehearsal must cover the indexed policy");
    const robots = async path => (await fetch(new URL(path, host.origin), { redirect: "manual" })).headers.get("x-robots-tag");
    assert.equal(await robots("/vi/workflows/rag-design/"), null);
    for (const path of ["/vi/my-workflows/", "/vi/data/catalog.json", "/missing/", "/vi/"]) assert.equal(await robots(path), "noindex", path);
  } finally { await host.close(); }
  console.log("Public metadata rehearsal PASS (synthetic example.com; no deployment).");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
