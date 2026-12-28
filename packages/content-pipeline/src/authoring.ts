import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { lintContent, linksOf, loadDraft, type Exceptions, type Issue } from "./editorial";
import { compareContent, resetNotice, withdrawnNotice } from "./compare";
import { describeIssues } from "./hints";
import { addDraftMetadata, scaffoldWorkflow, type DraftOptions } from "./scaffold";

// Commands for authors, used by this repository and by the content repository.
// A content directory is data: nothing in it is executed.

/** Options are written as --name=value. A mistyped one must never check something else. */
export function parseArguments(args: readonly string[], known: readonly string[], positional: number) {
  const options = new Map<string, string>();
  const values: string[] = [];
  for (const arg of args) {
    const match = /^--([a-z-]+)=(.*)$/s.exec(arg);
    if (!match) { values.push(arg); continue; }
    const [, name = "", value = ""] = match;
    if (!known.includes(name) || !value) throw new Error(`Unknown or empty option --${name}`);
    options.set(name, value);
  }
  const stray = values.find((arg, index) => arg.startsWith("-") || index >= positional);
  if (stray !== undefined) throw new Error(`Unexpected argument ${stray}. Write options as --name=value`);
  return { options, values };
}

export function finish(issues: readonly Issue[], success: string): void {
  if (!issues.length) { console.log(success); return; }
  console.error(describeIssues(issues));
  process.exitCode = 1;
}

export function createDraft(content: string, draft: DraftOptions): string {
  const target = join(content, draft.id);
  const index = join(content, "discovery.json");
  if (existsSync(target)) throw new Error(`${draft.id} already exists`);
  if (!existsSync(index)) throw new Error(`${content} is not a content directory: it has no discovery.json`);
  const files = scaffoldWorkflow(draft.id, draft.domain, draft.title);
  const metadata = addDraftMetadata(readFileSync(index, "utf8"), draft);
  for (const [name, data] of files) {
    mkdirSync(dirname(join(target, name)), { recursive: true });
    writeFileSync(join(target, name), data, { flag: "wx" });
  }
  writeFileSync(index, metadata);
  return `Created ${files.size} files in ${target} and its entry in discovery.json. Write every TODO, then run content:lint.`;
}

export function lintDirectory(content: string, exceptions: Exceptions): void {
  const draft = loadDraft(content);
  finish(lintContent(draft, exceptions), `Editorial checks passed for ${draft.workflows.length} workflows in ${content}`);
}

/** What changed since another version, and whether readers keep addresses and progress. */
export function compareDirectories(base: string, content: string): void {
  const [before, after] = [loadDraft(base), loadDraft(content)];
  if (before.issues.length || after.issues.length) { finish([...before.issues, ...after.issues], ""); return; }
  const { added, changed, removed, pagesChanged, translations, withdrawn, resets, issues } = compareContent(before.files, after.files);
  for (const [label, ids] of [["Added", added], ["Changed", changed], ["Removed", removed]] as const) console.log(`${label}: ${ids.join(", ") || "none"}`);
  console.log(`Collections and guides: ${pagesChanged ? "changed" : "unchanged"}`);
  console.log(`Translations: ${translations.join(", ") || "none"}`);
  if (withdrawn.length) console.log(withdrawnNotice(withdrawn));
  if (resets.length) console.log(resetNotice(resets));
  finish(issues, resets.length ? "Addresses stay valid" : "Addresses and saved progress stay valid");
}

/** The path a reader follows, as text: for a proposal, a first look and a review. */
export function outline(content: string, id: string): string {
  const entry = loadDraft(content).workflows.find(({ definition }) => definition.id === id);
  if (!entry) throw new Error(`No readable workflow ${id}. Run content:lint first.`);
  const { definition: workflow } = entry;
  const label = (target: string) => workflow.nodes.find(node => node.id === target)?.label ?? target;
  const lines = [`${workflow.title} (${workflow.estimatedMinutes} phút)`, workflow.summary, ""];
  for (const node of workflow.nodes) {
    lines.push(`${node.label} [${node.type}, ${node.id}]`);
    for (const item of node.checklist ?? []) lines.push(`  ${item.required ? "bắt buộc" : "tùy chọn"}: ${item.label}`);
    for (const edge of workflow.edges.filter(edge => edge.source === node.id)) {
      const option = node.options?.find(item => item.id === edge.option)?.label;
      lines.push(`  ${option ? `nếu ${option}, tới` : "tới"} ${label(edge.target)}`);
    }
  }
  return lines.join("\n");
}

/** Checks each distinct external URL. Uses the network, so it is not part of CI. */
export async function checkLinks(content: string, only?: string): Promise<void> {
  const draft = loadDraft(content);
  if (only && !draft.workflows.some(({ definition }) => definition.id === only) && !draft.issues.some(issue => issue.workflow === only)) throw new Error(`Unknown workflow ${only}`);
  const users = new Map<string, Set<string>>();
  for (const { definition, content: nodes } of draft.workflows) for (const blocks of Object.values(nodes)) for (const url of linksOf(blocks)) {
    if (/^https?:/.test(url) && (!only || definition.id === only)) users.set(url, (users.get(url) ?? new Set()).add(definition.id));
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
  finish(issues, "No broken external link");
}
