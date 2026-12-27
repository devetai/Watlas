// Prepare a static-only Vercel Build Output API v3 directory. Both the default
// private profile and explicit public-access profile require a noindex artifact.
// No deploy, provider access change, credentials or Git integration is performed.
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { publicCacheControl, staticHeaders } from "../quality/static-headers.mjs";

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const artifact = fileURLToPath(new URL("./artifact.mjs", import.meta.url));
const budget = fileURLToPath(new URL("../quality/check-release-artifacts.mjs", import.meta.url));
const privateEnv = { ...process.env, WATLAS_PUBLIC_INDEXING: "0", WATLAS_SITE_URL: "" };
const methods = ["GET", "HEAD"];
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cachePolicy = new Map([
  ["private", () => "private, no-store"],
  ["public-access", publicCacheControl]
]);
function validateMode(mode) {
  if (!cachePolicy.has(mode)) throw new Error("Unknown Vercel output mode: expected private or public-access");
  return mode;
}
const headersFor = (html, mode, path) => ({
  ...staticHeaders(html),
  "Cache-Control": cachePolicy.get(mode)(path),
  "X-Robots-Tag": "noindex, nofollow"
});

function run(script, args, root) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root, env: privateEnv, encoding: "utf8"
  });
  if (result.status !== 0) throw new Error(`Release verification failed: ${result.stderr || result.stdout || result.error}`);
}

export async function buildVercelConfig(dist, files, mode = "private") {
  validateMode(mode);
  const routes = [];
  for (const { path } of files) {
    const dest = `/${path}`;
    const html = path.endsWith(".html") ? await readFile(join(dist, path), "utf8") : undefined;
    const aliases = [dest];
    if (path === "index.html") aliases.push("/");
    else if (path.endsWith("/index.html")) {
      const directory = dest.slice(0, -"index.html".length);
      aliases.push(directory);
      routes.push({
        src: `^${escapeRegex(directory.slice(0, -1))}$`, caseSensitive: true,
        methods, status: 308, headers: { ...headersFor(undefined, mode), Location: directory }
      });
    }
    routes.push({
      src: `^(?:${aliases.map(escapeRegex).join("|")})$`, caseSensitive: true,
      methods, dest, headers: headersFor(html, mode, path)
    });
  }
  const errorHtml = await readFile(join(dist, "404.html"), "utf8");
  routes.push({ src: "^/.*$", methods, status: 404, dest: "/404.html", headers: headersFor(errorHtml, mode) });
  routes.push({ src: "^/.*$", status: 405, headers: { ...headersFor(undefined, mode), Allow: "GET, HEAD" } });
  return { version: 3, routes };
}

// root has the exact artifact.mjs layout; target must be a newly created, empty
// packaging directory. Copy only manifest-verified static files, never the repo.
export async function prepareVercelOutput(root, target, mode = "private") {
  validateMode(mode);
  const dist = resolve(root, "apps/web/dist");
  const manifestBytes = await readFile(resolve(root, "release-output/manifest.json"));
  run(artifact, ["verify"], root);
  run(budget, [dist], root);
  if ((await readdir(target)).length) throw new Error("Vercel output target must be empty");
  const manifest = JSON.parse(manifestBytes.toString("utf8"));
  const output = join(target, ".vercel/output");
  await mkdir(output, { recursive: true });
  await cp(dist, join(output, "static"), { recursive: true, errorOnExist: true, force: false });
  // Recheck the exact copied bytes against the reviewed inventory, not a newly
  // generated manifest. The manifest stays outside the Vercel output.
  const verifyRoot = await mkdtemp(join(target, "verify-"));
  try {
    await mkdir(join(verifyRoot, "apps/web"), { recursive: true });
    await mkdir(join(verifyRoot, "release-output"), { recursive: true });
    await cp(join(output, "static"), join(verifyRoot, "apps/web/dist"), { recursive: true });
    await writeFile(join(verifyRoot, "release-output/manifest.json"), manifestBytes, { flag: "wx" });
    run(artifact, ["verify"], verifyRoot);
    run(budget, [join(verifyRoot, "apps/web/dist")], verifyRoot);
  } finally {
    await rm(verifyRoot, { recursive: true, force: true });
  }
  const config = await buildVercelConfig(join(output, "static"), manifest.files, mode);
  await writeFile(join(output, "config.json"), `${JSON.stringify(config, null, 2)}\n`, { flag: "wx" });
  return { output, files: manifest.files.length, routes: config.routes.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !args[0].startsWith("--mode="))) {
    throw new Error("Usage: node scripts/release/vercel-output.mjs [--mode=private|--mode=public-access]");
  }
  const mode = validateMode(args[0]?.slice("--mode=".length) ?? "private");
  const target = await mkdtemp(join(projectRoot, `release-output/vercel-${mode}-`));
  try {
    const result = await prepareVercelOutput(projectRoot, target, mode);
    console.log(`Prepared ${mode}, noindex static Vercel output (NOT deployed): ${result.files} files, ${result.routes} routes at ${result.output}`);
  } catch (error) {
    await rm(target, { recursive: true, force: true });
    throw error;
  }
}
