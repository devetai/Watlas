import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { alias, type ColorPair, color, component, fields, measure, primitive, scale } from "./tokens.ts";

const note = "/* Written by build.ts from tokens.ts: change it there, then run `pnpm design:tokens`. */";
const line = (name: string, value: string) => `  --${name}: ${value};`;

/** The text of `tokens.css`. */
export function tokensCss(): string {
  const colors = Object.entries<ColorPair>(color);
  const aliases = Object.entries<{ of: string; forced?: string }>(alias);
  const forced = [...colors, ...aliases].flatMap(([name, value]) => (value.forced ? [`  ${line(name, value.forced)}`] : []));
  return [
    note,
    "/* light-dark() reads the color-scheme of the element that uses the value, so a part of a page can have its own theme. */",
    ":root {",
    "  color-scheme: light dark;",
    "}",
    ...["light", "dark"].flatMap(theme => [`[data-theme="${theme}"] {`, `  color-scheme: ${theme};`, "}"]),
    ":root {",
    ...colors.map(([name, pair]) => line(name, `light-dark(${primitive.color[pair.light]}, ${primitive.color[pair.dark]})`)),
    ...aliases.map(([name, value]) => line(name, `var(--${value.of})`)),
    ...Object.entries(measure).map(([name, value]) => line(name, value)),
    "}",
    ...fields.flatMap(field => [`[data-field="${field}"] {`, line("route", `var(--${field})`), "}"]),
    "/* Smaller on a computer without a touch screen. A finger keeps the full size, and iPhones enlarge the page when a field has less than 16 px. */",
    `@media (min-width: ${scale.breakpoint.grid}) and (pointer: fine) and (not (any-pointer: coarse)) {`,
    "  :root {",
    `    font-size: ${primitive.compact};`,
    `  ${line("control", primitive.control.mouse)}`,
    "  }",
    "}",
    "@media (forced-colors: active) {",
    "  :root {",
    ...forced,
    "  }",
    "}",
    ""
  ].join("\n");
}

/** Every generated file: name and text. */
export function tokenFiles(): Record<string, string> {
  const parts = Object.entries<Record<string, string>>(component).map(([part, values]) => [
    `${part}.css`,
    [note, ":root {", ...Object.entries(values).map(([name, value]) => line(name, value)), "}", ""].join("\n")
  ]);
  return { "tokens.css": tokensCss(), ...Object.fromEntries(parts) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, text] of Object.entries(tokenFiles())) writeFileSync(new URL(name, import.meta.url), text);
}
