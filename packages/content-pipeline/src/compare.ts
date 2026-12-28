import type { Workflow } from "@watlas/contracts";
import { openTranslations, parseDraft, type Issue } from "./editorial";
import { TRANSLATION_LOCALES } from "./limits";

// What a new version of the content does to addresses and to progress that readers
// saved in their browser. Rules: "Stable IDs" in docs/content/EDITORIAL_HANDBOOK.md.

export type Comparison = { added: string[]; changed: string[]; removed: string[]; pagesChanged: boolean; /** Translations whose review no longer holds, as <id>@<locale>. */ translations: string[]; /** Pages that another language shows now and would not show any more. A maintainer decides. */ withdrawn: string[]; /** Readers of these must start again. Only the owner may decide that. */ resets: string[]; issues: Issue[] };
type Files = ReadonlyMap<string, string>;
type Pages = { workflows?: Record<string, unknown>; collections?: { id: string }[]; guides?: { id: string }[] };

const idsOf = (files: Files) => [...files.keys()].flatMap(file => file.endsWith("/workflow.json") ? [file.slice(0, -"/workflow.json".length)] : []);
const own = (files: Files, id: string) => JSON.stringify([...files].filter(([file]) => file === `${id}/workflow.json` || file.startsWith(`${id}/vi/`)).sort(([a], [b]) => a < b ? -1 : 1));

/** Everything that saved progress refers to. Labels and text may change freely. */
function graph(workflow: Workflow): string {
  const byKey = (a: string[], b: string[]) => a.join(" ") < b.join(" ") ? -1 : 1;
  return JSON.stringify([workflow.entryNode,
    workflow.nodes.map(node => [node.id, node.type, ...(node.options ?? []).map(option => `option ${option.id}`).sort(),
      ...(node.checklist ?? []).map(item => `item ${item.id} ${item.required}`).sort()]).sort(byKey),
    workflow.edges.map(edge => [edge.source, edge.target, edge.option ?? ""]).sort(byKey)]);
}

function isNewer(next: string, previous: string): boolean {
  const [a, b] = [next, previous].map(version => version.split(".").map(Number)) as [number[], number[]];
  for (const [i, value] of a.entries()) if (value !== b[i]) return value > (b[i] ?? 0);
  return false;
}

/** Pages of the other languages, provided that all of them are reviewed. Too little closes a language as a whole. */
function shownPages(files: Files): string[] {
  if (!TRANSLATION_LOCALES.some(locale => files.has(`discovery.${locale}.json`))) return [];
  return Object.entries(openTranslations(parseDraft(new Map(files)).translations, () => true)).flatMap(([locale, { workflows, collections, guides }]) =>
    [...workflows.map(entry => entry.definition.id), ...collections.map(({ id }) => `collections/${id}`), ...guides.map(({ id }) => `guides/${id}`)].map(page => `${page}@${locale}`));
}

export const withdrawnNotice = (withdrawn: readonly string[]) => withdrawn.length ? `These pages disappear although people may have linked to them: ${withdrawn.join(", ")}. A maintainer must agree.` : "";
export const resetNotice = (resets: readonly string[]) => resets.length ? `Readers lose saved progress and start again: ${resets.join(", ")}. This needs the agreement of the owner.` : "";

/** Compare two sets of files that both passed parseDraft. */
export function compareContent(before: Files, after: Files): Comparison {
  const issues: Issue[] = [];
  const report = (workflow: string, rule: string, message: string) => issues.push({ workflow, rule, message });
  const [old, current] = [before, after].map(files => JSON.parse(files.get("discovery.json") ?? "{}") as Pages) as [Pages, Pages];
  const [oldIds, ids] = [idsOf(before), idsOf(after)];
  const removed = oldIds.filter(id => !ids.includes(id));
  const changed: string[] = [];
  const resets: string[] = [];
  for (const id of removed) report(id, "removed", "A published workflow was removed or renamed");
  for (const id of ids.filter(id => oldIds.includes(id))) {
    const text = own(before, id) !== own(after, id);
    if (!text && JSON.stringify(old.workflows?.[id]) === JSON.stringify(current.workflows?.[id])) continue;
    changed.push(id);
    if (!text) continue;
    const [was, now] = [before, after].map(files => JSON.parse(files.get(`${id}/workflow.json`) ?? "") as Workflow) as [Workflow, Workflow];
    if (!isNewer(now.version, was.version)) report(id, "version", `Version ${now.version} is not newer than the published ${was.version}`);
    if (now.progressVersion > was.progressVersion) {
      resets.push(id);
      if (Number(now.version.split(".")[0]) <= Number(was.version.split(".")[0])) report(id, "version", "progressVersion went up, so the first number of version must too");
    }
    if (now.progressVersion < was.progressVersion) report(id, "graph-change", "progressVersion went back");
    else if (graph(was) !== graph(now) && now.progressVersion === was.progressVersion) {
      report(id, "graph-change", "Nodes, options, checklist items or connections changed, but progressVersion did not");
    }
  }
  for (const kind of ["collections", "guides"] as const) for (const { id } of old[kind] ?? []) {
    if (!current[kind]?.some(entry => entry.id === id)) report(id, "removed", `A published page was removed or renamed (${kind})`);
  }
  // A translation has no version and no graph of its own: it appears, changes or is withdrawn.
  const translations: string[] = [];
  const [shown, showing] = [before, after].map(shownPages) as [string[], string[]];
  const withdrawn = [...TRANSLATION_LOCALES.filter(locale => shown.some(page => page.endsWith(`@${locale}`)) && !showing.some(page => page.endsWith(`@${locale}`)))
    .map(locale => `every page in "${locale}"`), ...shown.filter(page => !showing.includes(page))];
  for (const locale of TRANSLATION_LOCALES) {
    const translated = (files: Files, id: string) => JSON.stringify([...files].filter(([file]) => file.startsWith(`${id}/${locale}/`)).sort(([a], [b]) => a < b ? -1 : 1));
    for (const id of ids) {
      const [was, now] = [translated(before, id), translated(after, id)];
      if (now !== "[]" && (was !== now || changed.includes(id))) translations.push(`${id}@${locale}`);
    }
    const name = `discovery.${locale}.json`;
    if (after.has(name) && (before.get(name) !== after.get(name) || JSON.stringify([old.collections, old.guides]) !== JSON.stringify([current.collections, current.guides]))) translations.push(`discovery.json@${locale}`);
  }
  const pages = ({ collections, guides }: Pages) => JSON.stringify([collections, guides]);
  return { added: ids.filter(id => !oldIds.includes(id)), changed, removed, pagesChanged: pages(old) !== pages(current), translations, withdrawn, resets, issues };
}
