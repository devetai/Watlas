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
/** Rules that a workflow is exempt from, by workflow ID. */
export type Exceptions = Readonly<Record<string, { exceptions?: string[] } | undefined>>;

export const MISTAKES_HEADING = "Lỗi thường gặp";
export const REFERENCES_HEADING = "Tham khảo";
/** Rules a workflow may be exempt from, only to keep its published graph stable. */
export const EXEMPTABLE = ["decision", "checkpoint", "checkpoint-path", "node-count", "checklist"];
const SHINGLE = 6;
const MAX_SHARED = 0.15;
const PLACEHOLDER = /\b(?:TODO|TBD|FIXME|lorem ipsum|coming soon)\b|sẽ bổ sung sau|nội dung đang cập nhật/i;
const path = /^(?:discovery\.json|[a-z][a-z0-9-]{0,63}\/(?:workflow\.json|vi\/[a-z][a-z0-9-]{0,63}\.mdx))$/;
// Domains that can never belong to a person or a company (RFC 2606 and 6761).
const address = /[\w.%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi;
const reserved = /@(?:.*\.)?(?:example\.(?:com|net|org)|example|invalid|test|localhost)$/i;
const message = (error: unknown) => {
  // Syntax errors of the MDX parser know their place.
  const place = (error as { line?: number; column?: number } | null) ?? {};
  return `${error instanceof Error ? error.message : String(error)}${place.line ? ` (line ${place.line}, column ${place.column})` : ""}`;
};

/** The contract names the broken rule; this names the nodes that an author has to look at. */
function graphPlaces(input: unknown): string {
  const { nodes, edges } = input as Workflow;
  if (!Array.isArray(nodes) || !Array.isArray(edges)) return "";
  const places: string[] = [];
  const repeated = (items: readonly { id: string }[] = []) => [...new Set(items.map(item => item.id).filter((id, i, all) => all.indexOf(id) !== i))];
  for (const id of [...repeated(nodes), ...repeated(edges)]) places.push(`"${id}" is used twice`);
  const reach = new Map<string, Set<string>>();
  const targets = (id: string) => edges.filter(edge => edge.source === id).map(edge => edge.target);
  for (const { id } of nodes) {
    const seen = new Set<string>();
    const queue = targets(id);
    for (let next = queue.pop(); next !== undefined; next = queue.pop()) if (!seen.has(next)) { seen.add(next); queue.push(...targets(next)); }
    reach.set(id, seen);
  }
  const start = nodes.find(node => node.type === "start")?.id;
  for (const node of nodes) {
    const next = edges.filter(edge => edge.source === node.id);
    for (const id of repeated(node.checklist ?? node.options)) places.push(`${node.id}: "${id}" is used twice`);
    if (node.type === "decision") {
      for (const { id } of node.options ?? []) if (next.filter(edge => edge.option === id).length !== 1) places.push(`${node.id}: option "${id}" has ${next.filter(edge => edge.option === id).length} edges`);
      if (new Set(next.map(edge => edge.target)).size !== next.length) places.push(`${node.id}: two options lead to the same node`);
    } else if (next.length !== (node.type === "end" ? 0 : 1)) places.push(`${node.id}: has ${next.length} outgoing edges`);
    else if (next.some(edge => edge.option !== undefined)) places.push(`${node.id}: only a decision has "option" on its edges`);
    if (reach.get(node.id)?.has(node.id)) places.push(`${node.id}: is part of a loop`);
    if (start && node.id !== start && !reach.get(start)?.has(node.id)) places.push(`${node.id}: no path leads here`);
  }
  return places.slice(0, 8).join("; ");
}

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

/** Every content file of a directory. Links, other names and oversized files are refused. */
export function readFiles(root: string): Map<string, string> {
  const files = new Map<string, string>();
  let bytes = 0;
  const walk = (relative: string) => {
    for (const name of readdirSync(join(root, relative)).sort()) {
      if (name === ".DS_Store" || name === "Thumbs.db") continue; // made by the system, ignored by Git
      const file = relative ? `${relative}/${name}` : name;
      const stat = lstatSync(join(root, file));
      if (stat.isDirectory()) { walk(file); continue; }
      bytes += stat.size;
      if (!stat.isFile() || !path.test(file)) throw new Error(`Unexpected content file ${file}. Xóa hoặc đổi tên tệp này. Nếu đó không phải thư mục nội dung, sửa --content= để trỏ tới thư mục có discovery.json`);
      if (stat.size > contentFileLimit(file) || bytes > MAX_CONTENT_BYTES || files.size >= MAX_CONTENT_FILES) throw new Error(`Content limits exceeded at ${file}`);
      files.set(file, new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(join(root, file))));
    }
  };
  walk("");
  return files;
}

/** Read an unpinned working directory and report every problem, not only the first. */
export const loadDraft = (root: string): Draft => parseDraft(readFiles(root));

/** The same for files that were read some other way, such as from a Git revision. */
export function parseDraft(files: Map<string, string>): Draft {
  for (const file of files.keys()) if (!path.test(file)) throw new Error(`Unexpected content file ${file}`);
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
      const input: unknown = JSON.parse(source);
      try { definition = validateWorkflow(input); } catch (error) {
        const places = message(error).startsWith("Schema") ? "" : graphPlaces(input);
        throw new Error(message(error) + (places && `. Look at ${places}`));
      }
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
    const known = Object.keys((metadata as { workflows?: object } | null)?.workflows ?? {});
    const missing = workflows.map(entry => entry.definition.id).filter(id => !known.includes(id));
    const unknown = known.filter(id => !directories.includes(id));
    if (missing.length) throw new Error(`No entry in "workflows" for ${missing.join(", ")}`);
    if (unknown.length) throw new Error(`Entry in "workflows" without a directory: ${unknown.join(", ")}`);
    // Metadata about a workflow that cannot be read is not wrong. It is checked when that one is fixed.
    if (workflows.length === directories.length) discovery = buildDiscovery(workflows.map(entry => entry.definition), metadata);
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

/** Sample data must not belong to anyone. */
const realAddress = (text: string) => [...text.matchAll(address)].some(([found]) => !found.startsWith("git@") && !reserved.test(found));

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
  const inventedOnly = (text: string, where: string) => {
    check(!realAddress(text), "sample-data", `${where}: address outside the example domains`);
  };
  inventedOnly(JSON.stringify(workflow), "workflow.json");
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
    inventedOnly(all.map(block => `${block.value ?? ""} ${block.url ?? ""} ${block.title ?? ""}`).join("\n"), node.contentFile ?? node.id);
    const listed = section(blocks, MISTAKES_HEADING);
    if (listed) mistakes += flatten(listed).filter(block => block.type === "listItem").length;
    const references = section(blocks, REFERENCES_HEADING);
    if (references && !linksOf(references).length) at("references", `"${REFERENCES_HEADING}" has no link`);
  }
  check(mistakes >= 2, "common-mistakes", `Needs a "## ${MISTAKES_HEADING}" section with at least two items`);
  return found;
}

/** All problems of a corpus. Exceptions are recorded outside the content, so that a
 * new workflow cannot exempt itself in its own files. */
export function lintContent(draft: Draft, allowed: Exceptions = {}): Issue[] {
  const issues = [...draft.issues];
  const { discovery, workflows } = draft;
  const routes = new Set(["/", "/vi/explore/", "/vi/collections/", "/vi/guides/", "/vi/my-workflows/", "/vi/about/",
    ...["ai", "development", "content-creation"].map(domain => `/vi/explore/${domain}/`),
    ...workflows.map(entry => `/vi/workflows/${entry.definition.id}/`), ...(discovery?.documents ?? []).map(document => document.href)]);
  for (const entry of workflows) {
    const { id } = entry.definition;
    const exempt = (allowed[id]?.exceptions ?? []).filter(rule => EXEMPTABLE.includes(rule));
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
      if (realAddress(JSON.stringify([w.prerequisites, w.outputs, w.aliases]))) report("sample-data", "discovery.json: address outside the example domains");
      if (!collected.has(w.id)) report("collection", "Not in any collection");
      if (w.relatedIds.length < 2) report("related", "Needs at least two related workflows");
      for (const item of [...w.prerequisites, ...w.outputs]) if (PLACEHOLDER.test(item)) report("placeholder", `Placeholder metadata "${item}"`);
      if (w.prerequisites.length < 2 || w.outputs.length < 2) report("metadata", "Needs at least two prerequisites and two outputs");
    }
    for (const { id, title, summary, aliases, ...entry } of [...discovery.collections, ...discovery.guides]) {
      const sections = "sections" in entry && entry.sections ? entry.sections.flatMap(part => [part.title, ...part.paragraphs]) : [];
      if (realAddress([title, summary, ...aliases, ...sections].join("\n"))) issues.push({ workflow: id, rule: "sample-data", message: "discovery.json: address outside the example domains" });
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
