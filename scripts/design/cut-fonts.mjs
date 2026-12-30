// Cuts the font files of the design system. The tool is not a dependency of Watlas: install it outside the repository and give its folder.
//   npm install subset-font@2.10.0 --ignore-scripts      (in an empty folder)
//   node scripts/design/cut-fonts.mjs --tool=<that folder>
// Newsreader and Be Vietnam Pro lose letters, features and weights that the site does not use. IBM Plex Mono is copied unchanged: its
// license reserves the name "Plex" for unmodified files.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { latin, vietnamese } from "../../packages/design-system/fonts/letters.ts";

const tool = process.argv.find(argument => argument.startsWith("--tool="))?.slice(7);
if (!tool) throw new Error("--tool=<folder with node_modules/subset-font> is needed");
const { default: subset } = await import(pathToFileURL(createRequire(join(resolve(tool), "package.json")).resolve("subset-font")).href);

const from = fileURLToPath(new URL("../../docs/design/art-direction/prototypes/shared/fonts/", import.meta.url));
const to = fileURLToPath(new URL("../../packages/design-system/src/foundations/fonts/", import.meta.url));
const keepFeatures = ["kern", "liga", "lnum", "onum", "mark", "mkmk", "ccmp", "locl"];
const weights = { wght: { min: 400, max: 600 } };

const cut = [
  ["newsreader", "newsreader-LETTERS-wght-normal", weights],
  ["newsreader-italic", "newsreader-LETTERS-wght-italic", weights],
  ["be-vietnam-pro-400", "be-vietnam-pro-LETTERS-400-normal"],
  ["be-vietnam-pro-600", "be-vietnam-pro-LETTERS-600-normal"],
];
mkdirSync(to, { recursive: true });
let before = 0;
let after = 0;
const report = (name, old, size) => {
  before += old;
  after += size;
  console.log(`${name.padEnd(34)}${String(old).padStart(7)} -> ${size}`);
};
for (const [name, source, variationAxes] of cut) {
  for (const [letters, text] of [["latin", latin], ["vietnamese", vietnamese]]) {
    const original = readFileSync(join(from, `${source.replace("LETTERS", letters)}.woff2`));
    const result = await subset(original, text, { targetFormat: "woff2", keepFeatures, ...(variationAxes && { variationAxes }) });
    writeFileSync(join(to, `${name}-${letters}.woff2`), result);
    report(`${name}-${letters}`, original.length, result.length);
  }
}
for (const letters of ["latin", "vietnamese"]) {
  const file = `ibm-plex-mono-${letters}-400-normal.woff2`;
  copyFileSync(join(from, file), join(to, `ibm-plex-mono-400-${letters}.woff2`));
  const { length } = readFileSync(join(from, file));
  report(`ibm-plex-mono-400-${letters} (copy)`, length, length);
}
for (const name of ["newsreader", "be-vietnam-pro", "ibm-plex-mono"]) copyFileSync(join(from, `OFL-${name}.txt`), join(to, `OFL-${name}.txt`));
console.log(`total ${before} -> ${after}`);
