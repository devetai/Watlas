import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { tokenFiles } from "../src/tokens/build";
import { alias, type ColorName, type ColorPair, color, component, measure, primitive } from "../src/tokens/tokens";

const folder = new URL("../src/tokens/", import.meta.url);
const files = tokenFiles();
const css = files["tokens.css"] ?? "";
const themes = ["light", "dark"] as const;
type Theme = (typeof themes)[number];

describe("generated files", () => {
  it("are current: run `pnpm design:tokens`", () => {
    const written = readdirSync(folder).filter(name => name.endsWith(".css"));
    expect(written.sort()).toEqual(Object.keys(files).sort());
    for (const name of written) expect(readFileSync(new URL(name, folder), "utf8").replaceAll("\r\n", "\n")).toBe(files[name]);
  });

  it("send no name of a raw value", () => {
    const names = [...Object.values(files).join("").matchAll(/^\s*(--[\w-]+):/gm)].map(match => match[1]);
    expect(names.filter(name => /^--(petrol|white|plum|green|ochre|red|rust|gray|black)\d*$/.test(name ?? ""))).toEqual([]);
  });

  it("stay small: every page carries tokens.css", () => {
    // Comments and white space do not reach the reader. The approved mockup took 893 bytes; the two sizes that the owner asked for add about 30,
    // the movements of ADR-027 about 40. 
    const minified = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "").replace(/([:,;{])\s+/g, "$1").replace(/\s+\{/g, "{");
    expect(gzipSync(minified, { level: 9 }).length).toBeLessThanOrEqual(980);
  });
});

describe("colors", () => {
  it("have a light and a dark value that exist, and both are sent", () => {
    for (const [name, pair] of Object.entries<ColorPair>(color)) {
      expect(primitive.color[pair.light], name).toBeDefined();
      expect(primitive.color[pair.dark], name).toBeDefined();
      expect(css).toContain(`--${name}: light-dark(${primitive.color[pair.light]}, ${primitive.color[pair.dark]});`);
    }
  });

  it("have a value in forced colors, except the veil, which the browser replaces", () => {
    expect(Object.entries<ColorPair>(color).filter(([, pair]) => !pair.forced).map(([name]) => name)).toEqual(["veil"]);
  });

  it("use every raw color, so none is left over", () => {
    const used = new Set(Object.values<ColorPair>(color).flatMap(pair => [primitive.color[pair.light], primitive.color[pair.dark]]));
    const parts = JSON.stringify(component);
    expect(Object.entries(primitive.color).filter(([, value]) => !used.has(value) && !parts.includes(value)).map(([name]) => name)).toEqual([]);
  });

  it("does not use one name twice", () => {
    const names = [color, alias, measure, ...Object.values(component)].flatMap(group => Object.keys(group));
    expect(names.length).toBe(new Set(names).size);
  });
});

/** Red, green, blue and opacity from 0 to 1. */
function channels(hex: string): [number, number, number, number] {
  const short = hex.length <= 5;
  const parts = hex.slice(1).match(short ? /./g : /../g) ?? [];
  const [r = 0, g = 0, b = 0, a = 1] = parts.map(part => Number.parseInt(short ? part + part : part, 16) / 255);
  return [r, g, b, a];
}
const over = (top: string, below: string) => {
  const [r, g, b, a] = channels(top);
  const under = channels(below);
  return [r, g, b].map((value, index) => value * a + (under[index] ?? 0) * (1 - a));
};
const luminance = (rgb: number[]) => {
  const [r = 0, g = 0, b = 0] = rgb.map(value => (value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4));
  return .2126 * r + .7152 * g + .0722 * b;
};
const ratio = (one: number[], other: number[]) => {
  const [low = 0, high = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (high + .05) / (low + .05);
};
const hex = (name: ColorName, theme: Theme) => primitive.color[color[name][theme]];
const solid = (value: string) => over(value, "#000");

type Pair = [front: ColorName, back: ColorName, where: string];
const grounds = ["ground", "surface", "tint"] as const;

/** Text of any size: 4.5:1. `--act`, `--route` and `--focus` have the values of the colors they follow. */
const text: Pair[] = [
  ...grounds.flatMap((back): Pair[] => [
    ["ink", back, "text"],
    ["muted", back, "secondary text; the label of a locked action on tint"],
    ["error", back, "message beside a field"],
    ["here", back, "place of the reader in words on the map"]
  ]),
  ...(["ground", "surface"] as const).flatMap(back => (["ai", "development", "content-creation"] as const).map((field): Pair => [field, back, "title of a field"])),
  ...(["ai", "development", "content-creation"] as const).map((field): Pair => ["on-field", field, "chosen field, filled"]),
  ["on-field", "ink", "main action"],
  ["on-field", "act-over", "main action under the pointer"],
  ["surface", "ink", "chosen side of a switch, current page number"],
  ["ground", "ink", "tooltip and toast"],
  ["on-band", "band", "header"]
];

/** Signs, lines that carry meaning, edges of controls, focus: 3:1. */
const signs: Pair[] = [
  ...grounds.map((back): Pair => ["edge", back, "edge of a control, link line, dash of a list"]),
  ...grounds.map((back): Pair => ["ink", back, "focus, edge of a checkbox, warning"]),
  ...(["ai", "development", "content-creation"] as const).map((field): Pair => [field, "tint", "line and stop of a route"]),
  ["surface", "edge", "tick in a locked checkbox that is done"],
  ["ground", "here", "core of the active stop on the ground"],
  ["surface", "here", "core of the active stop on the sheet"]
];

describe.each(themes)("contrast, %s", theme => {
  it.each(text)("text %s on %s: %s", (front, back) => {
    expect(ratio(solid(hex(front, theme)), solid(hex(back, theme)))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(signs)("sign %s on %s: %s", (front, back) => {
    expect(ratio(solid(hex(front, theme)), solid(hex(back, theme)))).toBeGreaterThanOrEqual(3);
  });

  it("text on the layers of the header", () => {
    const soft = primitive.color[theme === "light" ? "petrol200" : "petrol300"];
    for (const layer of [component.band["band-tint"], component.band["band-over"]]) {
      const back = over(layer, hex("band", theme));
      expect(ratio(solid(hex("on-band", theme)), back)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(solid(soft), back)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("the sign of a toast under the pointer", () => {
    expect(ratio(solid(hex("ground", theme)), over(component.toast["toast-over"], hex("ink", theme)))).toBeGreaterThanOrEqual(3);
  });
});

it("a filled cover keeps its light colors in both themes: white lines on the deep color", () => {
  for (const field of ["ai", "development", "content-creation"] as const) {
    expect(ratio(solid(hex("on-field", "light")), solid(hex(field, "light")))).toBeGreaterThanOrEqual(4.5);
  }
});
