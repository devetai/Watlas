import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { packageDirectory, readNotice, writeNotices } from "../../apps/web/third-party-notices.mjs";
import { disallowed } from "./license-policy.mjs";

test("finds the package of a bundled module and leaves our own code out", () => {
  assert.equal(packageDirectory("/r/node_modules/.pnpm/react@19/node_modules/react/index.js?commonjs"), "/r/node_modules/.pnpm/react@19/node_modules/react");
  assert.equal(packageDirectory("\0/r/node_modules/@xyflow/system/dist/a.js"), "/r/node_modules/@xyflow/system");
  assert.equal(packageDirectory("C:\\r\\node_modules\\d3-ease\\src\\a.js"), "C:/r/node_modules/d3-ease");
  assert.equal(packageDirectory("/r/packages/search/src/engine.ts"), undefined);
});

test("a bundled package without a license text stops the build", async () => {
  const directory = await mkdtemp(join(tmpdir(), "watlas-notice-"));
  try {
    await writeFile(join(directory, "package.json"), JSON.stringify({ name: "sample", version: "1.0.0", license: "MIT" }));
    assert.throws(() => readNotice(directory), /no license text/);
    await writeFile(join(directory, "LICENSE.md"), "MIT License\n\nCopyright (c) Sample\n\n# Licenses of bundled dependencies\n\nOther\n");
    const notice = readNotice(directory);
    assert.equal(notice.text, "MIT License\n\nCopyright (c) Sample");
    const text = writeNotices([notice, notice]);
    assert.equal(text.split("sample 1.0.0 (MIT)").length, 2);
    assert.match(text, /grants no license for Watlas/);
  } finally { await rm(directory, { recursive: true }); }
});

test("a new license needs a decision", () => {
  const report = { MIT: [{ name: "a", versions: ["1"] }], "AGPL-3.0": [{ name: "b", versions: ["2"] }], Unknown: [{ name: "c", versions: ["3"] }] };
  assert.deepEqual(disallowed(report), ["b 2: AGPL-3.0", "c 3: Unknown"]);
  assert.deepEqual(disallowed({ "MPL-2.0": [{ name: "new-tool", versions: ["1"] }] }), ["new-tool 1: MPL-2.0"]);
  assert.deepEqual(disallowed({ "LGPL-3.0-or-later": [{ name: "@img/sharp-libvips-linux-x64", versions: ["1"] }] }), []);
});
