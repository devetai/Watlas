import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { latin, vietnamese } from "../fonts/letters";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const folder = fileURLToPath(new URL("../src/foundations/fonts/", import.meta.url));
const css = ["fonts.css", "font-mono.css"].map(name => readFileSync(join(folder, "..", name), "utf8")).join("\n");
const fonts = readdirSync(folder).filter(name => name.endsWith(".woff2"));

const texts = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? texts(path) : /\.(mdx|json|tsx?|astro)$/.test(entry.name) ? [readFileSync(path, "utf8")] : [];
});

it("holds every letter that content and interface use", () => {
  const held = new Set([...latin, ...vietnamese, "\n", "\r", "\t"]);
  const used = new Set([...texts(join(root, "content-release")), ...texts(join(root, "apps/web/src"))].flatMap(text => [...text]));
  expect([...used].filter(letter => !held.has(letter))).toEqual([]);
});

it("asks for a Vietnamese file only for letters that the Latin file lacks", () => {
  const ranges = /unicode-range:\s*([^;]+);/.exec(css)?.[1]?.split(",").map(part => {
    const [from = "", to = from] = part.trim().slice(2).split("-");
    return [Number.parseInt(from, 16), Number.parseInt(to, 16)] as const;
  }) ?? [];
  const inside = (letter: string) => ranges.some(([from, to]) => (letter.codePointAt(0) ?? 0) >= from && (letter.codePointAt(0) ?? 0) <= to);
  expect([...vietnamese].filter(letter => !inside(letter))).toEqual([]);
  expect([...latin].filter(inside)).toEqual([]);
});

it("uses each file once and keeps all of them within the space that the site has left", () => {
  expect([...css.matchAll(/fonts\/([\w-]+\.woff2)/g)].map(match => match[1]).sort()).toEqual([...fonts].sort());
  expect(fonts.reduce((sum, name) => sum + statSync(join(folder, name)).size, 0)).toBeLessThan(152_000);
});

it("keeps the license of each font beside it", () => {
  for (const name of ["newsreader", "be-vietnam-pro", "ibm-plex-mono"]) expect(readFileSync(join(folder, `OFL-${name}.txt`), "utf8")).toContain("SIL Open Font License");
});
