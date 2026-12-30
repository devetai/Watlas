import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runPublicSmoke } from "./public-smoke.mjs";
import { publicCacheControl, staticHeaders } from "./static-headers.mjs";

const artifactScript = fileURLToPath(new URL("../release/artifact.mjs", import.meta.url));
const origin = "https://example.com";
const html = '<!doctype html><html lang="vi"><head><meta name="robots" content="noindex,nofollow"><script>const ready = true;</script></head><body>Fixture</body></html>';
const mime = {
  "index.html": "text/html; charset=utf-8",
  "en/index.html": "text/html; charset=utf-8",
  "404.html": "text/html",
  "vi/explore/index.html": "text/html; charset=utf-8",
  "vi/my-workflows/index.html": "text/html",
  "vi/data/catalog.json": "application/json",
  "vi/data/search/core.json": "application/json",
  "vi/data/execution/demo.json": "application/json; charset=utf-8",
  "robots.txt": "text/plain",
  "third-party-notices.txt": "text/plain",
  "sitemap.xml": "application/xml",
  "_astro/demo.abc123xy.js": "application/javascript; charset=utf-8",
  "_astro/demo.abc123xy.css": "text/css",
  "_astro/demo.abc123xy.woff2": "font/woff2"
};

async function fixture(more = {}) {
  const root = await mkdtemp(join(tmpdir(), "watlas-public-smoke-"));
  const files = new Map([
    ["index.html", html], ["404.html", html.replace("Fixture", "Missing")],
    ["vi/explore/index.html", html.replace("Fixture", "Explore")],
    ["vi/my-workflows/index.html", html.replace("Fixture", "Workflows")],
    ["vi/data/catalog.json", '{"workflows":{"id":["demo"]}}'],
    ["vi/data/search/core.json", '{"documentCount":1}'],
    ["vi/data/execution/demo.json", '{"id":"demo"}'],
    ["third-party-notices.txt", "Third-party software"],
    ["robots.txt", "User-agent: *\nDisallow: /\n"],
    ["sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n'],
    ["_astro/demo.abc123xy.js", "export const demo = true;"],
    ["_astro/demo.abc123xy.css", "body { margin: 0; }"],
    ["_astro/demo.abc123xy.woff2", "wOF2"], ...Object.entries(more)
  ]);
  const put = async (file, body) => {
    const path = join(root, "apps/web/dist", file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
  };
  const manifest = () => assert.equal(spawnSync(process.execPath, [artifactScript, "write"], {
    cwd: root, encoding: "utf8"
  }).status, 0);
  const calls = [];
  // Read-only synthetic response implementation. No network.
  const fetch = (url, init) => {
    assert.equal(url.origin, origin);
    assert.ok(["GET", "HEAD"].includes(init.method));
    assert.equal(init.redirect, "manual");
    assert.equal(init.credentials, "omit");
    assert.equal(init.cache, "no-store");
    assert.equal(init.headers, undefined);
    assert.ok(init.signal instanceof AbortSignal);
    assert.equal(init.signal.aborted, false);
    const path = url.pathname;
    calls.push([path, init.method]);
    const moved = { "/vi/": "/", "/vi": "/", "/vi/workflows/": "/vi/explore/", "/vi/workflows": "/vi/explore/" }[path];
    const redirect = moved || ["/vi/my-workflows", "/vi/explore", "/en"].includes(path);
    const file = path.endsWith("/") ? `${path.slice(1)}index.html` : path.slice(1);
    const name = files.has(file) ? file : "404.html";
    const html = !redirect && name.endsWith(".html") ? files.get(name) : undefined;
    return Promise.resolve(new Response(init.method === "HEAD" || redirect ? null : files.get(name), {
      status: redirect ? 308 : files.has(file) ? 200 : 404,
      headers: {
        ...staticHeaders(html),
        "Content-Type": mime[name],
        "Cache-Control": files.has(file) && file.startsWith("_astro/") ? "public, max-age=31536000, immutable" : "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        ...(redirect ? { Location: moved ?? `${path}/` } : {})
      }
    }));
  };
  try {
    for (const [file, body] of files) await put(file, body);
    return { root, put, manifest, fetch, calls };
  } catch (error) { await rm(root, { recursive: true, force: true }); throw error; }
}

test("only files named by their content may be kept by browsers", () => {
  for (const path of ["_astro/client.VZ68w18L.js", "_astro/_id_.lNjUr-6n.css", "_astro/newsreader-latin.B1c2D3e4.woff2"]) assert.equal(publicCacheControl(path), "public, max-age=31536000, immutable");
  for (const path of [undefined, "index.html", "404.html", "vi/data/catalog.json", "robots.txt", "_astro/client.js", "vi/_astro/client.VZ68w18L.js", "_astro/page.VZ68w18L.html"]) {
    assert.equal(publicCacheControl(path), "no-store", path);
  }
});

test("public smoke matches exact manifest bytes, MIME, anonymous security policy, routes and HEAD", async () => {
  const { root, manifest, fetch, calls } = await fixture();
  try {
    manifest();
    const result = await runPublicSmoke(root, origin, fetch);
    assert.deepEqual(result, { files: 13, pages: 4, requests: 36, indexing: false });
    assert.deepEqual(calls.filter(([, method]) => method === "HEAD"), [["/", "HEAD"], ["/vi/data/catalog.json", "HEAD"]]);
    assert.ok(calls.some(([path]) => path === "/vi/explore/index.html"));
    assert.ok(calls.some(([path]) => path === "/vi/explore/"));
    assert.ok(calls.some(([path]) => path === "/vi/explore"));
    assert.ok(calls.some(([path]) => path === "/en/"), "asks whether an unpublished language is really absent");
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("public smoke asks for no absent language when English is published", async () => {
  const { root, put, manifest, fetch, calls } = await fixture({ "en/index.html": html.replace('lang="vi"', 'lang="en"') });
  try {
    await put("en/index.html", html.replace('lang="vi"', 'lang="en"'));
    manifest();
    const { files, pages } = await runPublicSmoke(root, origin, fetch);
    assert.deepEqual([files, pages], [14, 5]);
    assert.ok(calls.some(([path]) => path === "/en/"));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("public smoke rejects non-HTTPS/noncanonical origins and invalid local artifacts before any request", async () => {
  const { root, put, manifest } = await fixture();
  const fetch = () => { assert.fail("unexpected network access"); };
  try {
    for (const invalid of [undefined, "http://example.com", "https://user@example.com", "https://example.com/path",
      "https://example.com:8443", "https://127.0.0.1", "https://example.com/?token=secret"]) {
      await assert.rejects(runPublicSmoke(root, invalid, fetch), /valid HTTPS|canonical HTTPS/);
    }
    await assert.rejects(runPublicSmoke(root, origin, fetch), /verified release manifest/);
    manifest();
    await put("index.html", "changed");
    await assert.rejects(runPublicSmoke(root, origin, fetch), /verified release manifest/);
    await put("index.html", html.replace("noindex,nofollow", "index,follow"));
    manifest();
    await assert.rejects(runPublicSmoke(root, origin, fetch), /noindex,nofollow/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("public smoke fails closed on wrong bytes, unsafe response policy, redirects and false 404", async () => {
  const { root, manifest, fetch } = await fixture();
  try {
    manifest();
    for (const [target, mutation, error] of [
      ["/", () => ({ body: "oversized".repeat(1000) }), /size/],
      ["/", () => ({ body: html.replace("Fixture", "Changed") }), /differs from manifest/],
      ["/", headers => { headers.delete("content-security-policy"); }, /Content-Security-Policy/],
      ["/", headers => { headers.set("cache-control", "public, max-age=600"); }, /Cache-Control/],
      ["/_astro/demo.abc123xy.js", headers => { headers.set("cache-control", "no-store"); }, /Cache-Control/],
      ["/_astro/missing.AAAAAAAA.js", headers => { headers.set("cache-control", "public, max-age=31536000, immutable"); }, /Cache-Control/],
      ["/", headers => { headers.set("x-robots-tag", "index"); }, /X-Robots-Tag/],
      ["/", headers => { headers.set("content-type", "text/plain"); }, /Content-Type/],
      ["/vi/explore", headers => { headers.set("location", "https://wrong.example/vi/explore/"); }, /unexpected Location/],
      ["/missing-route/", () => ({ status: 200 }), /GET \/missing-route/],
      ["/vi/data/execution/demo.json", () => ({ body: '{"id":"dome"}' }), /differs from manifest/],
      ["/vi/search-index.json", () => ({ status: 200 }), /GET \/vi\/search-index/]
    ]) {
      const badFetch = async (url, init) => {
        const response = await fetch(url, init);
        if (url.pathname !== target) return response;
        const headers = new Headers(response.headers);
        const change = mutation(headers) ?? {};
        const body = change.body ?? (response.body ? await response.text() : null);
        return new Response(body, { status: change.status ?? response.status, headers });
      };
      await assert.rejects(runPublicSmoke(root, origin, badFetch), error);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("public smoke scales file checks with bounded concurrency", async () => {
  const { root, manifest, fetch } = await fixture();
  let active = 0;
  let peak = 0;
  try {
    manifest();
    const measuredFetch = async (...args) => {
      active++;
      peak = Math.max(peak, active);
      try {
        await new Promise(resolve => setTimeout(resolve, 5));
        return await fetch(...args);
      } finally { active--; }
    };
    assert.deepEqual(await runPublicSmoke(root, origin, measuredFetch), { files: 13, pages: 4, requests: 36, indexing: false });
    assert.equal(peak, 3);
    assert.equal(active, 0);
  } finally { await rm(root, { recursive: true, force: true }); }
});
