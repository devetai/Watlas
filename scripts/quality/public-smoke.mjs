// Read-only production smoke for the committed indexing policy. Run against an explicitly approved
// HTTPS origin only; never deploy, authenticate, follow redirects or mutate state.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REDIRECTS } from "../../apps/web/src/redirects.ts";
import { createRobots, createSitemap, pageMetadata, readReleaseSettings, robotsHeader } from "../../apps/web/src/release-site.ts";
import { publicCacheControl, staticHeaders } from "./static-headers.mjs";

const artifactScript = fileURLToPath(new URL("../release/artifact.mjs", import.meta.url));
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const routeFor = path => path === "index.html" ? "/" : `/${path.replace(/\/index\.html$/, "/")}`;
const mimeTypes = {
  ".html": ["text/html"],
  ".js": ["text/javascript", "application/javascript"],
  ".css": ["text/css"],
  ".json": ["application/json"],
  ".xml": ["application/xml", "text/xml"],
  ".txt": ["text/plain"],
  ".png": ["image/png"],
  ".woff2": ["font/woff2"],
  ".svg": ["image/svg+xml"]
};

async function verifiedFiles(root, settings) {
  const manifestPath = join(root, "release-output/manifest.json");
  const before = await readFile(manifestPath).catch(() => null);
  const result = spawnSync(process.execPath, [artifactScript, "verify"], { cwd: root, encoding: "utf8" });
  if (!before || result.error || result.status !== 0 ||
      !before.equals(await readFile(manifestPath))) throw new Error("Public smoke requires an exact, verified release manifest");

  // Snapshot the locally verified bytes before contacting the host, so a later
  // local build cannot change the expected per-file CSP or response inventory.
  const files = new Map();
  for (const file of JSON.parse(before).files) {
    const bytes = await readFile(join(root, "apps/web/dist", file.path));
    assert.equal(bytes.length, file.size, `Local artifact changed: ${file.path}`);
    assert.equal(sha256(bytes), file.sha256, `Local artifact changed: ${file.path}`);
    if (file.path.endsWith(".html")) {
      const head = bytes.toString("utf8").match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? "";
      const { robots, canonical } = pageMetadata(settings, file.path === "404.html" ? "/404/" : `/${file.path.replace(/index\.html$/, "")}`);
      assert.deepEqual(head.match(/<meta name="robots" content="[^"]+"/g),
        [`<meta name="robots" content="${robots}"`], `${file.path}: expected exactly one ${robots} meta tag`);
      assert.deepEqual([...head.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map(match => match[1]), canonical ? [canonical] : [], `${file.path}: unexpected canonical link`);
    }
    files.set(file.path, { ...file, bytes });
  }
  assert.ok(files.has("404.html"), "Missing release 404 fixture");
  assert.equal(files.get("robots.txt")?.bytes.toString(), createRobots(settings), "Unexpected indexing policy in robots.txt");
  const pages = [...files.keys()].filter(path => path.endsWith(".html") && path !== "404.html").map(path => `/${path.replace(/index\.html$/, "")}`);
  assert.equal(files.get("sitemap.xml")?.bytes.toString(), createSitemap(settings, pages), "Unexpected sitemap");
  return files;
}

function assertPolicy(settings, response, path, html, file) {
  const headers = { ...staticHeaders(html), "Cache-Control": publicCacheControl(file?.path), "X-Robots-Tag": robotsHeader(settings, file?.path) };
  for (const [name, value] of Object.entries(headers)) assert.equal(response.headers.get(name), value, `${path}: ${name}`);
}

function assertMime(response, path, file) {
  const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  assert.ok(mimeTypes[extname(file.path)]?.includes(type), `${path}: invalid Content-Type`);
}

async function readExactBody(response, file, path) {
  assert.ok(response.body, `${path}: empty response body`);
  const reader = response.body.getReader();
  const hash = createHash("sha256");
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      assert.ok(size <= file.size, `${path}: response exceeds expected artifact size`);
      hash.update(value);
    }
  } finally { reader.releaseLock(); }
  assert.equal(size, file.size, `${path}: response byte size differs from manifest`);
  assert.equal(hash.digest("hex"), file.sha256, `${path}: response differs from manifest`);
}

/** The supplied fetch implementation is for deterministic tests; the CLI uses
 * native fetch with its normal HTTPS certificate validation. GET/HEAD only. */
export async function runPublicSmoke(root, approvedOrigin, fetchImpl = globalThis.fetch) {
  const { origin } = readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "1", WATLAS_SITE_URL: approvedOrigin });
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") throw new Error("Refusing smoke with disabled TLS validation");
  const settings = readReleaseSettings(process.env);
  if (settings.publicIndexing) assert.equal(settings.origin, origin, "The release names another origin");
  const files = await verifiedFiles(root, settings);
  const overall = AbortSignal.timeout(120_000);
  let requests = 0;
  const probe = async (path, method, check) => {
    const response = await fetchImpl(new URL(path, origin), {
      method, redirect: "manual", credentials: "omit", cache: "no-store",
      signal: AbortSignal.any([overall, AbortSignal.timeout(10_000)])
    });
    requests++;
    try { await check(response); }
    finally { await response.body?.cancel().catch(() => {}); }
  };
  const verify = (path, file, method = "GET", status = 200) => probe(path, method, async response => {
    assert.equal(response.status, status, `${method} ${path}`);
    assertPolicy(settings, response, path, file.path.endsWith(".html") ? file.bytes.toString("utf8") : undefined, file);
    assertMime(response, path, file);
    if (method === "GET") await readExactBody(response, file, path);
    else assert.equal(response.body, null, `${path}: unexpected HEAD body`);
  });

  const assertRedirect = (response, path, target) => {
    assert.equal(response.status, 308, path);
    const location = response.headers.get("location");
    assert.ok(location && new URL(location, origin).href === `${origin}${target}`, `${path}: unexpected Location`);
    assertPolicy(settings, response, path);
  };
  const pages = [...files.values()].filter(file => file.path.endsWith(".html")).length;
  const verifyFile = async file => {
    // Cover canonical routes and direct aliases: access and headers must agree
    // rather than depending on one URL spelling.
    for (const path of new Set([routeFor(file.path), `/${file.path}`])) await verify(path, file);
    if (file.path.endsWith("/index.html")) {
      const canonical = routeFor(file.path);
      const path = canonical.slice(0, -1);
      await probe(path, "GET", response => {
        assertRedirect(response, path, canonical);
      });
    }
  };
  for (const [from, to] of Object.entries(REDIRECTS)) {
    for (const path of [from, from.slice(0, -1)]) await probe(path, "GET", response => assertRedirect(response, path, to));
  }
  // At most three concurrent requests. Keep the existing wall-clock timeout
  // and per-request timeout while scaling with the published corpus. Settle
  // each batch before reporting failure; do not start additional batches.
  const inventory = [...files.values()];
  for (let index = 0; index < inventory.length; index += 3) {
    const batch = await Promise.allSettled(inventory.slice(index, index + 3).map(verifyFile));
    const failure = batch.find(result => result.status === "rejected");
    if (failure) throw failure.reason;
  }
  const notFound = files.get("404.html");
  // A missing asset must not be remembered: the next release may bring it back.
  for (const path of ["/missing-route/", "/_astro/missing.AAAAAAAA.js", "/release-output/manifest.json", "/.git/config", "/package.json", "/config.json", "/static/index.html",
    "/vi/search-index.json", "/vi/data/", "/vi/data/search/terms-999.json"]) {
    await verify(path, notFound, "GET", 404);
  }
  await verify("/", files.get("index.html"), "HEAD");
  await verify("/vi/data/catalog.json", files.get("vi/data/catalog.json"), "HEAD");
  // A language without reviewed content has no address at all, and English never had a workflow list to redirect.
  if (!files.has("en/index.html")) await verify("/en/", notFound, "GET", 404);
  await verify("/en/workflows/", notFound, "GET", 404);

  return { files: files.size, pages, requests, indexing: settings.publicIndexing };
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error("Usage: node scripts/quality/public-smoke.mjs https://approved-origin");
  const result = await runPublicSmoke(process.cwd(), process.argv[2]);
  console.log(`Public ${result.indexing ? "INDEXED" : "noindex"} smoke PASS (${result.files} exact files, ${result.pages} HTML pages, ${result.requests} anonymous read-only requests; response headers, routes and metadata)`);
}
