// Deletes a folder made by size.mjs. Links are removed as links, so that the installed packages behind them stay.
import { existsSync, lstatSync, readdirSync, rmdirSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
const top = resolve(process.argv[2] ?? "."); if (!existsSync(join(top, "size.json")) && !existsSync(join(top, "scripts/quality/scale-budgets.mjs"))) throw new Error("Not a folder of size.mjs");
if (existsSync(join(top, ".git"))) throw new Error("This is a repository");
(function clear(dir) {
  for (const name of readdirSync(dir)) { const path = join(dir, name), s = lstatSync(path); if (s.isSymbolicLink()) { try { rmdirSync(path); } catch { unlinkSync(path); } } else if (s.isDirectory()) clear(path); else unlinkSync(path); }
  rmdirSync(dir);
})(top);
console.log(`deleted ${top}`);
