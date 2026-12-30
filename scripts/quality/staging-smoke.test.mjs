import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runStagingSmoke } from "./staging-smoke.mjs";

const manifestScript = fileURLToPath(new URL("../release/artifact.mjs", import.meta.url));
const privateHtml = '<!doctype html><html lang="vi"><head><meta name="robots" content="noindex,nofollow"><script>const ready = true;</script></head><body>Fixture</body></html>';

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "watlas-staging-test-"));
  const put = async (name, body) => {
    const path = join(root, "apps/web/dist", name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
  };
  const manifest = () => assert.equal(spawnSync(process.execPath, [manifestScript, "write"], {
    cwd: root, encoding: "utf8"
  }).status, 0);
  try {
    for (const name of ["index.html", "404.html", "vi/explore/index.html", "vi/my-workflows/index.html"]) await put(name, privateHtml);
    await put("vi/data/catalog.json", '{"workflows":{"id":["demo"]}}');
    await put("vi/data/search/core.json", '{"documentCount":1}');
    await put("vi/data/execution/demo.json", '{"id":"demo"}');
    await put("third-party-notices.txt", "Third-party software");
    await put("robots.txt", "User-agent: *\nDisallow: /\n");
    await put("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n');
    await put("_astro/demo.abc123xy.js", "export const demo = true;");
    await put("_astro/demo.abc123xy.css", "body { margin: 0; }");
    await put("_astro/demo.abc123xy.woff2", "wOF2");
    return { root, put, manifest };
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}

test("private staging probes actual TLS, auth, headers and exact artifact bytes", async () => {
  const { root, manifest } = await fixture();
  try {
    manifest();
    assert.deepEqual(await runStagingSmoke(root), { files: 13, pages: 4 });
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("staging rejects unverified, changed and extra artifacts", async () => {
  const { root, put, manifest } = await fixture();
  try {
    await assert.rejects(runStagingSmoke(root), /exact, verified release manifest/);
    manifest();
    await put("index.html", "tampered");
    await assert.rejects(runStagingSmoke(root), /exact, verified release manifest/);
    await put("index.html", privateHtml);
    await put("secret.txt", "must not serve");
    await assert.rejects(runStagingSmoke(root), /exact, verified release manifest/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("staging rejects a verified release whose catalog or search data is empty", async () => {
  for (const [path, body] of [["vi/data/catalog.json", '{"workflows":{"id":[]}}'], ["vi/data/search/core.json", '{"documentCount":0}']]) {
    const { root, put, manifest } = await fixture();
    try {
      await put(path, body);
      manifest();
      await assert.rejects(runStagingSmoke(root), { name: "AssertionError" });
    } finally { await rm(root, { recursive: true, force: true }); }
  }
});

test("staging rejects even an intact manifest of an indexing-enabled release", async () => {
  const { root, put, manifest } = await fixture();
  try {
    await put("index.html", privateHtml.replace("noindex,nofollow", "index,follow"));
    manifest();
    await assert.rejects(runStagingSmoke(root), /noindex,nofollow/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
