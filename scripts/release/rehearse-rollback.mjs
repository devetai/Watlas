// Rollback rehearsal on this machine, away from readers (see INCIDENT_RUNBOOK.md):
// build the previous and the new release, ship the new one, ship a broken one,
// detect it with the production smoke test, go back, and check that a reader's
// saved progress survives both directions. Never contacts or changes production.
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import policy from "../../apps/web/src/release-policy.json" with { type: "json" };
import { buildRelease, exportSources, manifestDifferences, resolveRevision } from "./isolated-build.mjs";
import { startEmulator } from "./vercel-emulator.mjs";

if (process.argv.length !== 3) throw new Error("Usage: node scripts/release/rehearse-rollback.mjs <known-good revision, such as a release tag>");
const revision = resolveRevision(process.argv[2]);
const publicOrigin = policy.origin;
const scratch = await mkdtemp(join(tmpdir(), "watlas-rollback-"));
const outputOf = root => join(root, "apps/web/.vercel/output");
const [previous, next, broken] = ["previous", "next", "broken"].map(name => join(scratch, name));
let host;
let browser;

/** Every release is checked by the smoke test that shipped with it. */
async function smoke(root) {
  const { runPublicSmoke } = await import(pathToFileURL(join(root, "scripts/quality/public-smoke.mjs")).href);
  return runPublicSmoke(root, publicOrigin, (url, init) => {
    assert.equal(url.origin, publicOrigin);
    return fetch(new URL(url.pathname, host.origin), init);
  });
}

const workflow = "/vi/workflows/technical-blog/";
const sessionKey = "watlas:session:v1:technical-blog";
const saved = page => page.evaluate(() => JSON.stringify(Object.entries({ ...localStorage }).sort()));
const button = (page, name) => page.getByRole("button", { name, exact: true });
/** By name and by the id that both releases have, not by class: their designs may differ. */
const finished = page => page.locator("#workflow-workspace").getByRole("heading", { name: "Hoàn thành workflow" }).waitFor();
/** The workspace of a workflow, also where it is a view of its own. A changed fragment alone would not load the page. */
const openWorkspace = async page => {
  await page.goto("about:blank");
  await page.goto(`${workflow}#workflow-workspace`);
};

try {
  await exportSources(previous, revision);
  await exportSources(next, null);
  const [before, after] = await Promise.all([buildRelease(previous), buildRelease(next)]);
  const changed = manifestDifferences(before, after);
  console.log(`Built ${revision.slice(0, 7)} (${before.files.length} files) and the new release (${after.files.length} files); ${changed.length} files differ.`);

  // Browsers keep these files for a year: one name must never stand for two contents.
  const known = new Map(before.files.map(file => [file.path, file.sha256]));
  for (const { path, sha256 } of after.files) {
    if (path.startsWith("_astro/") && known.has(path)) assert.equal(sha256, known.get(path), `${path} changed without a new name`);
  }

  host = await startEmulator();
  await host.activate(outputOf(previous));
  await smoke(previous);
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    chromiumSandbox: !!process.env.CI || process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER !== "1"
  });
  const page = await browser.newPage({ baseURL: host.origin });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  // Release: a reader starts a workflow and saves it on the new version.
  await host.activate(outputOf(next));
  await smoke(next);
  await page.goto(workflow);
  await page.getByRole("button", { name: /^Lưu workflow: / }).first().click();
  await button(page, "Bắt đầu workflow").click();
  await page.getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
  await button(page, "Hoàn thành bước này").click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key) ?? "{}"), sessionKey);
  const written = await saved(page);
  assert.ok(written.includes(sessionKey), "The reader's progress was not saved");

  // A bad deployment: one data file changed after review.
  await cp(outputOf(next), broken, { recursive: true });
  await rm(join(broken, "static/vi/data/search/core.json"));
  await host.activate(broken);
  const shipped = performance.now();
  await assert.rejects(smoke(next), /core\.json/, "The smoke test must notice the broken release");
  const detected = performance.now();

  // Rollback: the known-good release answers with exactly its own bytes again.
  await host.activate(outputOf(previous));
  const { files, requests } = await smoke(previous);
  const recovered = performance.now();
  await openWorkspace(page);
  assert.equal(await saved(page), written, "Rollback changed the reader's saved data");
  await button(page, "Hoàn thành bước này").click();
  await finished(page);
  const continued = await saved(page);
  assert.notEqual(continued, written, "The previous version could not continue the saved progress");

  // Roll forward with the fix: nothing the reader did on the old version is lost.
  await host.activate(outputOf(next));
  await smoke(next);
  await openWorkspace(page);
  await finished(page);
  assert.equal(await saved(page), continued, "Roll forward changed the reader's saved data");
  assert.deepEqual(errors, [], "Uncaught page errors");
  assert.equal(await readFile(join(next, "release-output/manifest.json"), "utf8"), `${JSON.stringify(after, null, 2)}\n`);
  console.log(`Rollback rehearsal PASS: broken release detected in ${Math.round(detected - shipped)} ms; ` +
    `${files} files of ${revision.slice(0, 7)} verified again with ${requests} requests in ${Math.round(recovered - detected)} ms; ` +
    "saved progress kept in both directions. Local rehearsal, not a production rollback.");
} finally {
  await browser?.close();
  await host?.close();
  await rm(scratch, { recursive: true, force: true });
}
