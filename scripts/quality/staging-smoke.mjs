// Local provider-neutral rehearsal only. Never expose this test server or its
// ephemeral Basic credential/certificate to the internet or a release artifact.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { createServer, request } from "node:https";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createStaticHandler } from "./static-handler.mjs";
import { staticHeaders } from "./static-headers.mjs";

const artifactScript = fileURLToPath(new URL("../release/artifact.mjs", import.meta.url));
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Vary": "Authorization",
  "X-Robots-Tag": "noindex, nofollow"
};
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml; charset=utf-8", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8"
};

function verifyInventory(cwd) {
  const result = spawnSync(process.execPath, [artifactScript, "verify"], { cwd, encoding: "utf8" });
  if (result.error || result.status !== 0) throw new Error("Staging requires an exact, verified release manifest");
}

function createCertificate(dir) {
  const keyPath = join(dir, "demo-key.pem");
  const certPath = join(dir, "demo-cert.pem");
  const result = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-sha256",
    "-nodes", "-days", "1", "-subj", "/CN=127.0.0.1", "-addext", "subjectAltName=IP:127.0.0.1",
    "-keyout", keyPath, "-out", certPath], { stdio: "ignore", timeout: 30_000 });
  if (result.error || result.status !== 0) throw new Error("OpenSSL is required for the ephemeral HTTPS staging rehearsal");
  return Promise.all([readFile(keyPath), readFile(certPath)]);
}

function probe(port, path, { cert, auth, method = "GET", host, servername, client = request } = {}) {
  return new Promise((resolve, reject) => {
    const headers = { ...(auth ? { Authorization: auth } : {}), ...(host ? { Host: host } : {}) };
    const req = client({ hostname: "127.0.0.1", port, path, method, headers, agent: false,
      ...(client === request ? { ca: cert, rejectUnauthorized: true, servername: servername ?? "", minVersion: "TLSv1.2" } : {}) },
    response => {
      const chunks = [];
      const socket = response.socket;
      const protocol = socket.getProtocol?.();
      const authorized = socket.authorized;
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers,
        body: Buffer.concat(chunks), protocol, authorized }));
      response.on("error", reject);
    });
    req.setTimeout(10_000, () => req.destroy(new Error("Staging probe timed out")));
    req.on("error", reject);
    req.end();
  });
}

function assertPolicy(result, html) {
  assert.equal(result.authorized, true, "TLS certificate must be validated");
  assert.ok(["TLSv1.2", "TLSv1.3"].includes(result.protocol), "TLS 1.2 or higher required");
  for (const [name, value] of Object.entries({ ...staticHeaders(html), ...privateHeaders })) {
    assert.equal(result.headers[name.toLowerCase()], value, `Unexpected response header: ${name}`);
  }
  const csp = result.headers["content-security-policy"];
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-(?:inline|eval)'/);
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /(?:^|; )font-src 'self'(?:;|$)/);
  assert.match(csp, /(?:^|; )img-src 'self'(?:;|$)/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /script-src-attr 'none'/);
  assert.equal(result.headers["x-content-type-options"], "nosniff");
  assert.equal(result.headers["x-frame-options"], "DENY");
  // No HSTS on this unapproved loopback origin; real origin/provider remains a separate gate.
  assert.equal(result.headers["strict-transport-security"], undefined);
}

function assertPrivateHtml(html) {
  assert.match(html, /<meta name="robots" content="noindex,nofollow"/);
  assert.doesNotMatch(html, /<link rel="canonical"/);
}

function routeFor(path) {
  return path === "index.html" ? "/" : `/${path.replace(/\/index\.html$/, "/")}`;
}

export async function runStagingSmoke(root = process.cwd()) {
  // A verified source, then an independent copy of the exact same inventory
  // avoids serving the repository or overwriting a previous reviewed manifest.
  verifyInventory(root);
  const temp = await mkdtemp(join(tmpdir(), "watlas-staging-"));
  let server;
  try {
    const dist = join(temp, "apps/web/dist");
    await mkdir(join(temp, "apps/web"), { recursive: true });
    await mkdir(join(temp, "release-output"));
    const manifestBytes = await readFile(join(root, "release-output/manifest.json"));
    await writeFile(join(temp, "release-output/manifest.json"), manifestBytes);
    await cp(join(root, "apps/web/dist"), dist, { recursive: true, force: false, errorOnExist: true });
    verifyInventory(temp);
    const manifest = JSON.parse(manifestBytes);

    const [key, cert] = await createCertificate(temp);
    const auth = `Basic ${Buffer.from(`watlas:${randomBytes(32).toString("hex")}`).toString("base64")}`;
    const expectedAuth = Buffer.from(auth);
    const serve = await createStaticHandler(dist, privateHeaders);
    server = createServer({ key, cert, minVersion: "TLSv1.2" }, (req, res) => {
      const headers = { ...staticHeaders(), ...privateHeaders };
      // Authenticate before reading a URL, choosing a path, or serving an asset.
      const provided = Buffer.from(req.headers.authorization ?? "");
      if (provided.length !== expectedAuth.length || !timingSafeEqual(provided, expectedAuth)) {
        res.writeHead(401, { ...headers, "WWW-Authenticate": 'Basic realm="Watlas rehearsal", charset="UTF-8"' }).end();
        return;
      }
      if (req.headers.host !== `127.0.0.1:${server.address().port}`) {
        res.writeHead(421, headers).end();
        return;
      }
      void serve(req, res);
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      // Do not make this host, port or bind address configurable.
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.equal(address.address, "127.0.0.1");
    const port = address.port;
    // Do not disable verification even for the negative checks.
    await assert.rejects(probe(port, "/"), error => error.code === "DEPTH_ZERO_SELF_SIGNED_CERT");
    await assert.rejects(probe(port, "/", { cert, servername: "wrong.invalid" }),
      error => error.code === "ERR_TLS_CERT_ALTNAME_INVALID");
    await assert.rejects(probe(port, "/", { client: httpRequest }), error => error.code === "ECONNRESET");

    let pages = 0;
    for (const file of manifest.files) {
      if (file.path.endsWith(".html")) pages++;
      // Check both directory routes and direct index.html aliases. The private
      // gate must not depend on a particular URL spelling or asset extension.
      for (const path of new Set([routeFor(file.path), `/${file.path}`])) {
        const unauthorized = await probe(port, path, { cert });
        assert.equal(unauthorized.status, 401, `Unauthenticated access to ${path}`);
        assert.equal(unauthorized.body.length, 0);
        assert.match(unauthorized.headers["www-authenticate"], /^Basic /);
        assertPolicy(unauthorized);
        const response = await probe(port, path, { cert, auth });
        assert.equal(response.status, 200, path);
        assert.equal(response.body.length, file.size, path);
        assert.equal(createHash("sha256").update(response.body).digest("hex"), file.sha256, path);
        assert.equal(response.headers["content-type"], mimeTypes[extname(file.path)], path);
        const html = file.path.endsWith(".html") ? response.body.toString("utf8") : undefined;
        assertPolicy(response, html);
        if (html !== undefined) assertPrivateHtml(html);
        if (file.path === "robots.txt") assert.equal(response.body.toString(), "User-agent: *\nDisallow: /\n");
        if (file.path === "sitemap.xml") assert.equal(response.body.toString(),
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n');
        if (file.path === "vi/data/catalog.json") assert.ok(JSON.parse(response.body).workflows.id.length > 0);
        if (file.path === "vi/data/search/core.json") assert.ok(JSON.parse(response.body).documentCount > 0);
      }
    }
    // No private source, credentials, release manifest or unrelated path served.
    const built404 = await readFile(join(dist, "404.html"));
    for (const path of ["/missing-route/", "/release-output/manifest.json", "/demo-key.pem", "/.git/config",
      "/package.json", "/..%2F..%2Fpackage.json"]) {
      const denied = await probe(port, path, { cert });
      assert.equal(denied.status, 401);
      assertPolicy(denied);
      const missing = await probe(port, path, { cert, auth });
      assert.equal(missing.status, 404, path);
      assert.deepEqual(missing.body, built404);
      assert.equal(missing.headers["content-type"], mimeTypes[".html"]);
      assertPolicy(missing, built404.toString("utf8"));
    }
    const unauthorizedPost = await probe(port, "/", { cert, method: "POST" });
    assert.equal(unauthorizedPost.status, 401);
    assertPolicy(unauthorizedPost);
    const wrongAuth = await probe(port, "/", { cert, auth: "Basic ZGVtbzpiYWQ=" });
    assert.equal(wrongAuth.status, 401);
    assert.equal(wrongAuth.body.length, 0);
    assertPolicy(wrongAuth);
    const wrongHost = await probe(port, "/", { cert, auth, host: "wrong.invalid" });
    assert.equal(wrongHost.status, 421);
    assertPolicy(wrongHost);
    const post = await probe(port, "/", { cert, auth, method: "POST" });
    assert.equal(post.status, 405);
    assert.equal(post.headers.allow, "GET, HEAD");
    assertPolicy(post);
    const deniedHead = await probe(port, "/index.html", { cert, method: "HEAD" });
    assert.equal(deniedHead.status, 401);
    assert.equal(deniedHead.body.length, 0);
    assertPolicy(deniedHead);
    const head = await probe(port, "/", { cert, auth, method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.equal(head.headers["content-type"], mimeTypes[".html"]);
    assertPolicy(head, (await readFile(join(dist, "index.html"))).toString("utf8"));

    return { files: manifest.files.length, pages };
  } finally {
    try {
      if (server?.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const result = await runStagingSmoke();
  console.log(`Private loopback staging smoke PASS (${result.files} exact files, ${result.pages} HTML pages; TLS, auth, headers, MIME, routes and negative access checks)`);
}
