// Authoring commands for reviewed content and its translations. The content directory is
// data: nothing in it is executed. See docs/content/EDITORIAL_HANDBOOK.md.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkLinks, compareDirectories, createDraft, finish, lintDirectory, outline, parseArguments } from "../../packages/content-pipeline/src/authoring.ts";
import { lintContent, loadDraft } from "../../packages/content-pipeline/src/editorial.ts";
import { localizeTranslations, openTranslations, serializeCatalog } from "../../packages/content-pipeline/src/index.ts";
import { checkReviews, contentDigest, dueReviews, translationKeys, type Review, type Reviews } from "../../packages/content-pipeline/src/reviews.ts";

// A mistake of the author is not a crash: show the message without the stack.
process.on("uncaughtException", error => { console.error(error.message); process.exit(1); });

const root = fileURLToPath(new URL("../../", import.meta.url));
const published = join(root, "content-release");
const reviewsPath = join(root, "packages/content-pipeline/reviews.json");
const catalogPath = join(root, "generated/catalog.json");
const [command, ...rest] = process.argv.slice(2);
// Options and the number of plain arguments of each command.
const known: Record<string, [string[], number]> = {
  new: [["content", "topic"], 3], lint: [["content"], 0], links: [["content"], 1], outline: [["content"], 1], compare: [["content"], 0],
  unstamp: [["content"], 0], preview: [["content", "port"], 0], due: [["date"], 0],
  stamp: [["content", "batch", "risk", "technical", "editorial", "review-by", "author", "technical-by", "editorial-by", "accepted-by", "proposal"], Number.POSITIVE_INFINITY],
};
const { options, values: args } = parseArguments(rest, ...(known[command ?? ""] ?? [[], 0]));
const content = resolve(options.get("content") ?? published);
const reviews = () => JSON.parse(readFileSync(reviewsPath, "utf8")) as Reviews;
const today = () => new Date().toISOString().slice(0, 10);

switch (command) {
  case "new": {
    const [id, domain, title] = args;
    if (!id || !domain || !title) throw new Error('Usage: content:new <id> <domain> "<title>" --topic=<topic> --content=<directory>');
    if (content === published) throw new Error("Write drafts outside the published content: pass --content=<directory>");
    console.log(createDraft(content, { id, domain, title, topic: options.get("topic") ?? "" }));
    break;
  }
  case "lint": {
    if (content !== published) { lintDirectory(content, reviews()); break; }
    const draft = loadDraft(content);
    finish([...lintContent(draft, reviews()), ...checkReviews(draft.files, draft.workflows.map(entry => entry.definition.id), reviews())],
      `Editorial checks passed for ${draft.workflows.length} published workflows, each with its recorded review`);
    break;
  }
  case "links": await checkLinks(content, args[0]); break;
  case "outline": {
    if (!args[0]) throw new Error("Usage: content:outline <id> [--content=<directory>]");
    console.log(outline(content, args[0]));
    break;
  }
  case "compare": compareDirectories(published, content); break;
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
    const [author, technical, editorial, accepted, proposal] = ["author", "technical-by", "editorial-by", "accepted-by", "proposal"].map(name => options.get(name));
    if (!args.length || !batch || !risk || !technicalReview || !editorialReview || !reviewBy || !author || !technical || !editorial || !accepted || !proposal) {
      throw new Error("Usage: content:stamp <id...> --batch= --risk=low|medium|high --technical=<date> --editorial=<date> --review-by=<date> " +
        "--author=<account> --technical-by=<account> --editorial-by=<account> --accepted-by=<maintainer> --proposal=<#issue|maintainer>");
    }
    const people = { author, technical, editorial, accepted, proposal };
    for (const date of [technicalReview, editorialReview]) if (date > today()) throw new Error(`Review date ${date} is in the future`);
    const draft = loadDraft(content);
    const all = reviews();
    for (const id of args) {
      const exceptions = all[id]?.exceptions;
      all[id] = { batch, digest: contentDigest(draft.files, id), technicalReview, editorialReview, reviewBy, freshnessRisk: risk,
        ...(exceptions ? { exceptions } : {}), people };
    }
    const issues = checkReviews(draft.files, draft.workflows.map(entry => entry.definition.id), all).filter(issue => args.includes(issue.workflow));
    if (!issues.length) writeFileSync(reviewsPath, `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a < b ? -1 : 1)), null, 2)}\n`);
    finish(issues, `Recorded ${args.length} review(s)`);
    break;
  }
  // A withdrawn translation leaves a record that fits nothing. Records of workflows stay: those cannot be withdrawn.
  case "unstamp": {
    const existing = translationKeys(loadDraft(content).files);
    const all = Object.entries(reviews());
    const orphans = all.map(([id]) => id).filter(id => id.includes("@") && !existing.includes(id));
    if (orphans.length) writeFileSync(reviewsPath, `${JSON.stringify(Object.fromEntries(all.filter(([id]) => !orphans.includes(id))), null, 2)}\n`);
    console.log(orphans.length ? `Removed the records of withdrawn translations: ${orphans.join(", ")}` : "Every record belongs to a translation");
    break;
  }
  case "preview": {
    const draft = loadDraft(content);
    if (draft.issues.length || !draft.discovery) { finish(draft.issues, ""); break; }
    // Local only: every build command regenerates this ignored file from the pinned release.
    mkdirSync(dirname(catalogPath), { recursive: true });
    writeFileSync(catalogPath, JSON.stringify({ schemaVersion: 1, locale: "vi", sourceRevision: "0".repeat(40), workflows: draft.workflows, discovery: draft.discovery,
      // Also what nobody has reviewed: this is where the reviewer reads it.
      translations: localizeTranslations(openTranslations(draft.translations, () => true)) }));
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
  default: throw new Error("Expected new, lint, outline, links, compare, preview, due, stamp or unstamp");
}
