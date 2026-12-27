import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { validateWorkflow, type Workflow } from "@watlas/contracts";
import { buildDiscovery, type DiscoveryData } from "@watlas/search";
import { MAX_CONTENT_BYTES, MAX_CONTENT_FILES, MAX_WORKFLOWS, contentFileLimit } from "./limits";
import type { Block } from "./restricted";
import { parseStep, rejectHiddenText } from "./text-safety";

// Editorial checks for authors and for the release gate. They add to the schema,
// graph and restricted-MDX validation and never replace it. Rules and rationale:
// docs/content/EDITORIAL_HANDBOOK.md.

export type Issue = { workflow: string; rule: string; message: string };
type Entry = { definition: Workflow; content: Record<string, Block[]> };
export type Draft = { files: Map<string, string>; workflows: Entry[]; discovery?: DiscoveryData; issues: Issue[] };
export type Review = {
  batch: string;
  digest: string;
  technicalReview: string;
  editorialReview: string;
  reviewBy: string;
  freshnessRisk: "low" | "medium" | "high";
  exceptions?: string[];
};
export type Reviews = Record<string, Review>;

export const MISTAKES_HEADING = "Lỗi thường gặp";
export const REFERENCES_HEADING = "Tham khảo";
/** Rules a workflow may be exempt from, only to keep its published graph stable. */
export const EXEMPTABLE = ["decision", "checkpoint", "checkpoint-path", "node-count", "checklist"];
const SHINGLE = 6;
const MAX_SHARED = 0.15;
const PLACEHOLDER = /\b(?:TODO|TBD|FIXME|lorem ipsum|coming soon)\b|sẽ bổ sung sau|nội dung đang cập nhật/i;
const path = /^(?:discovery\.json|[a-z][a-z0-9-]{0,63}\/(?:workflow\.json|vi\/[a-z][a-z0-9-]{0,63}\.mdx))$/;
const message = (error: unknown) => error instanceof Error ? error.message : String(error);
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

/** JSON.parse silently keeps the last of two equal keys, which would hide a
 * duplicated workflow ID in discovery.json. */
export function duplicateKeys(source: string): string[] {
  // Malformed input fails here, in linear time; the scan below is quadratic on it.
  JSON.parse(source);
  const duplicates: string[] = [];
  const scopes: { keys?: Set<string>; expectKey: boolean }[] = [];
  for (const [token] of source.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\],]/g)) {
    const scope = scopes.at(-1);
    if (token === "{") scopes.push({ keys: new Set(), expectKey: true });
    else if (token === "[") scopes.push({ expectKey: false });
    else if (token === "}" || token === "]") scopes.pop();
    else if (token === ",") { if (scope?.keys) scope.expectKey = true; }
    else if (scope?.keys && scope.expectKey) {
      const key = JSON.parse(token) as string;
      if (scope.keys.has(key)) duplicates.push(key);
      scope.keys.add(key);
      scope.expectKey = false;
    }
  }
  return duplicates;
}

function readFiles(root: string): Map<string, string> {
  const files = new Map<string, string>();
  let bytes = 0;
  const walk = (relative: string) => {
    for (const name of readdirSync(join(root, relative)).sort()) {
      const file = relative ? `${relative}/${name}` : name;
      const stat = lstatSync(join(root, file));
      if (stat.isDirectory()) { walk(file); continue; }
      bytes += stat.size;
      if (!stat.isFile() || !path.test(file)) throw new Error(`Unexpected content file ${file}`);
      if (stat.size > contentFileLimit(file) || bytes > MAX_CONTENT_BYTES || files.size >= MAX_CONTENT_FILES) throw new Error(`Content limits exceeded at ${file}`);
      files.set(file, new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(join(root, file))));
    }
  };
  walk("");
  return files;
}

/** Read an unpinned working directory and report every problem, not only the first. */
export function loadDraft(root: string): Draft {
  const files = readFiles(root);
  const issues: Issue[] = [];
  const workflows: Entry[] = [];
  const directories = [...new Set([...files.keys()].filter(file => file.includes("/")).map(file => file.slice(0, file.indexOf("/"))))];
  if (directories.length > MAX_WORKFLOWS) throw new Error("Too many workflows");
  for (const id of directories) {
    const report = (rule: string, error: unknown) => issues.push({ workflow: id, rule, message: message(error) });
    let definition: Workflow;
    try {
      const source = files.get(`${id}/workflow.json`);
      if (source === undefined) throw new Error("Missing workflow.json");
      const repeated = duplicateKeys(source);
      if (repeated.length) throw new Error(`Duplicate JSON keys: ${repeated.join(", ")}`);
      definition = validateWorkflow(JSON.parse(source));
      rejectHiddenText(definition);
      if (definition.id !== id) throw new Error(`Workflow ID ${definition.id} differs from its directory`);
    } catch (error) { report("graph", error); continue; }
    const content: Record<string, Block[]> = Object.create(null);
    const unused = new Set([...files.keys()].filter(file => file.startsWith(`${id}/vi/`)));
    for (const node of definition.nodes) {
      if (!node.contentFile) continue;
      const file = `${id}/vi/${node.contentFile}`;
      try {
        const source = files.get(file);
        if (source === undefined || !unused.delete(file)) throw new Error("Missing or reused content file");
        content[node.id] = parseStep(source);
      } catch (error) { report("mdx", `${node.contentFile}: ${message(error)}`); }
    }
    for (const file of unused) report("mdx", `Orphan file ${file}`);
    workflows.push({ definition, content });
  }
  let discovery: DiscoveryData | undefined;
  try {
    const source = files.get("discovery.json");
    if (source === undefined) throw new Error("Missing discovery.json");
    const repeated = duplicateKeys(source);
    if (repeated.length) throw new Error(`Duplicate JSON keys: ${repeated.join(", ")}`);
    const metadata = JSON.parse(source);
    rejectHiddenText(metadata);
    discovery = buildDiscovery(workflows.map(entry => entry.definition), metadata);
  } catch (error) { issues.push({ workflow: "discovery.json", rule: "taxonomy", message: message(error) }); }
  return { files, workflows, discovery, issues };
}

const flatten = (blocks: Block[]): Block[] => blocks.flatMap(block => [block, ...flatten(block.children ?? [])]);
// Keep separate blocks apart: joined without a space, a word boundary disappears.
const containers = ["root", "list", "listItem", "component"];
/** Prose only. Code samples may legitimately contain words such as TODO. */
const prose = (block: Block): string => block.type === "break" ? "\n" : block.type === "text" ? block.value ?? "" :
  block.children ? block.children.map(prose).join(containers.includes(block.type) ? "\n" : "") : "";
const textOf = (blocks: Block[]) => blocks.map(prose).filter(Boolean).join("\n");

/** Blocks from a heading with this text up to the next heading of the same or a higher level. */
export function section(blocks: Block[], title: string): Block[] | undefined {
  const start = blocks.findIndex(block => block.type === "heading" && prose(block).trim() === title);
  if (start < 0) return undefined;
  const depth = blocks[start]?.depth ?? 2;
  const end = blocks.findIndex((block, index) => index > start && block.type === "heading" && (block.depth ?? 2) <= depth);
  return blocks.slice(start + 1, end < 0 ? undefined : end);
}

export function linksOf(blocks: Block[]): string[] {
  return flatten(blocks).flatMap(block => block.type === "link" && block.url ? [block.url] : []);
}

function shingles(entry: Entry): Set<string> {
  const words = textOf(Object.values(entry.content).flat()).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.slice(0, Math.max(0, words.length - SHINGLE + 1)).map((_, i) => words.slice(i, i + SHINGLE).join(" ")));
}

/** Every path to an end must pass a node of this type. */
function onEveryPath(workflow: Workflow, type: string): boolean {
  const byId = new Map(workflow.nodes.map(node => [node.id, node]));
  const seen = new Set<string>();
  const escapes = (id: string): boolean => {
    const node = byId.get(id);
    if (!node || node.type === type || seen.has(id)) return false;
    seen.add(id);
    return node.type === "end" || workflow.edges.some(edge => edge.source === id && escapes(edge.target));
  };
  return !escapes(workflow.entryNode);
}

function lintWorkflow({ definition: workflow, content }: Entry, routes: ReadonlySet<string>): [string, string][] {
  const found: [string, string][] = [];
  const check = (ok: boolean, rule: string, text: string) => { if (!ok) found.push([rule, text]); };
  const working = workflow.nodes.filter(node => node.type === "action" || node.type === "checkpoint");
  check(workflow.nodes.some(node => node.type === "decision"), "decision", "Needs at least one decision");
  check(workflow.nodes.some(node => node.type === "checkpoint"), "checkpoint", "Needs at least one checkpoint");
  check(onEveryPath(workflow, "checkpoint"), "checkpoint-path", "A branch reaches the end without a checkpoint");
  check(workflow.nodes.length >= 7 && workflow.nodes.length <= 14, "node-count", `${workflow.nodes.length} nodes; expected 7–14`);
  check(workflow.title.length <= 70, "text-length", "Title is longer than 70 characters");
  check(workflow.summary.length >= 60 && workflow.summary.length <= 240, "text-length", "Summary must be 60–240 characters");
  check(workflow.estimatedMinutes >= 15 && workflow.estimatedMinutes <= 120, "duration", "Estimated time must be 15–120 minutes");
  check(workflow.aliases.length >= 2, "aliases", "Needs at least two search aliases");
  for (const label of [workflow.title, workflow.summary, ...workflow.aliases, ...workflow.nodes.flatMap(node =>
    [node.label, ...(node.options ?? []).map(option => option.label), ...(node.checklist ?? []).map(item => item.label)])]) {
    if (PLACEHOLDER.test(label)) found.push(["placeholder", `Placeholder label "${label}"`]);
  }
  let mistakes = 0;
  for (const node of workflow.nodes) {
    const blocks = content[node.id];
    if (!blocks) continue;
    const all = flatten(blocks);
    const text = textOf(blocks);
    const at = (rule: string, detail: string) => found.push([rule, `${node.contentFile}: ${detail}`]);
    if (working.includes(node)) {
      if (!node.checklist?.some(item => item.required)) at("checklist", "Needs a required checklist item");
      if (!all.some(block => block.name === "ExpectedOutput")) at("expected-output", "Needs an ExpectedOutput block");
    }
    if (text.length < 200) at("substance", "Less than 200 characters of guidance");
    if (all.some(block => block.type === "heading" && block.depth === 1)) at("heading", "Starts below the page heading: use ## or lower");
    if (all.some(block => block.type === "code" && !block.lang)) at("code-language", "Code block without a language");
    const placeholder = PLACEHOLDER.exec([text, ...all.map(block => block.title ?? "")].join("\n"));
    if (placeholder) at("placeholder", `Placeholder text "${placeholder[0]}"`);
    for (const url of linksOf(blocks)) {
      if (url.startsWith("http:")) at("link", `Use https: ${url}`);
      else if (url.startsWith("#")) at("link", `Step content has no anchors: ${url}`);
      else if (url.startsWith("/") && !routes.has(url)) at("link", `Unknown internal page ${url}`);
    }
    const listed = section(blocks, MISTAKES_HEADING);
    if (listed) mistakes += flatten(listed).filter(block => block.type === "listItem").length;
    const references = section(blocks, REFERENCES_HEADING);
    if (references && !linksOf(references).length) at("references", `"${REFERENCES_HEADING}" has no link`);
  }
  check(mistakes >= 2, "common-mistakes", `Needs a "## ${MISTAKES_HEADING}" section with at least two items`);
  return found;
}

/** All problems of a corpus. Exceptions come from the review record, so that a
 * new workflow cannot exempt itself in its own files. */
export function lintContent(draft: Draft, reviews: Reviews = {}): Issue[] {
  const issues = [...draft.issues];
  const { discovery, workflows } = draft;
  const routes = new Set(["/", "/vi/explore/", "/vi/collections/", "/vi/guides/", "/vi/my-workflows/", "/vi/about/",
    ...["ai", "development", "content-creation"].map(domain => `/vi/explore/${domain}/`),
    ...workflows.map(entry => `/vi/workflows/${entry.definition.id}/`), ...(discovery?.documents ?? []).map(document => document.href)]);
  for (const entry of workflows) {
    const { id } = entry.definition;
    const exempt = (reviews[id]?.exceptions ?? []).filter(rule => EXEMPTABLE.includes(rule));
    for (const [rule, text] of lintWorkflow(entry, routes)) if (!exempt.includes(rule)) issues.push({ workflow: id, rule, message: text });
  }
  const titles = new Map<string, string>();
  for (const { definition: { id, title } } of workflows) {
    const key = title.normalize("NFC").toLowerCase();
    const other = titles.get(key);
    if (other) issues.push({ workflow: id, rule: "duplicate-title", message: `Same title as ${other}` });
    titles.set(key, id);
  }
  const sets = workflows.map(entry => ({ id: entry.definition.id, set: shingles(entry) }));
  for (const [i, a] of sets.entries()) for (const b of sets.slice(i + 1)) {
    const [small, large] = a.set.size <= b.set.size ? [a, b] : [b, a];
    let shared = 0;
    for (const item of small.set) if (large.set.has(item)) shared++;
    if (small.set.size && shared / small.set.size > MAX_SHARED) {
      issues.push({ workflow: small.id, rule: "duplicate-text", message: `${Math.round(shared / small.set.size * 100)}% of its phrases also appear in ${large.id}` });
    }
  }
  if (discovery) {
    const collected = new Set(discovery.collections.flatMap(collection => collection.workflowIds));
    for (const w of discovery.workflows) {
      const report = (rule: string, text: string) => issues.push({ workflow: w.id, rule, message: text });
      if (!collected.has(w.id)) report("collection", "Not in any collection");
      if (w.relatedIds.length < 2) report("related", "Needs at least two related workflows");
      for (const item of [...w.prerequisites, ...w.outputs]) if (PLACEHOLDER.test(item)) report("placeholder", `Placeholder metadata "${item}"`);
      if (w.prerequisites.length < 2 || w.outputs.length < 2) report("metadata", "Needs at least two prerequisites and two outputs");
    }
    for (const { id, title, summary, aliases, ...entry } of [...discovery.collections, ...discovery.guides]) {
      const sections = "sections" in entry && entry.sections ? entry.sections.flatMap(part => [part.title, ...part.paragraphs]) : [];
      for (const item of [title, summary, ...aliases, ...sections]) if (PLACEHOLDER.test(item)) issues.push({ workflow: id, rule: "placeholder", message: `Placeholder text "${item}"` });
    }
    const ids = new Map<string, string>();
    for (const { slug, kind } of discovery.documents) {
      const other = ids.get(slug);
      if (other) issues.push({ workflow: slug, rule: "duplicate-id", message: `Used by a ${other} and a ${kind}` });
      ids.set(slug, kind);
    }
  }
  return issues;
}

/** Identifies exactly what was reviewed: graph, step text and discovery metadata. */
export function contentDigest(files: ReadonlyMap<string, string>, id: string): string {
  const own = [...files].filter(([file]) => file.startsWith(`${id}/`)).sort(([a], [b]) => a < b ? -1 : 1);
  if (!own.length) throw new Error(`Unknown workflow ${id}`);
  const metadata = (JSON.parse(files.get("discovery.json") ?? "{}") as { workflows?: Record<string, unknown> }).workflows?.[id];
  return sha256(JSON.stringify([own.map(([file, data]) => [file, sha256(data)]), metadata ?? null]));
}

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

/** Every published workflow needs a review of exactly its current content. */
export function checkReviews(files: ReadonlyMap<string, string>, ids: readonly string[], reviews: Reviews): Issue[] {
  const issues: Issue[] = [];
  const report = (workflow: string, text: string) => issues.push({ workflow, rule: "review", message: text });
  for (const id of Object.keys(reviews)) if (!ids.includes(id)) report(id, "Review of an unknown workflow");
  for (const id of ids) {
    const review = Object.hasOwn(reviews, id) ? reviews[id] : undefined;
    if (!review) { report(id, "No recorded review"); continue; }
    if (review.digest !== contentDigest(files, id)) report(id, "Content changed after its recorded review");
    if (!isDate(review.technicalReview) || !isDate(review.editorialReview) || !isDate(review.reviewBy)) report(id, "Invalid review date");
    else if (review.reviewBy <= review.technicalReview || review.reviewBy <= review.editorialReview) report(id, "The next review must be after the last one");
    if (!review.batch || !["low", "medium", "high"].includes(review.freshnessRisk)) report(id, "Invalid batch or freshness risk");
    if (review.exceptions?.some(rule => !EXEMPTABLE.includes(rule))) report(id, "Exception for a rule that has none");
  }
  return issues;
}

/** Workflows whose next review date has come. Reported, never a build failure:
 * the same commit must build the same way on every day. */
export function dueReviews(reviews: Reviews, today: string): string[] {
  return Object.entries(reviews).filter(([, review]) => review.reviewBy <= today)
    .sort(([, a], [, b]) => a.reviewBy < b.reviewBy ? -1 : 1).map(([id, review]) => `${id} (${review.reviewBy})`);
}
