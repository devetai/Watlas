import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { scale } from "../src/tokens/tokens";

const src = new URL("../src/", import.meta.url);
const files = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter(name => name.endsWith(".css"))
  .map(name => ({ name: name.replaceAll("\\", "/"), css: readFileSync(new URL(name.replaceAll("\\", "/"), src), "utf8").replace(/\/\*[\s\S]*?\*\//g, "") }));
/** Every match of the pattern whose first group is not allowed, with its file. */
const strangers = (pattern: RegExp, allowed: Set<string>) =>
  files.flatMap(({ name, css }) => [...css.matchAll(pattern)].filter(match => !allowed.has(match[1] ?? "")).map(match => `${name}: ${match[0]}`));

describe("values that cannot be custom properties come from the scale", () => {
  it("breakpoints: a query for less ends .01rem below", () => {
    const widths = Object.values(scale.breakpoint);
    const below = widths.map(width => `${(Number.parseFloat(width) - .01).toFixed(2)}rem`);
    expect(strangers(/@media[^{]*?\(min-width:\s*([^)]+)\)/g, new Set(widths))).toEqual([]);
    expect(strangers(/@media[^{]*?\(max-width:\s*([^)]+)\)/g, new Set(below))).toEqual([]);
  });

  it("layers", () => {
    expect(strangers(/z-index:\s*([^;]+);/g, new Set(Object.values(scale.layer).map(String)))).toEqual([]);
  });

  it("weights", () => {
    const weights = new Set(Object.values(scale.weight).map(String));
    expect(strangers(/font:\s*(?:italic\s+)?(\d{3})\b/g, weights)).toEqual([]);
    expect(strangers(/font-weight:\s*(\d{3});/g, weights)).toEqual([]);
  });

  it("durations are tokens", () => {
    const outside = files.filter(({ name }) => !name.startsWith("tokens/")).flatMap(({ name, css }) => css.match(/[\d.]+m?s\b(?=[\s;,])/g)?.map(value => `${name}: ${value}`) ?? []);
    expect(outside).toEqual([]);
  });

  it("nothing repeats by itself", () => {
    expect(files.filter(({ css }) => /\binfinite\b|animation-iteration-count/.test(css)).map(({ name }) => name)).toEqual([]);
  });
});
