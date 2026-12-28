// Checks a change that publishes content. CI runs it on every pull request and on main;
// a maintainer runs it from main on a fetched pull request, whose code is never executed.
// Usage: pnpm content:gate --base=<revision> [--head=<revision>] [--source=<content repository>]
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { finish, parseArguments } from "../../packages/content-pipeline/src/authoring.ts";
import { checkChange } from "../../packages/content-pipeline/src/gate.ts";

process.on("uncaughtException", error => { console.error(error.message); process.exit(1); });
const { options } = parseArguments(process.argv.slice(2), ["base", "head", "source"], 0);
const base = options.get("base");
if (!base) throw new Error("Usage: content:gate --base=<revision> [--head=<revision>] [--source=<content repository>]");
const source = options.get("source");
const { published, comparison, records, notices, issues } = checkChange(fileURLToPath(new URL("../../", import.meta.url)), base, options.get("head") ?? "HEAD", source && resolve(source));
if (comparison) {
  for (const kind of ["added", "changed", "removed"] as const) console.log(`${kind}: ${comparison[kind].join(", ") || "none"}`);
  console.log(`collections and guides: ${comparison.pagesChanged ? "changed" : "unchanged"}`);
  console.log(`translations: ${comparison.translations.join(", ") || "none"}`);
}
if (records.length) console.log(`review records: ${records.join(", ")}`);
const uncommitted = execFileSync("git", ["status", "--porcelain", "--", "content-release", "packages/content-pipeline"], { cwd: fileURLToPath(new URL("../../", import.meta.url)), encoding: "utf8" });
if (uncommitted && !options.has("head")) console.log("NOTICE: Files that are not committed were not judged");
for (const notice of notices) console.log(`NOTICE: ${notice}`);
if (published && !source) console.log("Not compared with the content repository. A maintainer adds --source=<content repository> before merging.");
finish(issues, published ? "Content gate passed: every changed text has a complete review record" : `Content gate passed: no published text in this change${records.length ? ", only review records" : ""}`);
