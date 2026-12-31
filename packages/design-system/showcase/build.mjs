// Builds the showcase: node packages/design-system/showcase/build.mjs, from the repository root. Then open showcase/index.html.
// dist/showcase.js and .css: the page. dist/static.html: the same page as HTML from the server renderer, which then hydrates;
// the browser tests use it to find a difference between the two.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = fileURLToPath(new URL("./", import.meta.url));
const root = fileURLToPath(new URL("../../../", import.meta.url));
// The repository has no direct dependency on esbuild. Vite brings it, and Astro brings Vite.
const web = createRequire(`${root}apps/web/package.json`);
const vite = createRequire(web.resolve("astro")).resolve("vite");
const esbuild = createRequire(vite)("esbuild");
const dist = `${here}dist/`;
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const options = {
  absWorkingDir: root,
  bundle: true,
  jsx: "automatic",
  charset: "utf8",
  legalComments: "none",
  logLevel: "warning",
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".svg": "dataurl" }
};
await esbuild.build({ ...options, entryPoints: [`${here}showcase.tsx`], outfile: `${dist}showcase.js`, format: "iife", target: "chrome123", minifySyntax: true });
// The tests need situations that a showcase should not have: see tests/browser/lab.tsx.
await esbuild.build({ ...options, entryPoints: [`${here}../tests/browser/lab.tsx`], outfile: `${dist}lab.js`, format: "iife", target: "chrome123" });
writeFileSync(`${dist}lab.html`, '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Lab</title><link rel="stylesheet" href="lab.css"><div id="root"></div><script src="lab.js"></script></html>');
// The large route of Home alone in a page as wide as the window: see tests/browser/hero.browser.ts.
await esbuild.build({ ...options, entryPoints: [`${here}../tests/browser/hero-lab.tsx`], outfile: `${dist}hero.js`, format: "iife", target: "chrome123" });
writeFileSync(`${dist}hero.html`, '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Hero</title><link rel="stylesheet" href="../../src/foundations/fonts.css"><link rel="stylesheet" href="hero.css"><div id="root"></div><script src="hero.js"></script></html>');
await esbuild.build({ ...options, entryPoints: [`${here}render.tsx`], outfile: `${dist}render.cjs`, format: "cjs", platform: "node", loader: { ".css": "empty" } });

/**
 * The page shows states that need a pointer or a key. It holds them with classes made from the real rules, so a picture cannot
 * show something that the parts do not do: `.button:hover` becomes `.button.is-hover`.
 */
function held(css) {
  let out = "";
  for (let i = 0; i < css.length; ) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    let depth = 1;
    let end = open + 1;
    for (; depth; end++) depth += css[end] === "{" ? 1 : css[end] === "}" ? -1 : 0;
    const head = css.slice(i, open).trim();
    const body = css.slice(open + 1, end - 1);
    if (/^@(media|container|supports)/.test(head)) {
      const inside = held(body);
      if (inside) out += `${head} {\n${inside}}\n`;
    } else if (!head.startsWith("@") && /:(hover|focus-visible|focus-within|active)\b/.test(head)) {
      const selector = head.replace(/:hover\b/g, ".is-hover").replace(/:focus-(visible|within)\b/g, ".is-focus").replace(/:active\b/g, ".is-active");
      out += `${selector} {${body}}\n`;
    }
    i = end;
  }
  return out;
}
const sheet = `${dist}showcase.css`;
const css = readFileSync(sheet, "utf8");
writeFileSync(sheet, `${css}\n/* States held for pictures */\n${held(css.replace(/\/\*[\s\S]*?\*\//g, ""))}`);

const { render } = createRequire(import.meta.url)(`${dist}render.cjs`);
rmSync(`${dist}render.cjs`);
const page = readFileSync(`${here}index.html`, "utf8").replaceAll("dist/", "").replaceAll("../src/", "../../src/");
writeFileSync(`${dist}static.html`, page.replace('<div id="root"></div>', `<div id="root" data-static>${render()}</div>`));
console.log(`built: ${pathToFileURL(`${here}index.html`).href}`);
