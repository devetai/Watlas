import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, cp, readFile, readdir, rename, rm, appendFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { REDIRECTS } from "../../apps/web/src/redirects.ts";
import { staticHeaders } from "../quality/static-headers.mjs";
import { prepareVercelOutput } from "./vercel-output.mjs";

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const artifact = fileURLToPath(new URL("./artifact.mjs", import.meta.url));
const inventory = "release-output/manifest.json";
const run = (root, mode) => spawnSync(process.execPath, [artifact, mode], { cwd: root, encoding: "utf8" });
const configAt = output => join(output, "config.json");
const packager = fileURLToPath(new URL("./vercel-output.mjs", import.meta.url));

async function copyRelease(root) {
  await mkdir(join(root, "apps/web"), { recursive: true });
  await mkdir(join(root, "release-output"), { recursive: true });
  await cp(join(projectRoot, "apps/web/dist"), join(root, "apps/web/dist"), { recursive: true });
  await cp(join(projectRoot, inventory), join(root, inventory));
}

for (const [mode, expectedCache] of [[undefined, "private, no-store"], ["public-access", "no-store"]]) {
  test(`Vercel ${mode ?? "default private"} output maps verified file/alias to exact bytes and CSP`, async () => {
    const scratch = await mkdtemp(join(tmpdir(), "watlas-vercel-"));
    try {
      const prepared = await prepareVercelOutput(projectRoot, scratch, mode);
      const { output } = prepared;
      assert.deepEqual((await readdir(output)).sort(), ["config.json", "static"]);
      const manifest = JSON.parse(await readFile(join(projectRoot, inventory), "utf8"));
      assert.equal(prepared.files, manifest.files.length);
      const config = JSON.parse(await readFile(configAt(output), "utf8"));
      assert.equal(config.version, 3);
      const route = (url, method = "GET") => config.routes.find(rule =>
        new RegExp(rule.src).test(url) && (!rule.methods || rule.methods.includes(method)));
      for (const { path } of manifest.files) {
        const bytes = await readFile(join(projectRoot, "apps/web/dist", path));
        assert.deepEqual(await readFile(join(output, "static", path)), bytes);
        const expectedHeaders = staticHeaders(path.endsWith(".html") ? bytes.toString("utf8") : undefined);
        const rule = route(`/${path}`);
        assert.equal(rule.dest, `/${path}`);
        assert.deepEqual(rule.headers, { ...expectedHeaders, "Cache-Control": mode === "public-access" && path.startsWith("_astro/") ? "public, max-age=31536000, immutable" : expectedCache, "X-Robots-Tag": "noindex, nofollow" });
        assert.deepEqual(route(`/${path}`, "HEAD"), rule);
        if (path === "index.html") assert.deepEqual(route("/"), rule);
        if (path.endsWith("/index.html")) {
          const directory = `/${path.slice(0, -"index.html".length)}`;
          assert.deepEqual(route(directory), rule);
          assert.equal(route(directory.slice(0, -1)).status, 308);
          assert.equal(route(directory.slice(0, -1)).headers.Location, directory);
        }
      }
      for (const path of ["/.env", "/release-output/manifest.json", "/src/main.ts", "/not-a-route", "/_astro/gone.AAAAAAAA.js", "/VI/explore/"]) {
        assert.equal(route(path).status, 404);
        assert.equal(route(path).dest, "/404.html");
        assert.equal(route(path).headers["Cache-Control"], expectedCache);
        const errorHtml = await readFile(join(output, "static/404.html"), "utf8");
        assert.equal(route(path).headers["Content-Security-Policy"], staticHeaders(errorHtml)["Content-Security-Policy"]);
      }
      for (const [from, to] of Object.entries(REDIRECTS)) for (const path of [from, from.slice(0, -1)]) {
        assert.equal(route(path).status, 308);
        assert.equal(route(path).headers.Location, to);
      }
      assert.equal(route("/", "POST").status, 405);
      assert.equal(route("/", "POST").headers.Allow, "GET, HEAD");
      for (const rule of config.routes) {
        const asset = mode === "public-access" && rule.dest?.startsWith("/_astro/");
        assert.equal(rule.headers["Cache-Control"], asset ? "public, max-age=31536000, immutable" : expectedCache);
        assert.equal(rule.headers["X-Robots-Tag"], "noindex, nofollow");
        assert(!rule.headers["Content-Security-Policy"].includes("unsafe-"));
      }
      assert.equal(await readFile(join(output, "static/robots.txt"), "utf8"), "User-agent: *\nDisallow: /\n");
      assert(!((await readFile(join(output, "static/sitemap.xml"), "utf8")).includes("<loc>")));
      await assert.rejects(prepareVercelOutput(projectRoot, scratch, mode), /target must be empty/);
    } finally { await rm(scratch, { recursive: true, force: true }); }
  });
}

test("only explicit known output modes are accepted and public-access cannot enable indexing", async () => {
  const scratch = await mkdtemp(join(tmpdir(), "watlas-vercel-mode-"));
  try {
    const target = join(scratch, "target");
    const candidate = join(scratch, "candidate");
    await mkdir(target);
    await assert.rejects(prepareVercelOutput(projectRoot, target, "public-indexing"), /Unknown Vercel output mode/);
    for (const args of [["--mode=public-indexing"], ["--prod"], ["--mode=private", "--mode=public-access"]]) {
      const result = spawnSync(process.execPath, [packager, ...args], { cwd: projectRoot, encoding: "utf8" });
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /Unknown Vercel output mode|Usage:/);
    }
    await copyRelease(candidate);
    // A new manifest is not sufficient to approve an indexable candidate.
    const page = join(candidate, "apps/web/dist/index.html");
    const current = await readFile(page, "utf8");
    const indexable = current.replace('name="robots" content="noindex,nofollow"', 'name="robots" content="index,follow"');
    assert.notEqual(indexable, current);
    await writeFile(page, indexable);
    assert.equal(run(candidate, "write").status, 0);
    await assert.rejects(prepareVercelOutput(candidate, target, "public-access"), /Incorrect robots metadata/);
    await appendFile(page, "<!-- unreviewed bytes -->");
    await assert.rejects(prepareVercelOutput(candidate, target, "public-access"), /Release artifact differs from manifest/);
    assert.deepEqual(await readdir(target), []);
  } finally { await rm(scratch, { recursive: true, force: true }); }
});

test("isolated two-slot rollback restores verified bytes and rejects a tampered candidate", async () => {
  const scratch = await mkdtemp(join(tmpdir(), "watlas-rollback-"));
  try {
    const previous = join(scratch, "previous");
    const candidate = join(scratch, "candidate");
    await copyRelease(previous);
    await copyRelease(candidate);
    // Synthetic distinct candidate from the actual reviewed static build. Never
    // modify the real dist or infer a provider rollback from a local rehearsal.
    await appendFile(join(candidate, "apps/web/dist/index.html"), "<!-- rollback rehearsal fixture -->");
    assert.equal(run(candidate, "write").status, 0);
    const previousBytes = await readFile(join(previous, "apps/web/dist/index.html"));
    const candidateBytes = await readFile(join(candidate, "apps/web/dist/index.html"));
    assert.notDeepEqual(previousBytes, candidateBytes);
    const pointer = join(scratch, "active");
    const activate = async slot => {
      assert([previous, candidate].includes(slot));
      if (run(slot, "verify").status !== 0) throw new Error("Rejected invalid slot");
      await writeFile(`${pointer}.next`, slot, { flag: "wx" });
      await rename(`${pointer}.next`, pointer);
    };
    const readActive = async () => readFile(join(await readFile(pointer, "utf8"), "apps/web/dist/index.html"));
    await activate(previous);
    assert.deepEqual(await readActive(), previousBytes);
    await activate(candidate);
    assert.deepEqual(await readActive(), candidateBytes);
    await activate(previous);
    assert.deepEqual(await readActive(), previousBytes);
    // Reject candidate corruption without changing the active pointer.
    await appendFile(join(candidate, "apps/web/dist/index.html"), "tampered");
    await assert.rejects(activate(candidate), /Rejected invalid slot/);
    assert.deepEqual(await readActive(), previousBytes);
    const rejected = join(scratch, "rejected");
    await mkdir(rejected);
    await assert.rejects(prepareVercelOutput(candidate, rejected), /Release verification failed/);
    assert.deepEqual(await readdir(rejected), []);
    assert.equal(run(projectRoot, "verify").status, 0);
  } finally { await rm(scratch, { recursive: true, force: true }); }
});
