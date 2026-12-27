// Build step: tell the browser at once which scripts the interactive parts need.
// Otherwise it finds them one level after another, and on a slow network every
// level costs a full round trip while the controls stay disabled.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Static imports of a built chunk. Dynamic imports are left for when they are needed. */
export const staticImports = code => [...code.matchAll(/(?:^|[;}\s])(?:import|export)\s*(?:[\w$*{}\s,]+?from\s*)?["']\.\/([\w.-]+\.js)["']/g)].map(match => match[1]);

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
        for (const file of (await readdir(root, { recursive: true })).filter(name => name.endsWith(".html"))) {
          const path = join(root, file);
          await writeFile(path, addPreloads(await readFile(path, "utf8"), importsOf));
        }
      }
    }
  };
}
