import { defineConfig } from "@playwright/test";

/** By hand, with the Chrome of this computer: see docs/architecture/diagram/README.md. */
export default defineConfig({
  testDir: ".",
  testMatch: "*.browser.ts",
  outputDir: "./dist/results",
  workers: 2,
  fullyParallel: true,
  timeout: 90_000,
  reporter: "line",
  use: { channel: "chrome", viewport: { width: 1280, height: 720 } },
});
