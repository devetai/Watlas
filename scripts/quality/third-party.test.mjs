import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fonts, packageDirectory, readNotice, writeNotices } from "../../apps/web/third-party-notices.mjs";
import { disallowed } from "./license-policy.mjs";

test("finds the package of a bundled module and leaves our own code out", () => {
  assert.equal(packageDirectory("/r/node_modules/.pnpm/react@19/node_modules/react/index.js?commonjs"), "/r/node_modules/.pnpm/react@19/node_modules/react");
  assert.equal(packageDirectory("\0/r/node_modules/@scope/system/dist/a.js"), "/r/node_modules/@scope/system");
  assert.equal(packageDirectory("C:\\r\\node_modules\\minisearch\\dist\\a.js"), "C:/r/node_modules/minisearch");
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

test("the accessibility checker is a pinned test tool and no part of the site", async () => {
  const root = new URL("../../", import.meta.url);
  const manifest = async path => JSON.parse(await readFile(new URL(path, root), "utf8"));
  const { dependencies = {}, devDependencies } = await manifest("package.json");
  assert.equal(devDependencies["axe-core"], "4.14.1");
  for (const all of [dependencies, ...await Promise.all(["apps/web", "packages/design-system", "packages/diagram"].map(async path => (await manifest(`${path}/package.json`)).dependencies ?? {}))]) assert.equal(all["axe-core"], undefined);
});

test("every font of the site brings its license and says what was changed", async () => {
  // Each font file that a page can send, by the name of its family.
  const files = await readdir(new URL("../../packages/design-system/src/foundations/fonts/", import.meta.url));
  const families = new Set(files.filter(file => file.endsWith(".woff2")).map(file => file.match(/^[a-z-]+?(?=-(?:\d|italic|latin|vietnamese))/)[0]));
  assert.deepEqual(fonts.map(({ name }) => name.toLowerCase().replaceAll(" ", "-")).sort(), [...families].sort());
  const text = writeNotices(fonts);
  for (const font of fonts) {
    assert.match(font.text, /^Copyright/);
    assert.ok(text.includes(font.text.split("\n")[0]), font.name);
  }
  assert.equal(text.split("SIL OPEN FONT LICENSE Version 1.1").length, 2);
  assert.throws(() => writeNotices([{ ...fonts[0], text: "Copyright A" }]), /another form/);
});

test("packages with word for word the same license share one copy, and none is lost", () => {
  const text = writeNotices([["b", "T1"], ["a", "T1"], ["c", "T2"]].map(([name, own]) => ({ name, version: "1", license: "MIT", text: own })));
  assert.match(text, /a 1 \(MIT\)\nb 1 \(MIT\)\n=+\n\nT1\n[\s\S]*c 1 \(MIT\)\n=+\n\nT2\n/);
  assert.equal(text.split("T1").length, 2);
});

test("a new license needs a decision", () => {
  const report = { MIT: [{ name: "a", versions: ["1"] }], "AGPL-3.0": [{ name: "b", versions: ["2"] }], Unknown: [{ name: "c", versions: ["3"] }] };
  assert.deepEqual(disallowed(report), ["b 2: AGPL-3.0", "c 3: Unknown"]);
  assert.deepEqual(disallowed({ "MPL-2.0": [{ name: "new-tool", versions: ["1"] }] }), ["new-tool 1: MPL-2.0"]);
  assert.deepEqual(disallowed({ "MPL-2.0": [{ name: "axe-core", versions: ["1"] }, { name: "axe-core-extra", versions: ["1"] }] }), ["axe-core-extra 1: MPL-2.0"]);
  assert.deepEqual(disallowed({ "LGPL-3.0-or-later": [{ name: "@img/sharp-libvips-linux-x64", versions: ["1"] }] }), []);
});
