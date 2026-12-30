import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

/**
 * All browser tests of the packages: `design` for this one, `map` for @watlas/diagram. The pages open from files, so no server is needed. After
 * `node packages/design-system/showcase/build.mjs` and `node packages/diagram/tests/browser/build.mjs`:
 *   pnpm exec playwright test -c packages/design-system/playwright.design.config.ts [--project=design|map]
 *
 * Environment:
 *   PLAYWRIGHT_CHROMIUM_EXECUTABLE  another browser than the Chromium that belongs to Playwright
 *   DESIGN_TAKE      a folder: pictures are only taken and written there, for people to look at. Nothing is compared. For CI.
 *   DESIGN_PICTURES  another folder with pictures to compare with, to try something without touching those of the repository
 *   DESIGN_RESULTS   a folder for traces and differences
 */
export default defineConfig({
  // Not *.spec.ts: vitest would run those as well.
  testMatch: "*.browser.ts",
  outputDir: process.env.DESIGN_RESULTS ?? "./test-results",
  snapshotPathTemplate: `${process.env.DESIGN_PICTURES ?? fileURLToPath(new URL("./tests/browser/pictures", import.meta.url))}/{arg}{ext}`,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  // The names of failed tests stand beside the run on GitHub, for everybody to read.
  reporter: process.env.CI ? [["line"], ["github"]] : "line",
  // A picture is made only when somebody asks for it: --update-snapshots.
  updateSnapshots: "none",
  // Chrome sometimes places one letter a part of a pixel further: 17 pixels were seen. The smallest change of ours that was tried moves far more.
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", maxDiffPixels: 30, threshold: 0.02 } },
  use: {
    browserName: "chromium",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      // A mouse, on every computer: one with a touch screen or without any pointer would get other sizes. Tests with a finger ask for it themselves.
      args: ["--blink-settings=primaryPointerType=4,availablePointerTypes=4,primaryHoverType=2,availableHoverTypes=2"]
    },
    deviceScaleFactor: 1
  },
  projects: [
    { name: "design", testDir: "./tests/browser", use: { contextOptions: { reducedMotion: "reduce" } } },
    { name: "map", testDir: "../diagram/tests/browser", timeout: 90_000, use: { viewport: { width: 1280, height: 720 } } }
  ]
});
