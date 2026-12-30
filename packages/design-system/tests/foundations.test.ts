import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { measure } from "../src/tokens/tokens";

const read = (name: string) => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const faces = [...read("foundations/fonts.css").matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body = ""]) => ({
  family: /font-family:\s*"?([^";]+)/.exec(body)?.[1],
  body
}));

describe("fonts", () => {
  it("come from this site or this computer, never from another host", () => {
    for (const { body } of faces) expect(body).toMatch(/src: (url\("\.\/fonts\/[\w-]+\.woff2"\) format\("woff2"\)|local\("[^"]+"\));/);
  });

  it("show text at once in a face that is fitted and named in the tokens", () => {
    for (const { family, body } of faces) {
      expect([measure.serif, measure.sans, measure.mono].join()).toContain(family);
      expect(body).toMatch(/font-display: swap|ascent-override/);
    }
  });
});

describe("patterns", () => {
  const names = readdirSync(new URL("../src/patterns/", import.meta.url)).map(file => file.replace(".css", ""));

  it("are the seven page layouts", () => {
    expect(names.sort()).toEqual(["collection", "desk", "detail", "discovery", "editorial", "reading", "workspace"]);
  });

  it.each(names)("%s names only its own classes and those of the frame", name => {
    const classes = [...read(`patterns/${name}.css`).matchAll(/\.([a-z][\w-]*)/g)].map(match => match[1] ?? "");
    expect(classes.filter(value => value !== name && !value.startsWith(`${name}-`) && value !== "crumbs")).toEqual([]);
  });

  it.each(names)("%s places in the twelve columns only where they exist", name => {
    // Nothing before the first query may name a column: below 60rem the grid has one.
    const narrow = read(`patterns/${name}.css`).split("@media")[0] ?? "";
    expect(narrow).not.toMatch(/grid-(column|area):/);
  });
});
