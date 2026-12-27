// Vercel Git build handoff. Emit only verified static output under the web
// project root; no provider access, upload, indexing, or secret handling.
import { mkdir, mkdtemp, rename, rm, lstat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readReleaseSettings } from "../../apps/web/src/release-site.ts";
import { prepareVercelOutput } from "./vercel-output.mjs";

// What is written here goes public at once. Only the committed policy may open it, and only in a
// build that the host itself calls production.
if (process.env.WATLAS_PUBLIC_INDEXING === "1") throw new Error("WATLAS_PUBLIC_INDEXING=1 must not reach a deployment");
if (readReleaseSettings(process.env).publicIndexing && process.env.VERCEL_ENV !== "production") {
  throw new Error("An indexed deployment needs VERCEL_ENV=production; expose the system environment variables in Vercel");
}
const root = fileURLToPath(new URL("../../", import.meta.url));
const parent = join(root, "apps/web/.vercel");
const output = join(parent, "output");
const fallback = join(root, "apps/web/.watlas-build-output-api-required");
const exists = async path => {
  try { await lstat(path); return true; }
  catch (error) { if (error.code === "ENOENT") return false; throw error; }
};
if (await exists(fallback)) throw new Error("Legacy static fallback must not exist");
if (await exists(output)) throw new Error("Vercel output already exists; use a clean build directory");
const scratch = await mkdtemp(join(root, "release-output/vercel-git-"));
try {
  const prepared = await prepareVercelOutput(root, scratch, "public-access");
  await mkdir(parent, { recursive: true });
  if (!(await lstat(parent)).isDirectory() || await exists(output)) throw new Error("Unsafe Vercel output target");
  await rename(prepared.output, output);
  console.log(`Vercel Build Output API ready: ${prepared.files} static files, ${prepared.routes} routes; ${prepared.indexing ? "INDEXED" : "noindex"}.`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
