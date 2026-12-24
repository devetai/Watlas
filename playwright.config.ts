import { defineConfig } from "@playwright/test";
const localException = !process.env.CI && process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER === "1";
export default defineConfig({
  testDir: "./apps/web/e2e",
  use: {
    baseURL: "http://127.0.0.1:4321",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      chromiumSandbox: !localException
    }
  },
  webServer: {
    command: "node ../../scripts/quality/serve-dist.mjs",
    cwd: "apps/web",
    url: "http://127.0.0.1:4321",
    reuseExistingServer: false
  }
});
