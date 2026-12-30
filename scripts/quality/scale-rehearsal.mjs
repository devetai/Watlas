// Isolated scale lab (ADR-016). Builds the published corpus and grown copies of
// it with the reviewed importer and the real Astro build, in temporary
// directories that are always removed. Never changes the production snapshot,
// catalog or manifest, and never deploys.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { loadRelease } from "../../packages/content-pipeline/src/index.ts";
import { importReviewedContent } from "../../packages/content-pipeline/src/import-reviewed.ts";
import { localizeDiscovery } from "../../packages/search/src/index.ts";
import { createWordSource, syntheticText } from "../../packages/search/tests/support/corpus.ts";
import { buildVercelConfig } from "../release/vercel-output.mjs";
import { librariesOf, rejectSynthetic, SYNTHETIC_ID, verifyData, verifyDataContents, verifyPages } from "./release-contract.mjs";
import { evaluateBudgets, measureArtifact, readArtifact, tierFor, tiers } from "./scale-budgets.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const web = join(root, "apps/web");
const sourceRoot = join(root, "content-release");
const releasePin = join(root, "packages/content-pipeline/release.json");
const generatedCatalog = join(root, "generated/catalog.json");
const metadata = JSON.parse(readFileSync(join(sourceRoot, "discovery.json"), "utf8"));
const taxonomy = JSON.parse(readFileSync(join(root, "packages/search/src/taxonomy.json"), "utf8"));
const baseline = loadRelease();
const LANGUAGES = "languages";
const reviewedText = baseline.workflows.flatMap(({ definition: { id } }) => {
  const dir = join(sourceRoot, id, "vi");
  return readdirSync(dir).map(name => readFileSync(join(dir, name), "utf8"));
});

const args = process.argv.slice(2);
const browser = args.includes("--browser");
const requested = args.filter(arg => arg !== "--browser");
// The tier of the published corpus is built from exactly that corpus. Smaller
// tiers no longer describe a build that can be released.
const published = baseline.workflows.length;
const available = [...[published, ...tiers.map(tier => tier.workflows).filter(size => size > published)].map(String), LANGUAGES];
assert.ok(new Set(args).size === args.length && requested.length <= 1 && requested.every(arg => available.includes(arg)),
  `Usage: scale-rehearsal.mjs [${available.join("|")}] [--browser]`);
const languages = !requested.length || requested[0] === LANGUAGES;
const sizes = (requested.length ? requested : available).filter(size => size !== LANGUAGES).map(Number);
const browserSize = 300;
assert.ok(!browser || sizes.includes(browserSize), `--browser needs the ${browserSize} build`);

const packageBin = (from, name, bin) => {
  const path = createRequire(join(from, "package.json")).resolve(`${name}/package.json`);
  return join(dirname(path), JSON.parse(readFileSync(path, "utf8")).bin[bin]);
};
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED:"1", WATLAS_PUBLIC_INDEXING:"0", WATLAS_SITE_URL:"" };
const settings = { publicIndexing: false, origin: null };

function git(repo, ...cmd) {
  const clean = Object.fromEntries(Object.entries(env).filter(([key]) => !key.toUpperCase().startsWith("GIT_")));
  return execFileSync("git", ["-C", repo, "-c", "user.name=Watlas synthetic lab", "-c", "user.email=lab@example.invalid", ...cmd],
    { encoding:"utf8", env:{...clean,GIT_CONFIG_NOSYSTEM:"1",GIT_CONFIG_GLOBAL:process.platform === "win32" ? "NUL" : "/dev/null"}, stdio:["ignore","pipe","pipe"],timeout:60_000 }).trim();
}

/** Digest of everything that decides what gets published. */
function releaseFingerprint() {
  const paths = [...readdirSync(sourceRoot, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name)).sort(), releasePin, generatedCatalog];
  const hash = createHash("sha256");
  for (const path of paths) {
    const bytes = existsSync(path) ? readFileSync(path) : Buffer.from("absent");
    hash.update(`${path}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest("hex");
}
function assertNoSynthetic() {
  assert.ok(!JSON.stringify(loadRelease()).includes(SYNTHETIC_ID), "Synthetic workflow in the published snapshot");
  assert.ok(!existsSync(generatedCatalog) || !readFileSync(generatedCatalog).includes(SYNTHETIC_ID), "Synthetic workflow in the generated catalog");
}

function writeSource(source, size) {
  const content = join(source, "content");
  cpSync(sourceRoot, content, { recursive: true });
  const discovery = structuredClone(metadata);
  const rewrite = createWordSource(reviewedText);
  for (let i = baseline.workflows.length; i < size; i++) {
    const original = baseline.workflows[i % baseline.workflows.length].definition;
    const text = syntheticText(rewrite, i, original);
    const target = join(content, text.id);
    cpSync(join(sourceRoot, original.id), target, { recursive: true });
    writeFileSync(join(target, "workflow.json"), JSON.stringify({ ...original, ...text }));
    discovery.workflows[text.id] = structuredClone(metadata.workflows[original.id]);
  }
  // The published size is the corpus itself, byte for byte.
  if (size > baseline.workflows.length) writeFileSync(join(content, "discovery.json"), JSON.stringify(discovery));
}

/** Every workflow in a second language: what a complete translation would cost. The words are the Vietnamese
 * ones without accents, so sizes are realistic and nothing reads as a reviewed translation. */
function translateAll({ workflows, discovery: { workflows: details, collections, guides } }) {
  const plain = value => JSON.parse(JSON.stringify(value).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .replaceAll("/vi/", "/en/"));
  return { en: { workflows: plain(workflows), discovery: localizeDiscovery("en", ...plain([details, collections, guides])) } };
}

async function rehearse(size, scratch, translated = false) {
  const source = join(scratch, "source");
  const platform = join(scratch, "platform");
  const app = join(platform, "apps/web");
  for (const dir of [join(source, "schemas"), join(platform, "packages/content-pipeline"), join(platform, "packages/contracts/src"),
    join(platform, "packages/search/src"), app]) mkdirSync(dir, { recursive: true });
  for (const [local, peer] of [
    ["packages/contracts/src/workflow.v1.schema.json", "schemas/workflow.v1.schema.json"],
    ["packages/search/src/taxonomy.json", "schemas/taxonomy.vi.json"],
  ]) {
    cpSync(join(root, local), join(platform, local));
    cpSync(join(root, local), join(source, peer));
  }
  writeSource(source, size);
  git(source, "init", "-q");
  git(source, "add", ".");
  git(source, "commit", "-qm", "Synthetic scalability fixture (not for publication)");
  const revision = git(source, "rev-parse", "HEAD");
  const importStart = performance.now();
  assert.equal(importReviewedContent(platform, source, revision), size);
  const importMs = Math.round(performance.now() - importStart);

  const pin = JSON.parse(readFileSync(join(platform, "packages/content-pipeline/release.json"), "utf8"));
  const { files: _files, translations: _translations, ...release } = loadRelease(join(platform, "content-release"), pin);
  const catalog = { schemaVersion: 1, locale: "vi", ...release, translations: translated ? translateAll(release) : {} };
  const catalogPath = join(platform, "generated/catalog.json");
  mkdirSync(dirname(catalogPath));
  writeFileSync(catalogPath, JSON.stringify(catalog));
  for (const name of ["src", "public", "package.json", "astro.config.mjs", "preload-islands.mjs", "pack-styles.mjs", "third-party-notices.mjs", "tsconfig.json"]) cpSync(join(web, name), join(app, name), { recursive: true });
  // The licenses of the fonts, which the notices read from the design system.
  cpSync(join(root, "packages/design-system/src/foundations/fonts"), join(platform, "packages/design-system/src/foundations/fonts"), { recursive: true });
  symlinkSync(join(web, "node_modules"), join(app, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  const buildStart = performance.now();
  execFileSync(process.execPath, [packageBin(web, "astro", "astro"), "build"],
    { cwd: app, env, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 10_000_000, timeout: 180_000 });
  const buildMs = Math.round(performance.now() - buildStart);

  const dist = join(app, "dist");
  const files = readArtifact(dist);
  const config = await buildVercelConfig(dist, files, "public-access");
  const tier = tierFor(size);
  const locales = [...librariesOf(catalog).keys()];
  const measured = locales.map(locale => measureArtifact(files, config.routes, locale, locales));
  const [actual] = measured;
  const budgets = [...measured.flatMap((values, i) => evaluateBudgets(values, tier).map(item => locales.length > 1 ? { ...item, group: `${locales[i]} ${item.group}` } : item)),
    { group: "build", metric: "buildMs", value: buildMs, limit: tier.buildMs, passed: buildMs <= tier.buildMs }];
  const pages = files.filter(file => file.path.endsWith(".html")).length;
  console.log(JSON.stringify({ label: translated ? "every workflow in two languages, lab build" : size === baseline.workflows.length ? "published corpus, lab build" : "synthetic lab, not published",
    workflows: size, languages: locales.length, total: { files: files.length, raw: files.reduce((sum, file) => sum + file.raw, 0), routes: config.routes.length }, inputFiles: Object.keys(pin.files).length, importMs, buildMs, pages, ...actual }));

  const problems = budgets.filter(item => !item.passed).map(item => `${item.metric} ${item.value} exceeds ${item.limit}`);
  // Collect rather than stop: one lab run should show every defect of a size.
  const check = async (label, run) => {
    try { await run(); } catch (error) { problems.push(`${label}: ${error.message}`); }
  };
  await check("page contract", () => verifyPages(files, catalog, taxonomy, settings));
  await check("data contract", () => verifyData(files, catalog));
  await check("data contents", () => verifyDataContents(files, catalog));
  await check("synthetic guard", () => size > baseline.workflows.length
    ? assert.throws(() => rejectSynthetic(files, catalog), /Synthetic lab workflow/) : rejectSynthetic(files, catalog));
  if (browser && size === browserSize && !translated) await check("browser", () => execFileSync(process.execPath,
    [packageBin(root, "@playwright/test", "playwright"), "test", "--config", join(root, "playwright.scale.config.ts")],
    { cwd: root, stdio: "inherit", timeout: 420_000,
      env: { ...env, WATLAS_SCALE_DIST: dist, WATLAS_SCALE_CATALOG: catalogPath, WATLAS_SCALE_OUTPUT: join(scratch, "test-results") } }));
  return { size, label: `${size} workflows${translated ? " x 2 languages" : ""}`, budgets, problems };
}

assertNoSynthetic();
const before = releaseFingerprint();
const results = [];
try {
  for (const [size, translated] of [...sizes.map(size => [size, false]), ...(languages ? [[published, true]] : [])]) {
    const scratch = mkdtempSync(join(realpathSync(tmpdir()), "watlas-scale-"));
    try { results.push(await rehearse(size, scratch, translated)); }
    finally { rmSync(scratch, { recursive: true, force: true }); }
  }
} finally {
  assert.equal(releaseFingerprint(), before, "The lab changed published content");
  assertNoSynthetic();
}

const cell = (value, width) => String(value).padStart(width);
// One table per set of measures: the build in two languages has more rows.
for (const group of [results.filter(({ label }) => !label.includes("languages")), results.filter(({ label }) => label.includes("languages"))]) {
  if (!group.length) continue;
  const table = group[0].budgets.map(({ group: kind, metric }, row) => `${`${kind}.${metric}`.padEnd(25)}${group.map(({ budgets }) => {
    const { value, limit, passed } = budgets[row];
    return `${cell(value, 12)} /${cell(limit, 10)}${passed ? "  " : " !"}`;
  }).join("")}`);
  console.log(["", `${"value / limit".padEnd(25)}${group.map(({ label }) => cell(label, 24)).join("  ")}`, ...table, ""].join("\n"));
}
const problems = results.flatMap(result => result.problems.map(problem => `${result.label}: ${problem}`));
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else console.log(`Scale rehearsal PASS (${results.map(({ label }) => label).join(", ")}${browser ? "; browser check at 300" : ""})`);
