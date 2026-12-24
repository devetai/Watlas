import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, symlink, link } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const script = fileURLToPath(new URL("./artifact.mjs", import.meta.url));
test("exact artifact manifest rejects changes, extra files, and symlinks", async () => {
  const cwd = await mkdtemp(join(tmpdir(), "watlas-release-"));
  const dist = join(cwd, "apps/web/dist");
  const run = (mode) => spawnSync(process.execPath, [script, mode], { cwd, encoding: "utf8" });
  const put = async (name, bytes) => {
    const path = join(dist, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  };
  try {
    for (const name of ["index.html", "vi/search-index.json", "vi/explore/index.html", "vi/my-workflows/index.html"]) await put(name, "fixture");
    assert.equal(run("write").status, 0);
    assert.equal(run("verify").status, 0);
    await put("index.html", "tampered");
    assert.notEqual(run("verify").status, 0);
    await put("index.html", "fixture");
    await put("extra.js", "unexpected");
    assert.notEqual(run("verify").status, 0);
    await rm(join(dist, "extra.js"));
    await put("private.ts", "source");
    assert.notEqual(run("write").status, 0);
    await rm(join(dist, "private.ts"));
    await put("private.json", "unexpected");
    assert.notEqual(run("write").status, 0);
    await rm(join(dist, "private.json"));
    await link(join(dist, "index.html"), join(dist, "404.html"));
    assert.notEqual(run("write").status, 0);
    await rm(join(dist, "404.html"));
    await symlink(join(dist, "index.html"), join(dist, "alias.html"));
    assert.notEqual(run("write").status, 0);
    await rm(join(dist, "alias.html"));
    assert.equal(run("verify").status, 0);
    // Restore the original bytes rather than overwrite their reviewed manifest.
    await put("index.html", "candidate");
    assert.notEqual(run("verify").status, 0);
    await put("index.html", "fixture");
    assert.equal(run("verify").status, 0);
  } finally { await rm(cwd, { recursive: true, force: true }); }
});
