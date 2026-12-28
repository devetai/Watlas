import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { LICENSE_EXCEPTIONS } from "./license-exceptions";

const read = (path: string) => readFileSync(new URL(`../../../../${path}`, import.meta.url), "utf8");

it("names on its own page every passage that the licenses leave out", () => {
  for (const path of ["LICENSE", "companion/LICENSE"]) {
    const exceptions = read(path).split("Exceptions.")[1]?.split("Credit for the texts")[0] ?? "";
    const ids = [...exceptions.matchAll(/in `([a-z0-9-]+)`/g)].map(match => match[1] ?? "");
    expect(Object.keys(LICENSE_EXCEPTIONS).sort(), path).toEqual(ids.sort());
  }
  for (const [id, { vi: text }] of Object.entries(LICENSE_EXCEPTIONS)) {
    const step = /“(.+)”/.exec(text)?.[1];
    if (step) expect(read(`content-release/${id}/workflow.json`)).toContain(`"label": "${step}"`);
  }
});
