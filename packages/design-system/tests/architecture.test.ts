import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const src = join(root, "src");
/** From the base to the page. A file imports from its own layer or from one before it. */
const layers = ["tokens", "foundations", "theme", "primitives", "cartography", "components", "patterns"];

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]);
const all = files(src).filter(path => /\.(css|tsx?)$/.test(path)).map(path => ({ path, name: relative(src, path).split(sep).join("/"), text: readFileSync(path, "utf8") }));
const layerOf = (name: string) => layers.indexOf(name.split("/")[0] ?? "");
const code = all.filter(file => /\.tsx?$/.test(file.name));
const css = all.filter(file => file.name.endsWith(".css"));
const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const importsOf = (text: string) => [...withoutComments(text).matchAll(/(?:from\s+|import\s+|import\(\s*|@import\s+(?:url\()?)["'`]([^"'`]+)["'`]/g)].map(match => match[1] ?? "");

describe("structure of version 2", () => {
  it("has only known layers", () => {
    expect(all.filter(file => layerOf(file.name) < 0 && !file.name.endsWith(".d.ts")).map(file => file.name)).toEqual([]);
  });

  it("loads other files only by import", () => {
    expect(code.filter(file => /\brequire\(/.test(withoutComments(file.text))).map(file => file.name)).toEqual([]);
  });

  it("imports only towards the base, and nothing but React from outside", () => {
    const wrong = [...code, ...css].flatMap(file => importsOf(file.text).flatMap(specifier => {
      if (!specifier.startsWith(".")) {
        const allowed = /^(react|react-dom)(\/|$)/.test(specifier) || (file.name.startsWith("tokens/build") && specifier.startsWith("node:"));
        return allowed ? [] : [`${file.name}: ${specifier}`];
      }
      const target = relative(src, resolve(dirname(file.path), specifier)).split(sep).join("/");
      return target.startsWith("..") || layerOf(target) > layerOf(file.name) ? [`${file.name}: ${specifier}`] : [];
    }));
    expect(wrong).toEqual([]);
  });

  it("gives a page with nothing but signs no geometry of routes", () => {
    // Explore and Home load these in the browser. A bundler takes along what they import, so the way there must not exist.
    const reached = new Set<string>();
    const follow = (name: string) => {
      if (reached.has(name)) return;
      reached.add(name);
      const file = code.find(one => one.name === name);
      if (!file) return;
      const runtime = withoutComments(file.text).replace(/(?:import|export) type [^;]*;/g, "");
      for (const specifier of importsOf(runtime).filter(one => one.startsWith(".") && !one.endsWith(".css"))) {
        const target = relative(src, resolve(dirname(file.path), specifier)).split(sep).join("/");
        follow(code.find(one => one.name === `${target}.ts` || one.name === `${target}.tsx`)?.name ?? target);
      }
    };
    for (const name of ["step-sign.tsx", "marks.tsx", "drawing.tsx", "numbers.ts"]) follow(`cartography/${name}`);
    expect([...reached].filter(name => name.startsWith("cartography/")).sort()).toEqual(["cartography/drawing.tsx", "cartography/marks.tsx", "cartography/numbers.ts", "cartography/step-sign.tsx"]);
  });

  it("keeps color values in the tokens", () => {
    const outside = all.filter(file => !file.name.startsWith("tokens/")).flatMap(file =>
      [...withoutComments(file.text).matchAll(/#[0-9a-f]{3,8}\b(?![\w-])|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab|color)\(/gi)]
        .filter(match => !/href=\{?["'`]$/.test(withoutComments(file.text).slice(0, match.index)))
        .map(match => `${file.name}: ${match[0]}`));
    const named = all.filter(file => !file.name.startsWith("tokens/")).flatMap(file =>
      [...withoutComments(file.text).matchAll(/(?<![\w-])(?:fill|stroke|color|background(?:-color)?|border(?:-color)?)(?:=|:\s*)["']?([a-z]+)\b(?![\w(-])/g)]
        .filter(match => !/^(none|inherit|initial|unset|transparent|currentcolor|evenodd|string|solid|dashed)$/i.test(match[1] ?? ""))
        .map(match => `${file.name}: ${match[0]}`));
    expect([...outside, ...named]).toEqual([]);
  });

  it("leaves storage to the app and sends no style attributes", () => {
    // The theme reads and writes one key that the app gives it. Drawings use SVG attributes: the security policy allows no style attribute.
    const storage = code.filter(file => file.name !== "theme/theme.ts" && /\b(?:localStorage|sessionStorage|indexedDB)\b|document\.cookie/.test(withoutComments(file.text)));
    const style = code.filter(file => /\sstyle=|\bstyle:\s*\{|\.style\b/.test(withoutComments(file.text)));
    expect([...storage, ...style].map(file => file.name)).toEqual([]);
    expect(code.filter(file => file.name.startsWith("patterns/")).map(file => file.name)).toEqual([]);
  });

  it("uses !important only for reduced motion and hidden", () => {
    const wrong = css.flatMap(file => {
      const allowed = withoutComments(file.text)
        .replace(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/g, "")
        .replace(/\[hidden\]\s*\{[^}]*\}/g, "");
      return allowed.includes("!important") ? [file.name] : [];
    });
    expect(wrong).toEqual([]);
  });

  it("uses only custom properties that exist", () => {
    const text = all.map(file => file.text).join("\n");
    const declared = new Set([...text.matchAll(/(--[a-z][\w-]*)["']?\s*:/g)].map(match => match[1]));
    const used = new Set(css.flatMap(file => [...withoutComments(file.text).matchAll(/var\((--[\w-]+)\s*\)/g)].map(match => match[1])));
    expect([...used].filter(name => !declared.has(name))).toEqual([]);
  });

  it("exports files that exist, each by its own path, and never everything at once", () => {
    const { exports, dependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { exports: Record<string, string>; dependencies?: object };
    expect(Object.values(exports).filter(path => !existsSync(join(root, path)))).toEqual([]);
    expect(Object.keys(exports)).not.toContain(".");
    // Only these are for the package itself: imported by a part, or a tool.
    const inner = ["cartography/across.tsx", "cartography/large-route.css", "tokens/build.ts"];
    const patterns = css.map(file => file.name).filter(name => name.startsWith("patterns/"));
    const reachable = new Set(Object.values(exports).map(path => path.replace("./src/", "")));
    expect([...code.map(file => file.name), ...patterns].filter(name => !name.endsWith(".d.ts") && !inner.includes(name) && !reachable.has(name))).toEqual([]);
    expect(dependencies ?? {}).toEqual({});
    expect(all.filter(file => /(^|\/)index\.tsx?$/.test(file.name)).map(file => file.name)).toEqual([]);
  });
});
