// Checks a change that publishes content. CI runs it on every pull request and on main;
// a maintainer runs it from main on a fetched pull request, whose code is never executed.
// Usage: pnpm content:gate --base=<revision> [--head=<revision>]
import { fileURLToPath } from "node:url";
import { finish, parseArguments } from "../../packages/content-pipeline/src/authoring.ts";
import { checkChange } from "../../packages/content-pipeline/src/gate.ts";

process.on("uncaughtException", error => { console.error(error.message); process.exit(1); });
const { options } = parseArguments(process.argv.slice(2), ["base", "head"], 0);
const base = options.get("base");
if (!base) throw new Error("Usage: content:gate --base=<revision> [--head=<revision>]");
const { published, comparison, issues } = checkChange(fileURLToPath(new URL("../../", import.meta.url)), base, options.get("head") ?? "HEAD");
if (comparison) {
  for (const kind of ["added", "changed", "removed"] as const) console.log(`${kind}: ${comparison[kind].join(", ") || "none"}`);
  console.log(`collections and guides: ${comparison.pagesChanged ? "changed" : "unchanged"}`);
}
finish(issues, published ? "Content gate passed: every changed text has its review, accepted by a maintainer" : "Content gate passed: no published text in this change");
