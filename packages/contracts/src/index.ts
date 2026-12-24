import { Ajv } from "ajv";
import schema from "./workflow.v1.schema.json" with { type: "json" };

type Named = { id: string; label: string };
export type ChecklistItem = Named & { required: boolean };
export type WorkflowNode = Named & (
  | { type: "start" | "end"; contentFile?: never; checklist?: never; options?: never }
  | { type: "action" | "checkpoint"; contentFile: string; checklist?: ChecklistItem[]; options?: never }
  | { type: "decision"; contentFile: string; options: Named[]; checklist?: never }
);
export type WorkflowEdge = { id: string; source: string; target: string; option?: string };
export type Workflow = {
  id: string;
  schemaVersion: 1;
  version: string;
  progressVersion: number;
  title: string;
  summary: string;
  domain: "ai" | "development" | "content-creation";
  estimatedMinutes: number;
  aliases: string[];
  entryNode: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
};

const ajv = new Ajv({ strict: true, ownProperties: true });
const validate = ajv.compile<Workflow>(schema);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function unique(ids: string[], scope: string) {
  assert(new Set(ids).size === ids.length, `Duplicate ${scope}`);
}

export function validateWorkflow(input: unknown): Workflow {
  if (!validate(input)) throw new Error(`Schema: ${ajv.errorsText(validate.errors)}`);
  const { nodes, edges, entryNode } = input;
  unique(nodes.map(n => n.id), "node ID");
  unique(edges.map(e => e.id), "edge ID");
  const starts = nodes.filter(n => n.type === "start");
  assert(starts.length === 1 && starts[0]?.id === entryNode, "Exactly one entry start required");
  assert(nodes.some(n => n.type === "end"), "At least one end required");

  const outgoing = new Map<string, WorkflowEdge[]>();
  for (const node of nodes) outgoing.set(node.id, []);
  for (const edge of edges) {
    const from = outgoing.get(edge.source);
    assert(from && outgoing.has(edge.target), `Unknown node in edge ${edge.id}`);
    assert(edge.target !== entryNode, "Start cannot have incoming edges");
    from.push(edge);
  }

  for (const node of nodes) {
    const next = outgoing.get(node.id) ?? [];
    if (node.type === "end") {
      assert(!next.length, "End cannot have outgoing edges");
    } else if (node.type === "decision") {
      const ids = node.options.map(o => o.id);
      unique(ids, "decision option");
      const mapped = new Set(next.map(e => e.option));
      assert(next.length === ids.length && ids.every(id => mapped.has(id)),
        "Each decision option needs exactly one outgoing edge");
      unique(next.map(e => e.target), "decision target");
    } else {
      assert(next.length === 1 && next[0]?.option === undefined,
        "Non-decision node needs one unconditional edge");
      unique((node.checklist ?? []).map(i => i.id), "checklist ID");
    }
  }

  // In a finite DAG where only ends have no successors, every path terminates at an end.
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(id: string) {
    assert(!visiting.has(id), "Cycle detected");
    if (visited.has(id)) return;
    visiting.add(id);
    for (const edge of outgoing.get(id) ?? []) visit(edge.target);
    visiting.delete(id);
    visited.add(id);
  }
  visit(entryNode);
  assert(visited.size === nodes.length, "Unreachable nodes");
  return input;
}
