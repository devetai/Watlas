import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateWorkflow, type Workflow } from "@watlas/contracts";
import type { Block } from "./restricted";
import { parseStep, rejectHiddenText } from "./text-safety";
import snapshot from "../snapshot.json" with { type: "json" };
import release from "../release.json" with { type: "json" };
import recorded from "../reviews.json" with { type: "json" };
import { buildDiscovery, localizeDiscovery, TAXONOMY, type EditorialSection } from "@watlas/search";
import { parseTranslations, type Translations } from "./editorial";
import { CONTENT_PATH, MAX_CONTENT_BYTES, MAX_CONTENT_FILES, MAX_WORKFLOWS, TRANSLATION_LOCALES, contentFileLimit } from "./limits";
import { hasReview, PAGES, translationKey, type Reviews } from "./reviews";

export const fixtureRoot = fileURLToPath(new URL("../../../experiments/phase-0/fixtures/", import.meta.url));
export const releaseRoot = fileURLToPath(new URL("../../../content-release/", import.meta.url));
type DigestMap = Readonly<Record<string, string>>;
type Entry = { definition: Workflow; content: Record<string, Block[]> };
const utf8 = new TextDecoder("utf-8", { fatal: true });

// A private reviewed manifest is the allowlist. Never discover input by following links.
function readPinned(root: string, manifest: DigestMap, includeDiscovery = false): Map<string, string> {
  const paths = Object.keys(manifest).sort();
  if (!paths.length || paths.length > MAX_CONTENT_FILES || paths.filter(path => path.endsWith("/workflow.json")).length > MAX_WORKFLOWS) {
    throw new Error("Invalid snapshot size");
  }
  const directories = new Map<string, Set<string>>();
  for (const path of paths) {
    if (!CONTENT_PATH.test(path) || !includeDiscovery && !path.includes("/")) throw new Error(`Invalid manifest path ${path}`);
    let parent = "";
    for (const part of path.split("/")) {
      if (!directories.has(parent)) directories.set(parent, new Set());
      directories.get(parent)?.add(part);
      parent = parent ? `${parent}/${part}` : part;
    }
  }
  for (const [relative, expected] of directories) {
    const dir = join(root, relative);
    if (!lstatSync(dir).isDirectory() || realpathSync(dir) !== resolve(dir)) {
      throw new Error(`Invalid snapshot directory ${relative}`);
    }
    const actual = readdirSync(dir);
    if (actual.length !== expected.size || actual.some(name => !expected.has(name))) {
      throw new Error(`Snapshot file list mismatch ${relative}`);
    }
  }
  const files = new Map<string, string>();
  let bytes = 0;
  for (const path of paths) {
    const name = join(root, path);
    const stat = lstatSync(name);
    const limit = contentFileLimit(path);
    bytes += stat.size;
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > limit || bytes > MAX_CONTENT_BYTES) {
      throw new Error(`Invalid or oversized file ${path}`);
    }
    const data = readFileSync(name);
    if (createHash("sha256").update(data).digest("hex") !== manifest[path]) {
      throw new Error(`Snapshot digest mismatch ${path}`);
    }
    files.set(path, utf8.decode(data));
  }
  return files;
}

function parseEntries(files: Map<string, string>): Entry[] {
  const entries: Entry[] = [];
  const unused = new Set(files.keys());
  for (const [path, source] of files) {
    if (!path.endsWith("/workflow.json")) continue;
    const definition = validateWorkflow(JSON.parse(source));
    rejectHiddenText(definition);
    if (path !== `${definition.id}/workflow.json`) throw new Error("Workflow ID mismatch");
    unused.delete(path);
    const content: Record<string, Block[]> = Object.create(null);
    for (const node of definition.nodes) {
      if (!node.contentFile) continue;
      const local = `${definition.id}/vi/${node.contentFile}`;
      const text = files.get(local);
      if (!text || !unused.delete(local)) throw new Error(`Missing or reused content ${local}`);
      content[node.id] = parseStep(text);
    }
    entries.push({ definition, content });
  }
  if (!entries.length || unused.size) throw new Error("Incomplete snapshot or orphan files");
  return entries;
}

export function loadSnapshot(root = fixtureRoot, manifest: DigestMap = snapshot): Entry[] {
  return parseEntries(readPinned(root, manifest));
}

type Release = { sourceRevision: string; files: DigestMap };

/** Every file of the pinned release, checked. Translations are complete here, but perhaps not reviewed. */
export function loadRelease(root = releaseRoot, pin: Release = release) {
  if (!/^[a-f0-9]{40}$/.test(pin.sourceRevision)) throw new Error("Invalid reviewed source revision");
  const files = readPinned(root, pin.files, true);
  const metadata = files.get(PAGES);
  if (!metadata) throw new Error("Missing discovery metadata");
  const workflows = parseEntries(new Map([...files].filter(([path]) => /\/(?:workflow\.json$|vi\/)/.test(path))));
  const parsed = JSON.parse(metadata);
  rejectHiddenText(parsed);
  const discovery = buildDiscovery(workflows.map(entry => entry.definition), parsed);
  const { translations, issues } = parseTranslations(files, workflows, discovery);
  if (issues[0]) throw new Error(`Invalid translation ${issues[0].workflow}: ${issues[0].message}`);
  return { sourceRevision: pin.sourceRevision, workflows, discovery, translations, files };
}

/** Only what a person or an independent reviewer has read may be shown (ADR-021). The rest waits, and
 * a collection or guide waits with it when it leads to a workflow that waits. */
export function reviewedTranslations(files: ReadonlyMap<string, string>, translations: Translations, reviews: Reviews): Translations {
  return openTranslations(translations, key => hasReview(files, key, reviews));
}

/** The languages that can open with the workflows, collections and guides that `accept` lets through. */
export function openTranslations(translations: Translations, accept: (key: string) => boolean): Translations {
  const result: Translations = {};
  for (const locale of TRANSLATION_LOCALES) {
    const all = translations[locale];
    if (!all) continue;
    const reviewed = (id: string) => accept(translationKey(id, locale));
    const workflows = all.workflows.filter(entry => reviewed(entry.definition.id));
    const known = new Set(workflows.map(entry => entry.definition.id));
    let collections = reviewed(PAGES) ? all.collections.filter(entry => entry.workflowIds.every(id => known.has(id))) : [];
    const leads = ({ sections = [] }: { sections?: EditorialSection[] }) => sections.every(section =>
      (section.workflowIds ?? []).every(id => known.has(id)) && (section.collectionIds ?? []).every(id => collections.some(entry => entry.id === id)));
    // One that waits can make another wait that leads to it.
    while (!collections.every(leads)) collections = collections.filter(leads);
    const guides = reviewed(PAGES) ? all.guides.filter(leads) : [];
    // A language opens as a whole: with less than this its menus would lead to empty pages.
    if (!collections.length || !guides.length || TAXONOMY.domains.some(({ id }) => !workflows.some(entry => entry.definition.domain === id))) continue;
    result[locale] = { workflows, details: all.details.filter(entry => known.has(entry.id)), collections, guides };
  }
  return result;
}

export function loadCatalog(): Workflow[] {
  return loadRelease().workflows.map(entry => entry.definition);
}

/** `translations` as the site reads them. */
export const localizeTranslations = (translations: Translations) => Object.fromEntries(Object.entries(translations).map(([locale, { workflows, details, collections, guides }]) =>
  [locale, { workflows, discovery: localizeDiscovery(locale, details, collections, guides) }]));

export function serializeCatalog(root?: string, pin?: Release, reviews: Reviews = recorded as Reviews): string {
  const { files, translations, ...source } = loadRelease(root, pin);
  return `${JSON.stringify({ schemaVersion: 1, locale: "vi", ...source, translations: localizeTranslations(reviewedTranslations(files, translations, reviews)) }, null, 2)}\n`;
}
