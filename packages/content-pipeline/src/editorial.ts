import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { validateWorkflow, type Workflow } from "@watlas/contracts";
import { buildDiscovery, TAXONOMY, type Collection, type DiscoveryData, type DiscoveryWorkflow, type EditorialSection, type Guide } from "@watlas/search";
import { CONTENT_PATH, MAX_CONTENT_BYTES, MAX_CONTENT_FILES, MAX_WORKFLOWS, TRANSLATION_LOCALES, type TranslationLocale, contentFileLimit } from "./limits";
import type { Block } from "./restricted";
import { parseStep, rejectHiddenText } from "./text-safety";

// Editorial checks for authors and for the release gate. They add to the schema,
// graph and restricted-MDX validation and never replace it. Rules and rationale:
// docs/content/EDITORIAL_HANDBOOK.md.

export type Issue = { workflow: string; rule: string; message: string };
type Entry = { definition: Workflow; content: Record<string, Block[]> };
export type Draft = { files: Map<string, string>; workflows: Entry[]; discovery?: DiscoveryData; translations: Translations; issues: Issue[] };
/** What one language has: complete workflows, collections and guides. A page that is not here has no translation. */
export type Translation = { workflows: Entry[]; details: DiscoveryWorkflow[]; collections: Collection[]; guides: Guide[] };
export type Translations = Partial<Record<TranslationLocale, Translation>>;
/** Rules that a workflow is exempt from, by workflow ID. */
export type Exceptions = Readonly<Record<string, { exceptions?: string[] } | undefined>>;

export const MISTAKES_HEADING = "Lỗi thường gặp";
export const REFERENCES_HEADING = "Tham khảo";
/** The same two headings in a translation. The checks look for them. */
export const TRANSLATED_HEADINGS: Record<TranslationLocale, { mistakes: string; references: string }> = {
  en: { mistakes: "Common mistakes", references: "References" },
};
/** Rules a workflow may be exempt from, only to keep its published graph stable. */
export const EXEMPTABLE = ["decision", "checkpoint", "checkpoint-path", "node-count", "checklist"];
const SHINGLE = 6;
const MAX_SHARED = 0.15;
const PLACEHOLDER = /\b(?:TODO|TBD|FIXME|lorem ipsum|coming soon)\b|sẽ bổ sung sau|nội dung đang cập nhật/i;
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
      if (!stat.isFile() || !CONTENT_PATH.test(file)) throw new Error(`Unexpected content file ${file}. Xóa hoặc đổi tên tệp này. Nếu đó không phải thư mục nội dung, sửa --content= để trỏ tới thư mục có discovery.json`);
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
  for (const file of files.keys()) if (!CONTENT_PATH.test(file)) throw new Error(`Unexpected content file ${file}`);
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
  // The source comes first: a translation of something broken cannot be judged.
  const translated = discovery && !issues.length ? parseTranslations(files, workflows, discovery) : { translations: {}, issues: [] };
  return { files, workflows, discovery, translations: translated.translations, issues: [...issues, ...translated.issues] };
}

type Fields = Record<string, unknown>;
const isRecord = (value: unknown): value is Fields => value !== null && typeof value === "object" && !Array.isArray(value);
/** Exactly these keys: a missing one is untranslated text, another one is a mistake. */
function exact(value: unknown, keys: readonly string[], where: string): Fields {
  if (!isRecord(value)) throw new Error(`${where}: must be an object`);
  const missing = keys.filter(key => !Object.hasOwn(value, key));
  const unknown = Object.keys(value).filter(key => !keys.includes(key));
  if (missing.length) throw new Error(`${where}: not translated: ${missing.join(", ")}`);
  if (unknown.length) throw new Error(`${where}: not in the source: ${unknown.join(", ")}`);
  return value;
}
function words(value: unknown, where: string): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 2000) throw new Error(`${where}: invalid text`);
  return value;
}
function wordList(value: unknown, where: string, count?: number): string[] {
  if (!Array.isArray(value) || count !== undefined && value.length !== count) throw new Error(`${where}: must be a list${count === undefined ? "" : ` of ${count}, as in the source`}`);
  const items = value.map(item => words(item, where));
  if (new Set(items).size !== items.length) throw new Error(`${where}: the same text twice`);
  return items;
}

/** The graph, its IDs, times and versions stay those of the source. Only words are replaced. */
function translateWorkflow(source: Workflow, input: unknown): { definition: Workflow; prerequisites: unknown; outputs: unknown } {
  const text = exact(input, ["title", "summary", "aliases", "prerequisites", "outputs", "nodes"], "text.json");
  const nodes = exact(text.nodes, source.nodes.map(node => node.id), "nodes");
  const labels = (items: readonly { id: string }[], value: unknown, where: string) => {
    const translated = exact(value, items.map(item => item.id), where);
    return items.map(item => ({ ...item, label: words(translated[item.id], `${where}.${item.id}`) }));
  };
  const definition = {
    ...source, title: words(text.title, "title"), summary: words(text.summary, "summary"), aliases: wordList(text.aliases, "aliases"),
    nodes: source.nodes.map(node => {
      const own = exact(nodes[node.id], ["label", ...(node.options ? ["options"] : []), ...(node.checklist ? ["checklist"] : [])], node.id);
      return { ...node, label: words(own.label, `${node.id}.label`),
        ...(node.options && { options: labels(node.options, own.options, `${node.id}.options`) }),
        ...(node.checklist && { checklist: labels(node.checklist, own.checklist, `${node.id}.checklist`) }) };
    }),
  };
  return { definition: validateWorkflow(definition), prerequisites: text.prerequisites, outputs: text.outputs };
}

/** Parts of a step that a translation keeps, whatever its sentences look like. */
function shape(blocks: Block[]): Record<string, string> {
  const all = flatten(blocks);
  const of = (type: string) => all.filter(block => block.type === type);
  return {
    headings: of("heading").map(block => block.depth).join(" "), "code blocks": of("code").map(block => block.lang ?? "text").join(" "),
    components: of("component").map(block => block.name).join(" "), "external links": [...new Set(linksOf(blocks).filter(url => /^https?:/.test(url)))].sort().join(" "),
  };
}

function translateSections(source: readonly EditorialSection[] | undefined, value: unknown, where: string): EditorialSection[] | undefined {
  if (!source) return undefined;
  if (!Array.isArray(value) || value.length !== source.length) throw new Error(`${where}: must have the ${source.length} sections of the source`);
  return source.map((section, index) => {
    const own = exact(value[index], ["title", "paragraphs"], `${where} ${index + 1}`);
    return { ...section, title: words(own.title, where), paragraphs: wordList(own.paragraphs, `${where} ${index + 1}`, section.paragraphs.length) };
  });
}

/** Complete translations of a valid source. Whatever is incomplete is reported and left out, never filled with
 * Vietnamese. Whether a translation was reviewed is decided elsewhere: reviews.ts. */
export function parseTranslations(files: ReadonlyMap<string, string>, source: readonly Entry[], discovery: DiscoveryData): { translations: Translations; issues: Issue[] } {
  const translations: Translations = {};
  const issues: Issue[] = [];
  const json = (file: string) => {
    const text = files.get(file);
    if (text === undefined) throw new Error(`Missing ${file}`);
    const repeated = duplicateKeys(text);
    if (repeated.length) throw new Error(`Duplicate JSON keys: ${repeated.join(", ")}`);
    const value: unknown = JSON.parse(text);
    rejectHiddenText(value);
    return value;
  };
  for (const locale of TRANSLATION_LOCALES) {
    const report = (workflow: string, error: unknown) => issues.push({ workflow, rule: "translation", message: `${locale}: ${message(error)}` });
    const result: Translation = { workflows: [], details: [], collections: [], guides: [] };
    for (const { definition: original, content: vietnamese } of source) {
      const { id } = original;
      const unused = new Set([...files.keys()].filter(file => file.startsWith(`${id}/${locale}/`)));
      if (!unused.size) continue;
      const count = issues.length;
      try {
        unused.delete(`${id}/${locale}/text.json`);
        const { definition, prerequisites, outputs } = translateWorkflow(original, json(`${id}/${locale}/text.json`));
        const details = discovery.workflows.find(entry => entry.id === id);
        if (!details) throw new Error("No metadata of the source");
        const content: Record<string, Block[]> = Object.create(null);
        for (const node of original.nodes) {
          if (!node.contentFile) continue;
          const file = `${id}/${locale}/${node.contentFile}`;
          try {
            const text = files.get(file);
            if (text === undefined || !unused.delete(file)) throw new Error("not translated");
            content[node.id] = parseStep(text);
            const [before, after] = [shape(vietnamese[node.id] ?? []), shape(content[node.id] ?? [])];
            for (const [part, value] of Object.entries(before)) if (after[part] !== value) throw new Error(`${part} differ from the source: "${after[part]}" instead of "${value}"`);
          } catch (error) { report(id, new Error(`${node.contentFile}: ${message(error)}`)); }
        }
        for (const file of unused) report(id, new Error(`Orphan file ${file}`));
        const entry = { ...details, title: definition.title, summary: definition.summary, aliases: [...definition.aliases],
          prerequisites: wordList(prerequisites, "prerequisites", details.prerequisites.length), outputs: wordList(outputs, "outputs", details.outputs.length) };
        if (issues.length === count) { result.workflows.push({ definition, content }); result.details.push(entry); }
      } catch (error) { report(id, error); }
    }
    const pages = `discovery.${locale}.json`;
    if (files.has(pages)) try {
      const input = exact(json(pages), ["collections", "guides"], pages);
      const known = new Set(result.workflows.map(entry => entry.definition.id));
      const translate = <T extends Collection | Guide>(entries: readonly T[], value: unknown, kind: string): T[] => {
        if (!isRecord(value)) throw new Error(`${kind}: must be an object`);
        for (const id of Object.keys(value)) if (!entries.some(entry => entry.id === id)) report(id, new Error(`${kind}: not in the source`));
        return entries.flatMap(entry => {
          if (!Object.hasOwn(value, entry.id)) return [];
          try {
            const own = exact(value[entry.id], ["title", "summary", "aliases", ...(entry.sections ? ["sections"] : [])], entry.id);
            const listed = "workflowIds" in entry ? entry.workflowIds : [];
            const missing = [...new Set([...listed, ...(entry.sections ?? []).flatMap(section => section.workflowIds ?? [])])].filter(id => !known.has(id));
            if (missing.length) throw new Error(`leads to workflows without a translation: ${missing.join(", ")}`);
            const sections = translateSections(entry.sections, own.sections, `${entry.id} sections`);
            return [{ ...entry, title: words(own.title, entry.id), summary: words(own.summary, entry.id), aliases: wordList(own.aliases, entry.id), ...(sections && { sections }) }];
          } catch (error) { report(entry.id, error); return []; }
        });
      };
      result.collections = translate(discovery.collections, input.collections, "collections");
      result.guides = translate(discovery.guides, input.guides, "guides");
      const places = new Set(result.collections.map(entry => entry.id));
      for (const entry of [...result.collections, ...result.guides]) for (const id of (entry.sections ?? []).flatMap(section => section.collectionIds ?? [])) {
        if (!places.has(id)) report(entry.id, new Error(`leads to a collection without a translation: ${id}`));
      }
    } catch (error) { report("discovery.json", error); }
    if (result.workflows.length) translations[locale] = result;
    else if (files.has(pages)) report("discovery.json", new Error("No workflow is translated"));
  }
  return { translations, issues };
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

function lintWorkflow({ definition: workflow, content }: Entry, routes: ReadonlySet<string>, headings = { mistakes: MISTAKES_HEADING, references: REFERENCES_HEADING }): [string, string][] {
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
    const listed = section(blocks, headings.mistakes);
    if (listed) mistakes += flatten(listed).filter(block => block.type === "listItem").length;
    const references = section(blocks, headings.references);
    if (references && !linksOf(references).length) at("references", `"${headings.references}" has no link`);
  }
  check(mistakes >= 2, "common-mistakes", `Needs a "## ${headings.mistakes}" section with at least two items`);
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
  return [...issues, ...lintTranslations(draft, allowed)];
}

/** The languages that can open with the workflows, collections and guides that `accept` lets through. */
export function openTranslations(translations: Translations, accept: (key: string) => boolean): Translations {
  const result: Translations = {};
  for (const locale of TRANSLATION_LOCALES) {
    const all = translations[locale];
    if (!all) continue;
    const reviewed = (id: string) => accept(`${id}@${locale}`);
    const workflows = all.workflows.filter(entry => reviewed(entry.definition.id));
    const known = new Set(workflows.map(entry => entry.definition.id));
    let collections = reviewed("discovery.json") ? all.collections.filter(entry => entry.workflowIds.every(id => known.has(id))) : [];
    const leads = ({ sections = [] }: { sections?: EditorialSection[] }) => sections.every(section =>
      (section.workflowIds ?? []).every(id => known.has(id)) && (section.collectionIds ?? []).every(id => collections.some(entry => entry.id === id)));
    // One that waits can make another wait that leads to it.
    while (!collections.every(leads)) collections = collections.filter(leads);
    const guides = reviewed("discovery.json") ? all.guides.filter(leads) : [];
    // A language opens as a whole: with less than this its menus would lead to empty pages.
    if (!collections.length || !guides.length || TAXONOMY.domains.some(({ id }) => !workflows.some(entry => entry.definition.domain === id))) continue;
    result[locale] = { workflows, details: all.details.filter(entry => known.has(entry.id)), collections, guides };
  }
  return result;
}

/** Letters that only Vietnamese uses, or a whole word built like a Vietnamese syllable with an accent that other
 * languages use too (“không”, “là”, not “café”): text that nobody translated. */
const VIETNAMESE = /[\u0103\u0111\u0129\u0169\u01A1\u01B0\u1EA0-\u1EF9]|(?<!\p{L})(?!née(?!\p{L})|à(?:-| la ))(?=\p{L}*[àáâãèéêìíòóôõùúý])(?:ngh?|nh|gh|gi|kh|ph|qu|th|tr|ch|[bcdghklmnpqrstvx])?[aeiouyàáâãèéêìíòóôõùúý]{1,3}(?:ch|ng|nh|[cmnpt])?(?!\p{L})/iu;

/** A translation follows the same standard as the source, in its own language. */
function lintTranslations({ translations }: Draft, allowed: Exceptions): Issue[] {
  const issues: Issue[] = [];
  for (const locale of TRANSLATION_LOCALES) {
    const all = translations[locale];
    if (!all) continue;
    const routes = new Set([`/${locale}/`, ...["explore/", "collections/", "guides/", "my-workflows/", "about/", ...["ai", "development", "content-creation"].map(domain => `explore/${domain}/`)].map(page => `/${locale}/${page}`),
      ...all.workflows.map(entry => `/${locale}/workflows/${entry.definition.id}/`), ...all.collections.map(({ id }) => `/${locale}/collections/${id}/`), ...all.guides.map(({ id }) => `/${locale}/guides/${id}/`)]);
    const report = (workflow: string, rule: string, text: string) => issues.push({ workflow, rule, message: `${locale}: ${text}` });
    const untranslated = (id: string, value: unknown) => {
      const text = JSON.stringify(value).replace(/\\[nrt]/g, " ").normalize("NFC");
      const found = VIETNAMESE.exec(text);
      if (found) report(id, "untranslated", `Vietnamese text near "${text.slice(Math.max(0, found.index - 20), found.index + 20)}"`);
    };
    const titles = new Map<string, string>();
    for (const entry of all.workflows) {
      const { id, title } = entry.definition;
      const exempt = (allowed[id]?.exceptions ?? []).filter(rule => EXEMPTABLE.includes(rule));
      for (const [rule, text] of lintWorkflow(entry, routes, TRANSLATED_HEADINGS[locale])) if (!exempt.includes(rule)) report(id, rule, text);
      const details = all.details.find(item => item.id === id);
      untranslated(id, [entry.definition, entry.content, details?.prerequisites, details?.outputs]);
      const other = titles.get(title.toLowerCase());
      if (other) report(id, "duplicate-title", `Same title as ${other}`);
      titles.set(title.toLowerCase(), id);
      for (const item of [...details?.prerequisites ?? [], ...details?.outputs ?? []]) if (PLACEHOLDER.test(item)) report(id, "placeholder", `Placeholder metadata "${item}"`);
      if (realAddress(JSON.stringify([details?.prerequisites, details?.outputs]))) report(id, "sample-data", "text.json: address outside the example domains");
    }
    for (const { id, title, summary, aliases, sections = [] } of [...all.collections, ...all.guides]) {
      const text = [title, summary, ...aliases, ...sections.flatMap(part => [part.title, ...part.paragraphs])];
      untranslated(id, text);
      for (const item of text) if (PLACEHOLDER.test(item)) report(id, "placeholder", `Placeholder text "${item}"`);
      if (realAddress(text.join("\n"))) report(id, "sample-data", "Address outside the example domains");
    }
  }
  return issues;
}
