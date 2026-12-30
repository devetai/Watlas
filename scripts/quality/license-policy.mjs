// Licenses of installed packages. A license outside this list needs a decision before
// the package is used: see docs/community/IP_AUDIT.md. Offline; part of `pnpm check`.
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const allowed = new Set(["MIT", "ISC", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0", "BlueOak-1.0.0", "CC0-1.0", "0BSD", "MIT OR Apache-2.0"]);
/** Weak copyleft, accepted for build and test tools that are neither shipped nor changed. axe-core: owner's decision of 30 December 2026 (ADR-026). */
const buildTools = [["MPL-2.0", /^(?:lightningcss(?:-.+)?|axe-core)$/], ["LGPL-3.0-or-later", /^@img\/sharp-libvips-/], ["Apache-2.0 AND LGPL-3.0-or-later", /^@img\/sharp-/], ["Apache-2.0 AND LGPL-3.0-or-later AND MIT", /^@img\/sharp-/]];

export const disallowed = report => Object.entries(report).flatMap(([license, packages]) => allowed.has(license) ? []
  : packages.filter(({ name }) => !buildTools.some(([id, tool]) => id === license && tool.test(name))).map(({ name, versions }) => `${name} ${versions.join(", ")}: ${license}`));

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const report = JSON.parse(execFileSync("pnpm", ["licenses", "list", "--json"], { encoding: "utf8", maxBuffer: 32_000_000, shell: process.platform === "win32" }));
  const found = disallowed(report);
  if (found.length) { console.error(`License without a decision:\n${found.join("\n")}`); process.exitCode = 1; }
  else console.log(`License policy PASS (${Object.values(report).flat().length} packages)`);
}
