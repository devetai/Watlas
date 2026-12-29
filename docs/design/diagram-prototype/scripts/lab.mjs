// Shared by the measuring scripts. Local Chrome through the Playwright that the repository already has.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
export const here = fileURLToPath(new URL("../", import.meta.url)), root = process.env.WATLAS_ROOT ?? fileURLToPath(new URL("../../../../", import.meta.url));
const require = createRequire(import.meta.url);
export const lab = () => require("../dist/lab.cjs");
export const data = () => { const window = {}; new Function("window", require("node:fs").readFileSync(here + "dist/data.js", "utf8"))(window); return window.WATLAS_MAPS; };
export async function browser(options = {}) {
  const { chromium } = createRequire(root + "package.json")("@playwright/test");
  return chromium.launch({ channel: "chrome", ...options });
}
/** `--few`: a smaller set, for can-fail.mjs. */
export const few = process.argv.includes("--few");
/** A page with nothing in it but the map under test. `window.lab` draws. Only the styles of C, unless today's map is drawn too. */
export async function labPage(chrome, options = {}, { today = false } = {}) {
  const context = await chrome.newContext({ viewport: { width: 1280, height: 900 }, ...options }), page = await context.newPage();
  page.errors = [];
  page.on("pageerror", e => page.errors.push(e.message)); page.on("console", m => m.type() === "error" && page.errors.push(m.text()));
  await page.goto(new URL("../compare.html?lab", import.meta.url).href);
  if (!today) await page.evaluate(() => new Promise((done, fail) => { const link = document.querySelector("link[rel=stylesheet]"); link.onload = done; link.onerror = fail; link.href = "dist/custom.css"; }));
  return page;
}
/** Counts checks and prints only what failed. */
export function report(name) {
  let passed = 0; const failed = [];
  return { check(ok, what) { if (ok) passed++; else failed.push(what); return ok; }, note(text) { console.log(`  ${text}`); },
    end() { for (const f of failed.slice(0, 20)) console.log(`  FAIL ${f}`); if (failed.length > 20) console.log(`  … ${failed.length - 20} more`); console.log(`${name}: ${passed} passed, ${failed.length} failed`); if (failed.length) process.exitCode = 1; } };
}
