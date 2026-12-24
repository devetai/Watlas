import type { Workflow, WorkflowNode } from "@watlas/contracts";
export type { Workflow, WorkflowNode } from "@watlas/contracts";

export type Session = {
  storageVersion: 1;
  workflowId: string;
  workflowVersion: string;
  progressVersion: number;
  graphSignature: string;
  status: "in-progress" | "completed";
  activeNodeId: string;
  completedNodeIds: string[];
  decisions: Record<string, string>;
  checklist: Record<string, boolean>;
  checkpoints: Record<string, boolean>;
};

export type Action =
  | { type: "toggle"; nodeId: string; itemId: string; checked: boolean }
  | { type: "confirm"; nodeId: string; checked: boolean }
  | { type: "complete"; nodeId: string }
  | { type: "choose"; nodeId: string; optionId: string };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function nodeOf(w: Workflow, id: string): WorkflowNode {
  const node = w.nodes.find(n => n.id === id);
  assert(node, `Unknown node: ${id}`);
  return node;
}

export const itemKey = (nodeId: string, itemId: string) => `${nodeId}.${itemId}`;
export const outgoing = (w: Workflow, id: string) => w.edges.filter(e => e.source === id);

function successor(w: Workflow, id: string, option?: string): string {
  const edges = outgoing(w, id).filter(e => e.option === option);
  assert(edges.length === 1 && edges[0], "Missing or ambiguous successor");
  return edges[0].target;
}

export function selectedPath(w: Workflow, decisions: Record<string, string>): string[] {
  const path: string[] = [];
  let id = w.entryNode;
  while (true) {
    assert(!path.includes(id), "Cycle in selected path");
    path.push(id);
    const node = nodeOf(w, id);
    if (node.type === "end") return path;
    if (node.type === "decision" && !Object.hasOwn(decisions, id)) return path;
    id = successor(w, id, node.type === "decision" ? decisions[id] : undefined);
  }
}

// Compare execution semantics exactly, ignoring localized text, ordering and presentation IDs.
function graphSignature(w: Workflow): string {
  const nodes = w.nodes.map(n => JSON.stringify([
    n.id, n.type, n.checklist?.map(i => [i.id, i.required]).sort() ?? [],
  ])).sort();
  const edges = w.edges.map(e => [e.source, e.option ?? "", e.target]).sort();
  return JSON.stringify([w.schemaVersion, w.entryNode, nodes, edges]);
}

function position(w: Workflow, activeNodeId: string): Pick<Session, "activeNodeId" | "status"> {
  const node = nodeOf(w, activeNodeId);
  return { activeNodeId, status: node.type === "end" ? "completed" : "in-progress" };
}

export function start(w: Workflow): Session {
  return {
    storageVersion: 1, workflowId: w.id, workflowVersion: w.version,
    progressVersion: w.progressVersion, graphSignature: graphSignature(w),
    ...position(w, successor(w, w.entryNode)),
    completedNodeIds: [], decisions: {}, checklist: {}, checkpoints: {},
  };
}

export function progressSummary(w: Workflow, s: Session): { completed: number; total: number | null } {
  const path = selectedPath(w, s.decisions);
  const known = nodeOf(w, path[path.length - 1]).type === "end";
  return { completed: s.completedNodeIds.length, total: known ? path.length - 2 : null };
}

export function canComplete(w: Workflow, s: Session, id: string): boolean {
  const n = nodeOf(w, id);
  return s.status === "in-progress" && id === s.activeNodeId &&
    (n.type === "action" || n.type === "checkpoint") &&
    (n.checklist ?? []).every(i => !i.required || s.checklist[itemKey(id, i.id)] === true) &&
    (n.type !== "checkpoint" || s.checkpoints[id] === true);
}

export function wouldInvalidate(w: Workflow, s: Session, nodeId: string, optionId: string): boolean {
  if (!s.decisions[nodeId] || s.decisions[nodeId] === optionId) return false;
  const path = selectedPath(w, s.decisions);
  const index = path.indexOf(nodeId);
  if (index < 0) return false;
  const downstream = new Set(path.slice(index + 1));
  return s.status === "completed" ||
    s.completedNodeIds.some(id => downstream.has(id)) ||
    Object.keys(s.decisions).some(id => downstream.has(id)) ||
    Object.keys(s.checkpoints).some(id => downstream.has(id)) ||
    Object.keys(s.checklist).some(key => downstream.has(key.split(".")[0]));
}

export function transition(w: Workflow, s: Session, a: Action): Session {
  const n = nodeOf(w, a.nodeId);
  if (a.type === "choose") {
    assert(n.type === "decision", "Not a decision node");
    assert(n.options.some(o => o.id === a.optionId), "Unknown option");
    const index = s.completedNodeIds.indexOf(n.id);
    assert(index >= 0 || s.activeNodeId === n.id, "Decision not reached");
    if (s.decisions[n.id] === a.optionId) return s;
    const prefix = s.completedNodeIds.slice(0, index >= 0 ? index : s.completedNodeIds.length);
    const retain = <T>(map: Record<string, T>) =>
      Object.fromEntries(Object.entries(map).filter(([key]) => prefix.includes(key.split(".")[0])));
    return {
      ...s, ...position(w, successor(w, n.id, a.optionId)),
      completedNodeIds: [...prefix, n.id],
      decisions: { ...retain(s.decisions), [n.id]: a.optionId },
      checklist: retain(s.checklist), checkpoints: retain(s.checkpoints),
    };
  }
  assert(s.status === "in-progress" && a.nodeId === s.activeNodeId, "Only the active node can change");
  if (a.type === "toggle") {
    assert(n.checklist?.some(i => i.id === a.itemId), "Unknown checklist item");
    assert(typeof a.checked === "boolean", "Invalid checklist value");
    return { ...s, checklist: { ...s.checklist, [itemKey(n.id, a.itemId)]: a.checked } };
  }
  if (a.type === "confirm") {
    assert(n.type === "checkpoint" && typeof a.checked === "boolean", "Invalid checkpoint confirmation");
    return { ...s, checkpoints: { ...s.checkpoints, [n.id]: a.checked } };
  }
  assert(a.type === "complete" && canComplete(w, s, n.id), "Required checklist/checkpoint unfinished");
  return { ...s, ...position(w, successor(w, n.id)), completedNodeIds: [...s.completedNodeIds, n.id] };
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

// Replay only reachable actions. No stored completion, decision or map is trusted directly.
export function restore(w: Workflow, raw: unknown): Session {
  assert(record(raw), "Invalid session");
  let s = start(w);
  assert(raw.storageVersion === 1 && raw.workflowId === w.id && raw.progressVersion === w.progressVersion &&
    raw.graphSignature === s.graphSignature, "Incompatible progress version or graph");
  assert(typeof raw.workflowVersion === "string" && raw.workflowVersion.length <= 50 &&
    /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(raw.workflowVersion), "Invalid workflow version");
  const { completedNodeIds, decisions, checklist, checkpoints } = raw;
  assert(Array.isArray(completedNodeIds) && completedNodeIds.length <= w.nodes.length, "Invalid completed nodes");
  assert(record(decisions) && record(checklist) && record(checkpoints), "Invalid progress maps");
  for (let i = 0; i <= completedNodeIds.length; i++) {
    const nodeId = s.activeNodeId;
    const node = nodeOf(w, nodeId);
    for (const item of node.checklist ?? []) {
      const key = itemKey(nodeId, item.id);
      if (!Object.hasOwn(checklist, key)) continue;
      const checked = checklist[key];
      assert(typeof checked === "boolean", "Invalid saved checklist");
      // This map belongs solely to the freshly replayed state. Avoid a full copy per item.
      s.checklist[key] = checked;
    }
    if (Object.hasOwn(checkpoints, nodeId)) {
      const checked = checkpoints[nodeId];
      assert(typeof checked === "boolean", "Invalid saved checkpoint");
      s = transition(w, s, { type: "confirm", nodeId, checked });
    }
    if (i === completedNodeIds.length) break;
    assert(completedNodeIds[i] === nodeId, "Invalid completed path");
    if (node.type === "decision") {
      const optionId = decisions[nodeId];
      assert(typeof optionId === "string", "Invalid saved decision");
      s = transition(w, s, { type: "choose", nodeId, optionId });
    } else {
      s = transition(w, s, { type: "complete", nodeId });
    }
  }
  assert(raw.activeNodeId === s.activeNodeId && raw.status === s.status, "Inconsistent active node or status");
  assert(Object.keys(decisions).length === Object.keys(s.decisions).length &&
    Object.keys(checklist).length === Object.keys(s.checklist).length &&
    Object.keys(checkpoints).length === Object.keys(s.checkpoints).length, "Unexpected saved state");
  return s;
}
