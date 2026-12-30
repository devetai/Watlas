import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

/**
 * Browser tests of version 2: `pnpm exec playwright test -c packages/design-system/playwright.design.config.ts`, after
 * `node packages/design-system/showcase/build.mjs`. The page opens from a file, so no server is needed.
 * DESIGN_PICTURES names another folder for the comparison pictures, to try something without touching those of the repository.
 */
const executable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
export default defineConfig({
  testDir: "./tests/browser",
  // Not *.spec.ts: vitest would run those as well.
  testMatch: "*.browser.ts",
  outputDir: process.env.DESIGN_RESULTS ?? "./test-results",
  snapshotPathTemplate: `${process.env.DESIGN_PICTURES ?? fileURLToPath(new URL("./tests/browser/pictures", import.meta.url))}/{arg}{ext}`,
  fullyParallel: true,
  workers: 3,
  reporter: "line",
  // A picture is made only when somebody asks for it: --update-snapshots.
  updateSnapshots: "none",
  // Chrome sometimes places one letter a part of a pixel further: 17 pixels were seen. The smallest change of ours that was tried moves far more.
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", maxDiffPixels: 30, threshold: 0.02 } },
  use: {
    browserName: "chromium",
    channel: executable ? undefined : "chrome",
    launchOptions: { executablePath: executable || undefined },
    contextOptions: { reducedMotion: "reduce" },
    deviceScaleFactor: 1
  }
});
