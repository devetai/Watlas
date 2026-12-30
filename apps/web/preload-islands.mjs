// Three build steps for the interactive parts.
// 1. Tell the browser at once which scripts they need.
// Otherwise it finds them one level after another, and on a slow network every
// level costs a full round trip while the controls stay disabled.
import { createHash } from "node:crypto";
import { readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { packStyles, shortenProperties } from "./pack-styles.mjs";

/** Static imports of a built chunk. Dynamic imports are left for when they are needed. */
export const staticImports = code => [...code.matchAll(/(?:^|[;}\s]|\*\/)(?:import|export)\s*(?:[\w$*{}\s,]+?from\s*)?["']\.\/([\w.-]+\.js)["']/g)].map(match => match[1]);

export function addPreloads(html, importsOf) {
  const wanted = new Set();
  const add = name => {
    if (wanted.has(name)) return;
    wanted.add(name);
    importsOf(name).forEach(add);
  };
  // Also the scripts the page names itself: it reaches those half a second later on slow 4G.
  for (const [, name] of html.matchAll(/ (?:component|renderer)-url="\/_astro\/([\w.-]+\.js)"/g)) add(name);
  const links = [...wanted].sort().map(name => `<link rel="modulepreload" href="/_astro/${name}">`).join("");
  return links ? html.replace("</head>", `${links}</head>`) : html;
}

/** 2. Astro writes the same loader of 4.9 KB into every page, 0.8 MB for the whole site. One file does it: browsers keep it, and pages need
 * one inline script less. It must not wait for the fonts, so it has a high priority. `defer` is early enough: the loader starts islands that already stand in the page. */
const loader = /<script>((?:(?!<\/script>)[\s\S])*customElements\.define\([`"']astro-island[`"'](?:(?!<\/script>)[\s\S])*)<\/script>/;

export function shareLoader(html, files) {
  const code = html.match(loader)?.[1];
  if (!code) {
    if (/<astro-island\b/.test(html)) throw new Error("Astro's island loader looks different: review shareLoader in preload-islands.mjs");
    return html;
  }
  const name = `island.${createHash("sha256").update(code).digest("base64url").slice(0, 8)}.js`;
  files.set(name, code);
  return html.replace(loader, `<script defer fetchpriority="high" src="/_astro/${name}"></script>`);
}

export default function preloadIslands() {
  return {
    name: "watlas-preload-islands",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const root = fileURLToPath(dir);
        const imports = new Map();
        for (const name of (await readdir(join(root, "_astro"))).filter(file => file.endsWith(".js"))) {
          imports.set(name, staticImports(await readFile(join(root, "_astro", name), "utf8")));
        }
        const importsOf = name => {
          if (!imports.has(name)) throw new Error(`Missing script ${name}`);
          return imports.get(name);
        };
        const shared = new Map();
        for (const file of (await readdir(root, { recursive: true })).filter(name => name.endsWith(".html"))) {
          const path = join(root, file);
          await writeFile(path, addPreloads(shareLoader(await readFile(path, "utf8"), shared), importsOf));
        }
        // 3. Few style sheets: see pack-styles.mjs.
        const read = async (folder, ending) => new Map(await Promise.all((await readdir(join(root, folder), { recursive: true }))
          .filter(name => name.endsWith(ending)).map(async name => [name, await readFile(join(root, folder, name), "utf8")])));
        const [html, css, scripts] = [await read("", ".html"), await read("_astro", ".css"), await read("_astro", ".js")];
        const packed = packStyles(html, shortenProperties(css, [...html.values(), ...scripts.values()]));
        for (const name of css.keys()) {
          if (packed.sheets.has(name)) continue;
          const user = [...scripts].find(([, code]) => code.includes(name))?.[0];
          if (user) throw new Error(`${user} loads ${name} later: import that style sheet in the page`);
          await rm(join(root, "_astro", name));
        }
        for (const [name, text] of packed.sheets) await writeFile(join(root, "_astro", name), text);
        for (const [name, text] of packed.pages) await writeFile(join(root, name), text);
        for (const [name, code] of shared) await writeFile(join(root, "_astro", name), code);
      }
    }
  };
}
