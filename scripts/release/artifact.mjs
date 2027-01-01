// Run only against the built static site. Never publish the repository or manifest.
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

const dist = resolve("apps/web/dist");
const manifestPath = resolve("release-output/manifest.json");
const staticFiles = new Set(["index.html", "404.html", "robots.txt", "sitemap.xml", "third-party-notices.txt", "en/index.html",
  ...["vi", "en"].flatMap(locale => ["data/catalog.json", "data/search/core.json", "about/index.html", "explore/index.html", "collections/index.html",
    "guides/index.html", "my-workflows/index.html"].map(path => `${locale}/${path}`))]);
// Synthetic scale-lab workflows never enter a manifest. Which data files must
// exist is checked against the catalog in check-release-artifacts.mjs.
const allowed = (name) => !name.includes("lab-workflow-") && (staticFiles.has(name) ||
  /^(?:vi|en)\/(?:workflows|collections|guides|explore)\/[a-z0-9-]+\/index\.html$/.test(name) ||
  /^(?:vi|en)\/explore\/(?:[a-z0-9-]+\/)?page\/(?:[2-9]|[1-9][0-9]{1,2})\/index\.html$/.test(name) ||
  /^(?:vi|en)\/data\/search\/terms-(?:0|[1-9][0-9]{0,2})\.json$/.test(name) ||
  /^vi\/data\/execution\/[a-z][a-z0-9-]{0,63}\.json$/.test(name) ||
  /^social\/(?:watlas|ai|development|content-creation)\.png$/.test(name) ||
  /^_astro\/[A-Za-z0-9._-]+\.[A-Za-z0-9_-]{8,}\.(?:js|css|woff2)$/.test(name) ||
  // The pointers and the icon; no other picture without a decision.
  /^_astro\/(?:needle|line|here|closed|icon)\.[A-Za-z0-9_-]{8,}\.svg$/.test(name));
const files = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const name = relative(dist, path).split(sep).join("/");
    if (entry.name.startsWith(".") || entry.isSymbolicLink()) throw new Error(`Unexpected artifact: ${name}`);
    if (entry.isDirectory()) await walk(path);
    else {
      if (!entry.isFile() || !allowed(name) || (await lstat(path)).nlink !== 1) throw new Error(`Unexpected artifact: ${name}`);
      const bytes = await readFile(path);
      files.push({ path: name, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
    }
  }
}
if (!(await lstat(dist)).isDirectory()) throw new Error("Artifact root must be a real directory");
await walk(dist);
files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
for (const required of ["index.html", "third-party-notices.txt", "vi/data/catalog.json", "vi/data/search/core.json", "vi/explore/index.html", "vi/my-workflows/index.html"]) {
  if (!files.some((file) => file.path === required)) throw new Error(`Missing release artifact: ${required}`);
}
const inventory = `${JSON.stringify({ format: 1, files }, null, 2)}\n`;
if (process.argv[2] === "write") {
  await mkdir(resolve("release-output"), { recursive: true });
  await writeFile(manifestPath, inventory);
} else if (process.argv[2] === "verify") {
  if (await readFile(manifestPath, "utf8") !== inventory) throw new Error("Release artifact differs from manifest");
} else throw new Error("Usage: node scripts/release/artifact.mjs write|verify");
console.log(`Release artifact ${process.argv[2]} passed: ${files.length} files, ${files.reduce((n, f) => n + f.size, 0)} bytes.`);
