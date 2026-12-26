// Real-browser part of the scale lab. Run by scripts/quality/scale-rehearsal.mjs
// against its temporary build, never against apps/web/dist.
import { basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const { WATLAS_SCALE_DIST: dist, WATLAS_SCALE_OUTPUT: outputDir } = process.env;
if (!dist || basename(dist) !== "dist" || !outputDir) throw new Error("Run this suite with: pnpm scale:rehearse --browser");
const localException = !process.env.CI && process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER === "1";
export default defineConfig({
  testDir: "./apps/web/e2e-scale",
  outputDir,
  // One worker: latency samples must not compete with other tests.
  workers: 1,
  timeout: 60_000,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4330",
    trace: "off",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      chromiumSandbox: !localException
    }
  },
  webServer: {
    command: `node ${JSON.stringify(fileURLToPath(new URL("./scripts/quality/serve-dist.mjs", import.meta.url)))}`,
    cwd: dirname(dist),
    env: { WATLAS_PREVIEW_PORT: "4330" },
    url: "http://127.0.0.1:4330",
    reuseExistingServer: false
  }
});
