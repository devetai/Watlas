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
    for (const name of ["index.html", "vi/data/catalog.json", "vi/data/search/core.json", "vi/explore/index.html", "vi/my-workflows/index.html", "third-party-notices.txt"]) await put(name, "fixture");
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
    for (const required of ["vi/data/catalog.json", "vi/data/search/core.json"]) {
      await rm(join(dist, required));
      assert.notEqual(run("write").status, 0, required);
      await put(required, "fixture");
    }
    for (const name of ["vi/explore/page/2/index.html", "vi/explore/ai/page/10/index.html",
      "vi/data/search/terms-0.json", "vi/data/search/terms-12.json", "vi/data/execution/rag-design.json",
      "en/index.html", "en/about/index.html", "en/workflows/rag-design/index.html", "en/data/catalog.json", "en/data/search/terms-0.json"]) {
      await put(name, "fixture");
      assert.equal(run("write").status, 0, name);
      await rm(join(dist, name));
    }
    for (const name of ["vi/search-index.json", "vi/data/private.json", "vi/data/search/terms-01.json", "vi/data/search/terms-x.json",
      "vi/data/search/core.backup.json", "vi/data/search/nested/core.json", "vi/data/execution/Rag.json", "vi/data/execution/a/b.json",
      "vi/data/execution/lab-workflow-31.json", "vi/workflows/lab-workflow-31/index.html", "vi/data/catalog.json.map",
      "vi/explore/page/1/index.html", "vi/explore/page/02/index.html", "vi/explore/page/x/index.html", "vi/guides/page/2/index.html",
      "vi/index.html", "fr/index.html", "en/data/execution/rag-design.json", "en/text.json"]) {
      await put(name, "fixture");
      const result = run("write");
      assert.notEqual(result.status, 0, name);
      assert.match(result.stderr, /Unexpected artifact/, name);
      await rm(join(dist, name));
    }
  } finally { await rm(cwd, { recursive: true, force: true }); }
});
