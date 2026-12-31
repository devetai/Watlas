// Builds the page for map.browser.ts: node packages/diagram/tests/browser/build.mjs, from the repository root after `pnpm content:build`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL("./", import.meta.url));
const root = fileURLToPath(new URL("../../../../", import.meta.url));
// The repository has no direct dependency on esbuild. Vite brings it, and Astro brings Vite.
const web = createRequire(`${root}apps/web/package.json`);
const esbuild = createRequire(createRequire(web.resolve("astro")).resolve("vite"))("esbuild");
mkdirSync(`${here}dist`, { recursive: true });

const catalog = JSON.parse(readFileSync(`${root}generated/catalog.json`, "utf8"));
const definitions = part => part.workflows.map(workflow => workflow.definition);
writeFileSync(`${here}dist/data.js`, `window.MAPS=${JSON.stringify({ vi: definitions(catalog), en: definitions(catalog.translations.en) })};\n`);
await esbuild.build({
  absWorkingDir: root,
  entryPoints: [`${here}lab.tsx`],
  outfile: `${here}dist/lab.js`,
  bundle: true,
  minify: true,
  jsx: "automatic",
  charset: "utf8",
  legalComments: "none",
  logLevel: "warning",
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".svg": "dataurl" },
  target: "chrome123",
});
writeFileSync(`${here}dist/index.html`, `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Map</title>
<link rel="stylesheet" href="lab.css">
<div id="root"></div>
<script src="data.js"></script>
<script src="lab.js"></script>
</html>
`);
console.log("built");
