// Dedicated lab experiment, not a timing-sensitive CI gate. Build private preview first.
// Cold browser contexts and a local server; no external origin and no reader data.
// These are lab numbers: Core Web Vitals proper are the 75th percentile of real visits.
//   node scripts/quality/measure-browser-performance.mjs [--network=fast|slow-4g|slow-3g] [--runs=3]
import { existsSync } from "node:fs";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";
import { createStaticHandler } from "./static-handler.mjs";

// Lighthouse's request-level values for slow 4G; a slower profile for poor coverage.
const networks = {
  fast: { limits: { lcp: 2500, cls: 0.1, interaction: 200 } },
  "slow-4g": { cpu: 4, latency: 562.5, kbps: 1475, limits: { lcp: 4000, cls: 0.1, interaction: 500 } },
  "slow-3g": { cpu: 4, latency: 2000, kbps: 400, limits: { lcp: 12_000, cls: 0.1, interaction: 500 } }
};
const options = Object.fromEntries(process.argv.slice(2).map(arg => /^--(network|runs)=([\w-]+)$/.exec(arg)?.slice(1) ?? ["invalid", arg]));
const profile = networks[options.network ?? "fast"];
const runs = Number(options.runs ?? 3);
if (options.invalid || !profile || !Number.isInteger(runs) || runs < 1 || runs > 20) throw new Error("Usage: [--network=fast|slow-4g|slow-3g] [--runs=1..20]");

const web = fileURLToPath(new URL("../../apps/web/", import.meta.url));
const scratch = await mkdtemp(resolve(tmpdir(), "watlas-perf-"));
const button = name => page => page.getByRole("button", { name, exact: true }).first().click();
// One typical action per page, to measure how long the page takes to respond to it.
const routes = [
  { path: "/", ready: "#global-query:not([disabled])", act: page => page.locator("#global-query").pressSequentially("ki", { delay: 80 }) },
  { path: "/vi/explore/", ready: "#explore-query:not([disabled])", act: page => page.locator("#explore-query").pressSequentially("ki", { delay: 80 }) },
  { path: "/vi/workflows/rag-design/", ready: 'button:visible:has-text("Bắt đầu workflow") >> nth=0', act: button("Bắt đầu workflow") },
  { path: "/vi/my-workflows/", ready: "#my-data" }
];
if (existsSync(resolve(web, "dist/en"))) routes.push(
  { path: "/en/", ready: "#global-query:not([disabled])", act: page => page.locator("#global-query").pressSequentially("ap", { delay: 80 }) },
  { path: "/en/workflows/rag-design/", ready: 'button:visible:has-text("Start workflow") >> nth=0', act: button("Start workflow") });
const viewports = [{ width: 390, height: 844 }, { width: 1280, height: 900 }];

function observe() {
  // CLS standard session windows: gaps under 1 second, duration under 5 seconds.
  const lab = { lcp: 0, cls: 0, windowStart: null, lastShift: 0, windowScore: 0, interaction: 0 };
  window.__watlasLab = lab;
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) lab.lcp = entry.startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (entry.hadRecentInput) continue;
      if (lab.windowStart === null || entry.startTime - lab.lastShift >= 1000 || entry.startTime - lab.windowStart >= 5000) {
        lab.windowStart = entry.startTime;
        lab.windowScore = 0;
      }
      lab.windowScore += entry.value;
      lab.lastShift = entry.startTime;
      lab.cls = Math.max(lab.cls, lab.windowScore);
    }
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) if (entry.interactionId) lab.interaction = Math.max(lab.interaction, entry.duration);
  }).observe({ type: "event", durationThreshold: 16, buffered: true });
}

let browser;
let server;
try {
  // Snapshot the built artifacts; another build cannot replace assets mid-measurement.
  await cp(resolve(web, "dist"), resolve(scratch, "dist"), { recursive: true });
  const serve = await createStaticHandler(resolve(scratch, "dist"));
  // The host compresses text, so a throttled download must be compressed as well.
  server = createServer((request, response) => {
    const { writeHead, end } = response;
    let head;
    response.writeHead = (status, headers) => { head = [status, headers]; return response; };
    response.end = body => {
      const packed = body ? gzipSync(body) : undefined;
      writeHead.call(response, head[0], { ...head[1], ...(packed ? { "Content-Encoding": "gzip" } : {}) });
      return end.call(response, packed);
    };
    void serve(request, response);
  });
  await new Promise((done, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", done); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    chromiumSandbox: !!process.env.CI || process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER !== "1"
  });
  console.log(`Chromium ${browser.version()}; cold contexts; network ${options.network ?? "fast"}, CPU slowdown ${profile.cpu ?? 1}x; ${runs} samples per route and size; worst sample decides.`);
  let failures = 0;
  for (const viewport of viewports) for (const route of routes) {
    const samples = [];
    for (let run = 0; run < runs; run++) {
      const context = await browser.newContext({ viewport });
      try {
        const page = await context.newPage();
        if (profile.kbps) {
          const session = await context.newCDPSession(page);
          await session.send("Network.enable");
          await session.send("Network.emulateNetworkConditions", { offline: false, latency: profile.latency,
            downloadThroughput: profile.kbps * 125, uploadThroughput: profile.kbps * 62 });
          await session.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
        }
        await page.addInitScript(observe);
        const started = performance.now();
        await page.goto(origin + route.path, { waitUntil: "load", timeout: 60_000 });
        await page.locator(route.ready).waitFor({ state: "visible", timeout: 60_000 });
        const ready = performance.now() - started;
        await page.waitForTimeout(750);
        const { lcp, cls } = await page.evaluate(() => ({ lcp: window.__watlasLab.lcp, cls: window.__watlasLab.cls }));
        if (lcp <= 0) throw new Error("Missing LCP entry");
        await route.act?.(page);
        await page.waitForTimeout(500);
        samples.push({ lcp, cls, ready, interaction: await page.evaluate(() => window.__watlasLab.interaction) });
      } finally { await context.close(); }
    }
    const worst = Object.fromEntries(Object.keys(samples[0]).map(key => [key, Math.max(...samples.map(sample => sample[key]))]));
    const passed = Object.entries(profile.limits).every(([key, limit]) => worst[key] <= limit);
    if (!passed) failures++;
    console.log(`${passed ? "PASS" : "FAIL"} ${String(viewport.width).padStart(4)} px ${route.path.padEnd(28)} LCP ${Math.round(worst.lcp)} ms, CLS ${worst.cls.toFixed(3)}, ` +
      `usable after ${Math.round(worst.ready)} ms, response to input ${route.act ? `${worst.interaction} ms` : "not measured"}`);
  }
  if (failures) process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) await new Promise(done => { server.close(done); server.closeAllConnections(); });
  await rm(scratch, { recursive: true, force: true });
}
