import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compareContent, resetNotice, withdrawnNotice } from "../../packages/content-pipeline/src/compare.ts";
import { lintContent, loadDraft } from "../../packages/content-pipeline/src/editorial.ts";
import { describeIssues } from "../../packages/content-pipeline/src/hints.ts";
import { assertAccepted, importReviewedContent } from "../../packages/content-pipeline/src/import-reviewed.ts";
import type { Reviews } from "../../packages/content-pipeline/src/reviews.ts";

process.on("uncaughtException", error => { console.error(error.message); process.exit(1); });
const root = fileURLToPath(new URL("../../", import.meta.url));
const source = resolve(process.argv[2] ?? "../watlas-workflows");
const revision = process.argv[3] ?? "";
const published = loadDraft(join(root, "content-release"));
const reviews = JSON.parse(readFileSync(join(root, "packages/content-pipeline/reviews.json"), "utf8")) as Reviews;
let toStamp: string[] = [];
let notices: string[] = [];
assertAccepted(source, revision);
const count = importReviewedContent(root, source, revision, candidate => {
  const draft = loadDraft(candidate);
  const { added, changed, pagesChanged, issues, ...rest } = compareContent(published.files, draft.files);
  const problems = [...lintContent(draft, reviews), ...issues];
  if (problems.length) throw new Error(`Nothing was imported.\n${describeIssues(problems)}`);
  notices = [resetNotice(rest.resets), withdrawnNotice(rest.withdrawn)].filter(Boolean);
  toStamp = [...added, ...changed, ...(pagesChanged ? ["discovery.json"] : []), ...rest.translations];
});
console.log(`Imported ${count} workflows from ${revision}`);
for (const notice of notices) console.log(`NOTICE: ${notice}`);
console.log(toStamp.length ? `Record their review with content:stamp: ${toStamp.join(" ")}` : notices.length ? "No new or changed text" : "No text changed");
