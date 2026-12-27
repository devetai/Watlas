// Authoring commands for reviewed Vietnamese content. The content directory is
// data: nothing in it is executed. See docs/content/EDITORIAL_HANDBOOK.md.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkReviews, contentDigest, dueReviews, lintContent, linksOf, loadDraft, type Issue, type Review, type Reviews } from "../../packages/content-pipeline/src/editorial.ts";
import { scaffoldWorkflow } from "../../packages/content-pipeline/src/scaffold.ts";
import { serializeCatalog } from "../../packages/content-pipeline/src/index.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const published = join(root, "content-release");
const reviewsPath = join(root, "packages/content-pipeline/reviews.json");
const catalogPath = join(root, "generated/catalog.json");
const [command, ...rest] = process.argv.slice(2);
const options = new Map<string, string>();
const args: string[] = [];
for (const arg of rest) {
  const match = /^--([a-z-]+)=(.*)$/.exec(arg);
  if (match) options.set(match[1] ?? "", match[2] ?? "");
  else args.push(arg);
}
// A mistyped option must not silently check the published content instead.
const known: Record<string, string[]> = {
  new: ["content"], lint: ["content"], links: ["content"], preview: ["content", "port"], due: ["date"],
  stamp: ["content", "batch", "risk", "technical", "editorial", "review-by"],
};
for (const [name, value] of options) {
  if (!known[command ?? ""]?.includes(name) || !value) throw new Error(`Unknown or empty option --${name}`);
}
const stray = args.find(arg => arg.startsWith("-") || (command !== "new" && command !== "stamp"));
if (stray) throw new Error(`Unexpected argument ${stray}. Write options as --name=value`);
const content = resolve(options.get("content") ?? published);
const reviews = () => JSON.parse(readFileSync(reviewsPath, "utf8")) as Reviews;
const today = () => new Date().toISOString().slice(0, 10);

function finish(issues: Issue[], success: string) {
  for (const { workflow, rule, message } of issues) console.error(`${workflow}: [${rule}] ${message}`);
  if (issues.length) { console.error(`${issues.length} problem(s)`); process.exitCode = 1; }
  else console.log(success);
}

/** Checks each distinct external URL. Uses the network, so it is not part of CI. */
async function checkLinks(): Promise<Issue[]> {
  const draft = loadDraft(content);
  const users = new Map<string, Set<string>>();
  for (const { definition, content: nodes } of draft.workflows) for (const blocks of Object.values(nodes)) for (const url of linksOf(blocks)) {
    if (/^https?:/.test(url)) users.set(url, (users.get(url) ?? new Set()).add(definition.id));
  }
  const queue = [...users.keys()];
  // Links in a file that cannot be read are not checked, so that is a failure too.
  const issues: Issue[] = [...draft.issues];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let url = queue.pop(); url !== undefined; url = queue.pop()) {
      let problem = "";
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "user-agent": "content-link-check", accept: "text/html,*/*" } });
          await response.body?.cancel();
          problem = response.ok ? "" : `HTTP ${response.status}`;
        } catch (error) { problem = error instanceof Error ? error.message : String(error); }
        if (!problem) break;
      }
      if (problem) for (const id of users.get(url) ?? []) issues.push({ workflow: id, rule: "broken-link", message: `${url} (${problem})` });
    }
  }));
  console.log(`Checked ${users.size} external URLs`);
  return issues;
}

switch (command) {
  case "new": {
    const [id, domain, title] = args;
    if (!id || !domain || !title) throw new Error('Usage: content:new <id> <domain> "<title>" --content=<directory>');
    if (content === published) throw new Error("Write drafts in the companion repository: pass --content=<directory>");
    const target = join(content, id);
    if (existsSync(target)) throw new Error(`${id} already exists`);
    const files = scaffoldWorkflow(id, domain, title);
    for (const [name, data] of files) {
      mkdirSync(dirname(join(target, name)), { recursive: true });
      writeFileSync(join(target, name), data, { flag: "wx" });
    }
    console.log(`Created ${files.size} files in ${target}. Add its metadata to discovery.json, then run content:lint.`);
    break;
  }
  case "lint": {
    const draft = loadDraft(content);
    const issues = lintContent(draft, reviews());
    if (content === published) issues.push(...checkReviews(draft.files, draft.workflows.map(entry => entry.definition.id), reviews()));
    finish(issues, `Editorial checks passed for ${draft.workflows.length} workflows in ${content}`);
    break;
  }
  case "links": finish(await checkLinks(), "No broken external link"); break;
  case "due": {
    const date = options.get("date") ?? today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new Error("--date must be YYYY-MM-DD");
    const due = dueReviews(reviews(), date);
    console.log(due.length ? `Due for review:\n${due.join("\n")}` : "No workflow is due for review");
    break;
  }
  // Record a completed review. The digest ties it to exactly this content.
  case "stamp": {
    const risk = options.get("risk") as Review["freshnessRisk"] | undefined;
    const batch = options.get("batch");
    const [technicalReview, editorialReview, reviewBy] = [options.get("technical"), options.get("editorial"), options.get("review-by")];
    if (!args.length || !batch || !risk || !technicalReview || !editorialReview || !reviewBy) {
      throw new Error("Usage: content:stamp <id...> --batch= --risk=low|medium|high --technical=<date> --editorial=<date> --review-by=<date>");
    }
    for (const date of [technicalReview, editorialReview]) if (date > today()) throw new Error(`Review date ${date} is in the future`);
    const draft = loadDraft(content);
    const all = reviews();
    for (const id of args) {
      const exceptions = all[id]?.exceptions;
      all[id] = { batch, digest: contentDigest(draft.files, id), technicalReview, editorialReview, reviewBy, freshnessRisk: risk, ...(exceptions ? { exceptions } : {}) };
    }
    const issues = checkReviews(draft.files, draft.workflows.map(entry => entry.definition.id), all).filter(issue => args.includes(issue.workflow));
    if (!issues.length) writeFileSync(reviewsPath, `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a < b ? -1 : 1)), null, 2)}\n`);
    finish(issues, `Recorded ${args.length} review(s)`);
    break;
  }
  case "preview": {
    const draft = loadDraft(content);
    if (draft.issues.length || !draft.discovery) { finish(draft.issues, ""); break; }
    // Local only: every build command regenerates this ignored file from the pinned release.
    mkdirSync(dirname(catalogPath), { recursive: true });
    writeFileSync(catalogPath, JSON.stringify({ schemaVersion: 1, locale: "vi", sourceRevision: "0".repeat(40), workflows: draft.workflows, discovery: draft.discovery }));
    const web = join(root, "apps/web");
    const manifest = createRequire(join(web, "package.json")).resolve("astro/package.json");
    const bin = join(dirname(manifest), (JSON.parse(readFileSync(manifest, "utf8")) as { bin: { astro: string } }).bin.astro);
    // Stay in the foreground: Astro detaches when it detects an agent, and the
    // published catalog would then be restored before the first page is viewed.
    const server = spawn(process.execPath, [bin, "dev", "--ignore-lock", "--host", "127.0.0.1", "--port", options.get("port") ?? "4321"], { cwd: web, stdio: "inherit" });
    for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill(signal));
    server.on("exit", code => {
      writeFileSync(catalogPath, serializeCatalog());
      process.exitCode = code ?? 0;
    });
    break;
  }
  default: throw new Error("Expected new, lint, links, due, stamp or preview");
}
