// Health check of the public site: TLS, the HTTPS redirect and HSTS, then the
// exact-bytes smoke test against this checkout's build or against --revision. GET, HEAD
// and TLS handshakes only; it never deploys, signs in or changes anything.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { connect } from "node:tls";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readReleaseSettings } from "../../apps/web/src/release-site.ts";
import { buildRelease, exportSources, resolveRevision } from "../release/isolated-build.mjs";
import { runPublicSmoke } from "./public-smoke.mjs";

const day = 86_400_000;
const minimumCertificateDays = 7;
const minimumHstsSeconds = 31_536_000;

/** One handshake with normal certificate validation. */
export function handshake(host, options = {}, port = 443) {
  return new Promise((done, fail) => {
    const socket = connect({ host, port, servername: host, timeout: 10_000, ...options }, () => {
      const result = { protocol: socket.getProtocol(), authorized: socket.authorized, validTo: socket.getPeerCertificate().valid_to };
      socket.destroy();
      done(result);
    });
    socket.on("timeout", () => socket.destroy(new Error("TLS handshake timed out")));
    socket.on("error", fail);
  });
}

export async function checkTls(host, { shake = handshake, now = Date.now() } = {}) {
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") throw new Error("Refusing to check with disabled TLS validation");
  const current = await shake(host);
  assert.equal(current.authorized, true, "The certificate is not trusted");
  assert.match(current.protocol, /^TLSv1\.[23]$/, "TLS 1.2 or higher is required");
  const daysLeft = Math.floor((Date.parse(current.validTo) - now) / day);
  assert.ok(daysLeft >= minimumCertificateDays, `The certificate expires in ${daysLeft} days`);
  // The refusal must come from the server. A client that cannot even offer the
  // old version proves nothing, so any other error fails the check.
  let refusal;
  try { await shake(host, { minVersion: "TLSv1", maxVersion: "TLSv1.1", ciphers: "DEFAULT:@SECLEVEL=0" }); }
  catch (error) { refusal = error; }
  assert.ok(refusal, "The server accepts TLS 1.1 or older");
  assert.ok(["ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION", "ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE", "ECONNRESET"].includes(refusal.code),
    `Could not tell whether old TLS versions are refused: ${refusal.code}`);
  return { protocol: current.protocol, daysLeft };
}

export async function checkTransport(origin, fetchImpl = globalThis.fetch) {
  const ask = url => fetchImpl(url, { redirect: "manual", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(10_000) });
  const plain = await ask(new URL("/vi/explore/", origin.replace("https:", "http:")));
  await plain.body?.cancel();
  assert.equal(plain.status, 308, "HTTP must redirect permanently");
  assert.equal(plain.headers.get("location"), `${origin}/vi/explore/`, "HTTP must redirect to the same page on HTTPS");
  const secure = await ask(new URL("/", origin));
  await secure.body?.cancel();
  const maxAge = Number(/^max-age=(\d+)/.exec(secure.headers.get("strict-transport-security") ?? "")?.[1] ?? 0);
  assert.ok(maxAge >= minimumHstsSeconds, "Strict-Transport-Security must last at least one year");
}

/** Repeat until it passes or the time is up: a new deployment needs a moment to go live. */
export async function waitFor(check, seconds, { pause = sleep, clock = Date.now, report = console.log } = {}) {
  const deadline = clock() + seconds * 1000;
  for (let attempt = 1; ; attempt++) {
    try { return { result: await check(), attempts: attempt }; }
    catch (error) {
      if (clock() + 20_000 > deadline) throw error;
      report(`Attempt ${attempt} failed (${error.message.split("\n")[0]}); trying again in 20 seconds.`);
      await pause(20_000);
    }
  }
}

/** Build the revision that should be live and take the smoke test that shipped with it. */
async function releaseOf(revision, scratch) {
  await exportSources(scratch, resolveRevision(revision));
  await buildRelease(scratch);
  const { runPublicSmoke: smoke } = await import(pathToFileURL(join(scratch, "scripts/quality/public-smoke.mjs")).href);
  return { root: scratch, smoke };
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const usage = "Usage: node scripts/quality/production-check.mjs https://approved-origin [--wait=seconds] [--revision=tag or commit]";
  const [approved, ...options] = process.argv.slice(2);
  let [seconds, revision] = [0, null];
  for (const option of options) {
    const [, name, value] = /^--(wait|revision)=(.+)$/.exec(option) ?? [];
    if (name === "wait" && /^\d{1,4}$/.test(value)) seconds = Number(value);
    else if (name === "revision") revision = value;
    else throw new Error(usage);
  }
  if (!approved) throw new Error(usage);
  const { origin } = readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "1", WATLAS_SITE_URL: approved });
  const tls = await checkTls(new URL(origin).hostname);
  await checkTransport(origin);
  console.log(`Transport PASS (${tls.protocol}, certificate valid for ${tls.daysLeft} more days, TLS 1.1 refused, HTTP redirects, HSTS).`);
  const scratch = await mkdtemp(join(tmpdir(), "watlas-production-"));
  try {
    const { root, smoke } = revision ? await releaseOf(revision, scratch) : { root: process.cwd(), smoke: runPublicSmoke };
    const { result, attempts } = await waitFor(() => smoke(root, origin), seconds);
    console.log(`Production serves ${revision ?? "the release built here"}: ${result.files} exact files, ${result.pages} pages, ${result.requests} requests, ${result.indexing ? "INDEXED" : "noindex"}, attempt ${attempts}.`);
  } finally { await rm(scratch, { recursive: true, force: true }); }
}
