// Dedicated lab experiment, not a timing-sensitive CI gate. Build private preview first.
// Cold browser contexts, local static server, three runs per route/viewport; no external origin.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const web = fileURLToPath(new URL("../../apps/web/", import.meta.url));
const scratch = await mkdtemp(resolve(tmpdir(), "watlas-perf-"));
let server;
let serverClosed;
const port = "4322";
const origin = `http://127.0.0.1:${port}`;
const runs = 3;
const routes = [
  { path: "/", ready: '#global-query:not([disabled])' },
  { path: "/vi/explore/", ready: '#explore-query:not([disabled])' },
  { path: "/vi/workflows/rag-design/", ready: '.workspace button:has-text("Bắt đầu workflow")' },
  { path: "/vi/my-workflows/", ready: "#my-in-progress" }
];
const viewports = [{ width: 390, height: 844 }, { width: 1280, height: 900 }];

let browser;
try {
  // Snapshot the built artifacts; another build cannot replace assets mid-measurement.
  await cp(resolve(web, "dist"), resolve(scratch, "dist"), { recursive: true });
  const preview = fileURLToPath(new URL("./serve-dist.mjs", import.meta.url));
  server = spawn(process.execPath, [preview], { cwd: scratch, env: { ...process.env, WATLAS_PREVIEW_PORT: port }, stdio: ["ignore", "pipe", "inherit"] });
  serverClosed = once(server, "close").catch(() => undefined);
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Static server startup timeout")), 10_000);
    server.stdout.on("data", chunk => {
      if (chunk.toString().includes("Serving static dist")) { clearTimeout(timeout); resolve(); }
    });
    server.once("error", error => { clearTimeout(timeout); reject(error); });
    server.once("exit", code => { clearTimeout(timeout); reject(new Error(`Static server exited: ${code}`)); });
  });
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    chromiumSandbox: !!process.env.CI || process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER !== "1"
  });
  console.log(`Chromium ${browser.version()}; cold contexts; loopback unthrottled; ${runs} samples/route/viewport; 750ms no-input observation after readiness.`);
  let failures = 0;
  for (const viewport of viewports) {
    for (const route of routes) {
      const samples = [];
      for (let i = 0; i < runs; i++) {
        const context = await browser.newContext({ viewport });
        const page = await context.newPage();
        await page.addInitScript(() => {
          // CLS standard session windows: gaps under 1 second, duration under 5 seconds.
          window.__watlasLab = { lcp: 0, cls: 0, windowStart: null, lastShift: 0, windowScore: 0 };
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) window.__watlasLab.lcp = entry.startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
          new PerformanceObserver(list => {
            const state = window.__watlasLab;
            for (const entry of list.getEntries()) {
              if (entry.hadRecentInput) continue;
              if (state.windowStart === null || entry.startTime - state.lastShift >= 1000 || entry.startTime - state.windowStart >= 5000) {
                state.windowStart = entry.startTime;
                state.windowScore = 0;
              }
              state.windowScore += entry.value;
              state.lastShift = entry.startTime;
              state.cls = Math.max(state.cls, state.windowScore);
            }
          }).observe({ type: "layout-shift", buffered: true });
        });
        try {
          await page.goto(origin + route.path, { waitUntil: "load" });
          await page.locator(route.ready).waitFor({ state: "visible" });
          await page.waitForTimeout(750);
          const result = await page.evaluate(() => ({ lcp: window.__watlasLab.lcp, cls: window.__watlasLab.cls }));
          if (result.lcp <= 0) throw new Error("Missing LCP entry");
          samples.push(result);
        } finally { await context.close(); }
      }
      const worst = { lcp: Math.max(...samples.map(item => item.lcp)), cls: Math.max(...samples.map(item => item.cls)) };
      const passed = worst.lcp <= 2500 && worst.cls <= 0.1;
      if (!passed) failures++;
      console.log(JSON.stringify({ viewport, path: route.path, samples, worst, passed }));
    }
  }
  if (failures) process.exitCode = 1;
} finally {
  await browser?.close();
  if (server?.pid && server.exitCode === null && server.signalCode === null) {
    server.kill();
  }
  await serverClosed;
  await rm(scratch, { recursive: true, force: true });
}
