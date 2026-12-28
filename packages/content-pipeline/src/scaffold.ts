import { validateWorkflow, type Workflow } from "@watlas/contracts";
import { TAXONOMY } from "@watlas/search";
import { MISTAKES_HEADING, REFERENCES_HEADING } from "./editorial";

/** Files of a new draft: a valid graph in the house structure. The step text is
 * marked TODO on purpose, so content:lint fails until every step is written. */
export function scaffoldWorkflow(id: string, domain: string, title: string): Map<string, string> {
  const required = (item: string) => [{ id: item, label: "TODO: kết quả kiểm chứng được", required: true }];
  const nodes = [
    { id: "start", type: "start", label: "Bắt đầu" },
    { id: "define-goal", type: "action", label: "TODO: xác định mục tiêu và đầu vào", contentFile: "define-goal.mdx", checklist: required("goal") },
    { id: "collect-evidence", type: "action", label: "TODO: thu thập dữ kiện", contentFile: "collect-evidence.mdx", checklist: required("evidence") },
    { id: "choose-path", type: "decision", label: "TODO: câu hỏi quyết định?", contentFile: "choose-path.mdx",
      options: [{ id: "option-a", label: "TODO: trường hợp A" }, { id: "option-b", label: "TODO: trường hợp B" }] },
    { id: "do-option-a", type: "action", label: "TODO: thực hiện theo A", contentFile: "do-option-a.mdx", checklist: required("result-a") },
    { id: "do-option-b", type: "action", label: "TODO: thực hiện theo B", contentFile: "do-option-b.mdx", checklist: required("result-b") },
    { id: "verify", type: "checkpoint", label: "TODO: kiểm chứng kết quả", contentFile: "verify.mdx", checklist: required("verified") },
    { id: "hand-over", type: "action", label: "TODO: bàn giao", contentFile: "hand-over.mdx", checklist: required("handed-over") },
    { id: "end", type: "end", label: "Hoàn thành" },
  ];
  const links = [["start", "define-goal"], ["define-goal", "collect-evidence"], ["collect-evidence", "choose-path"],
    ["choose-path", "do-option-a", "option-a"], ["choose-path", "do-option-b", "option-b"],
    ["do-option-a", "verify"], ["do-option-b", "verify"], ["verify", "hand-over"], ["hand-over", "end"]];
  const workflow = validateWorkflow({
    id, schemaVersion: 1, version: "1.0.0", progressVersion: 1, title, summary: "TODO: kết quả người đọc có được, trong 60–240 ký tự.",
    domain, estimatedMinutes: 45, aliases: [], entryNode: "start", nodes,
    edges: links.map(([source, target, option], i) => ({ id: `edge-${i + 1}`, source, target, ...(option ? { option } : {}) })),
  } satisfies Record<keyof Workflow, unknown>);
  const files = new Map([["workflow.json", `${JSON.stringify(workflow, null, 2)}\n`]]);
  for (const node of workflow.nodes) {
    if (!node.contentFile) continue;
    const parts = ["## TODO: việc cần làm ở bước này", "TODO: cách làm và một ví dụ cụ thể."];
    if (node.type === "checkpoint") parts.push(`## ${MISTAKES_HEADING}`, "- TODO: lỗi và cách tránh.\n- TODO: lỗi và cách tránh.");
    if (node.id === "hand-over") parts.push(`## ${REFERENCES_HEADING}`, "TODO: liên kết chính thức, hoặc xóa mục này nếu không cần.");
    if (node.type !== "decision") parts.push("<ExpectedOutput>", "TODO: thứ người đọc có trong tay sau bước này.", "</ExpectedOutput>");
    files.set(`vi/${node.contentFile}`, `${parts.join("\n\n")}\n`);
  }
  return files;
}

export type DraftOptions = { id: string; domain: string; title: string; topic: string };

/** discovery.json with an entry for the draft. Its codes are valid from the start, so that
 * the checks report what is still to be written instead of stopping at the first problem. */
export function addDraftMetadata(source: string, { id, domain, topic }: DraftOptions): string {
  const topics = TAXONOMY.topics.filter(item => item.domain === domain).map(item => item.id);
  if (!topics.includes(topic)) throw new Error(`Choose a topic of ${domain} with --topic=: ${topics.join(", ")}`);
  const metadata = JSON.parse(source) as { workflows: Record<string, unknown> };
  if (Object.hasOwn(metadata.workflows, id)) throw new Error(`${id} already has metadata in discovery.json`);
  metadata.workflows[id] = {
    topic, secondaryTopics: [], difficulty: "intermediate", intents: [TAXONOMY.intents[0]?.id],
    audiences: [domain === "content-creation" ? "tech-creator" : "developer"], tags: [], tools: [], relatedIds: [],
    prerequisites: ["TODO: thứ người đọc cần có trước khi bắt đầu"], outputs: ["TODO: kết quả người đọc mang về"],
  };
  return `${JSON.stringify(metadata, null, 2)}\n`;
}
