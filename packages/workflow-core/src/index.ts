import type { Workflow } from "@watlas/contracts";
export type { Workflow, WorkflowNode } from "@watlas/contracts";

// The engine reads only execution semantics. Keep the full content contract
// for authoring/build validation and rendering, while allowing trusted
// projections (e.g. the offline dashboard) to omit presentation metadata.
export type ExecutionNode = { id: string } & (
  | { type: "start" | "end"; checklist?: never; options?: never }
  | { type: "action" | "checkpoint"; checklist?: { id: string; required: boolean }[]; options?: never }
  | { type: "decision"; options: { id: string }[]; checklist?: never }
);
export type ExecutionEdge = { source: string; target: string; option?: string };
export type ExecutionWorkflow = Pick<Workflow, "id" | "schemaVersion" | "version" | "progressVersion" | "entryNode"> & {
  nodes: readonly ExecutionNode[];
  edges: readonly ExecutionEdge[];
};

// Only call on a definition already validated by the content pipeline.
// Copy every property read by replay and graphSignature, including optional
// checklist items and every decision option. Do not reconstruct fake labels.
export function projectExecution(workflow: Workflow): ExecutionWorkflow {
  return {
    id: workflow.id,
    schemaVersion: workflow.schemaVersion,
    version: workflow.version,
    progressVersion: workflow.progressVersion,
    entryNode: workflow.entryNode,
    nodes: workflow.nodes.map((node): ExecutionNode => {
      const { id, type } = node;
      if (type === "decision") return { id, type, options: node.options.map(option => ({ id: option.id })) };
      if (type === "action" || type === "checkpoint") {
        return { id, type, ...(node.checklist && { checklist: node.checklist.map(({ id, required }) => ({ id, required })) }) };
      }
      return { id, type };
    }),
    edges: workflow.edges.map(({ source, target, option }) =>
      ({ source, target, ...(option !== undefined && { option }) })),
  };
}

// Execution files list nodes as [id, type, items?] and edges as [source, target,
// option?] with node positions, so each ID is sent once (ADR-017). Items are the
// options of a decision, or checklist IDs with "?" before an optional one.
const optionalMark = "?";

export function packExecution({ nodes, edges, ...header }: ExecutionWorkflow) {
  const position = new Map(nodes.map((node, index) => [node.id, index]));
  return {
    ...header,
    nodes: nodes.map(node => {
      const items = node.options?.map(option => option.id) ??
        node.checklist?.map(item => item.required ? item.id : `${optionalMark}${item.id}`);
      return items ? [node.id, node.type, items] : [node.id, node.type];
    }),
    edges: edges.map(({ source, target, option }) =>
      [position.get(source), position.get(target), ...(option === undefined ? [] : [option])]),
  };
}

/** Restores the shape only; `parseExecution` decides whether it is valid. */
export function unpackExecution(raw: unknown): unknown {
  assert(record(raw) && Array.isArray(raw.nodes) && raw.nodes.every(Array.isArray) &&
    Array.isArray(raw.edges) && raw.edges.every(Array.isArray), "Malformed execution data");
  const nodes = (raw.nodes as unknown[][]).map(([id, type, items]) => {
    if (items === undefined) return { id, type };
    assert(Array.isArray(items) && items.every(identifier), "Malformed execution node");
    if (type === "decision") return { id, type, options: items.map(item => ({ id: item })) };
    return { id, type, checklist: items.map(item => item.startsWith(optionalMark)
      ? { id: item.slice(optionalMark.length), required: false } : { id: item, required: true }) };
  });
  const edges = (raw.edges as unknown[][]).map(([source, target, option]) => ({
    source: nodes[source as number]?.id, target: nodes[target as number]?.id, ...(option !== undefined && { option }),
  }));
  // Names are for reading (stepNames). The engine never sees them.
  const { names: _names, ...header } = raw;
  return { ...header, nodes, edges };
}

/** Names of the steps in every language that has them, in the order of the nodes. They travel in the execution file beside the graph. */
export type StepNames = Readonly<Record<string, readonly string[]>>;

/** Decoration: whatever is not one name for each step is left out, and the graph stays usable. */
export function stepNames(raw: unknown): StepNames {
  if (!record(raw) || !Array.isArray(raw.nodes) || !record(raw.names)) return {};
  const { length } = raw.nodes;
  return Object.fromEntries(Object.entries(raw.names).filter((entry): entry is [string, string[]] =>
    Array.isArray(entry[1]) && entry[1].length === length && entry[1].every(identifier)));
}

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

export function nodeOf<N extends ExecutionNode>(w: { nodes: readonly N[] }, id: string): N {
  const node = w.nodes.find(n => n.id === id);
  assert(node, `Unknown node: ${id}`);
  return node;
}

export const itemKey = (nodeId: string, itemId: string) => `${nodeId}.${itemId}`;
export const outgoing = <E extends ExecutionEdge>(w: { edges: readonly E[] }, id: string): E[] =>
  w.edges.filter(e => e.source === id);

function successor(w: ExecutionWorkflow, id: string, option?: string): string {
  const edges = outgoing(w, id).filter(e => e.option === option);
  assert(edges.length === 1 && edges[0], "Missing or ambiguous successor");
  return edges[0].target;
}

export function selectedPath(w: ExecutionWorkflow, decisions: Record<string, string>): string[] {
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
function graphSignature(w: ExecutionWorkflow): string {
  const nodes = w.nodes.map(n => JSON.stringify([
    n.id, n.type, n.checklist?.map(i => [i.id, i.required]).sort() ?? [],
  ])).sort();
  const edges = w.edges.map(e => [e.source, e.option ?? "", e.target]).sort();
  return JSON.stringify([w.schemaVersion, w.entryNode, nodes, edges]);
}

function position(w: ExecutionWorkflow, activeNodeId: string): Pick<Session, "activeNodeId" | "status"> {
  const node = nodeOf(w, activeNodeId);
  return { activeNodeId, status: node.type === "end" ? "completed" : "in-progress" };
}

export function start(w: ExecutionWorkflow): Session {
  return {
    storageVersion: 1, workflowId: w.id, workflowVersion: w.version,
    progressVersion: w.progressVersion, graphSignature: graphSignature(w),
    ...position(w, successor(w, w.entryNode)),
    completedNodeIds: [], decisions: {}, checklist: {}, checkpoints: {},
  };
}

/** Fewest and most steps a reader can do, given the decisions made so far. */
export function pathRange(w: ExecutionWorkflow, decisions: Record<string, string>): [number, number] {
  const memo = new Map<string, [number, number]>();
  const from = (id: string): [number, number] => {
    const known = memo.get(id);
    if (known) return known;
    const node = nodeOf(w, id);
    const own = node.type === "start" || node.type === "end" ? 0 : 1;
    const chosen = Object.hasOwn(decisions, id) ? decisions[id] : undefined;
    const next = outgoing(w, id).filter(edge => chosen === undefined || edge.option === chosen).map(edge => from(edge.target));
    const range: [number, number] = next.length
      ? [own + Math.min(...next.map(([least]) => least)), own + Math.max(...next.map(([, most]) => most))]
      : [own, own];
    memo.set(id, range);
    return range;
  };
  return from(w.entryNode);
}

/** `total` stays null while an open decision can still change it; `range` then
 * says between which numbers it will end up. */
export function progressSummary(w: ExecutionWorkflow, s: Session): { completed: number; total: number | null; range: [number, number] } {
  const range = pathRange(w, s.decisions);
  return { completed: s.completedNodeIds.length, total: range[0] === range[1] ? range[0] : null, range };
}

export function canComplete(w: ExecutionWorkflow, s: Session, id: string): boolean {
  const n = nodeOf(w, id);
  return s.status === "in-progress" && id === s.activeNodeId &&
    (n.type === "action" || n.type === "checkpoint") &&
    (n.checklist ?? []).every(i => !i.required || s.checklist[itemKey(id, i.id)] === true) &&
    (n.type !== "checkpoint" || s.checkpoints[id] === true);
}

export function wouldInvalidate(w: ExecutionWorkflow, s: Session, nodeId: string, optionId: string): boolean {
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

export function transition(w: ExecutionWorkflow, s: Session, a: Action): Session {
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
export function restore(w: ExecutionWorkflow, raw: unknown): Session {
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

const identifier = (value: unknown): value is string => typeof value === "string" && value !== "";

/** Validates an execution projection that crossed a network boundary. A damaged
 * graph must be reported as *unavailable data*; passing it to restore() would
 * wrongly blame, and offer to reset, the reader's own valid progress. */
export function parseExecution(raw: unknown, workflowId: string): ExecutionWorkflow {
  assert(record(raw) && raw.id === workflowId && raw.schemaVersion === 1 && identifier(raw.version) &&
    Number.isSafeInteger(raw.progressVersion) && (raw.progressVersion as number) >= 1 && identifier(raw.entryNode) &&
    Array.isArray(raw.nodes) && raw.nodes.length > 0 && Array.isArray(raw.edges), "Malformed execution data");
  const nodes = new Map<string, ExecutionNode>();
  for (const node of raw.nodes as unknown[]) {
    assert(record(node) && identifier(node.id) && !nodes.has(node.id), "Malformed execution node");
    const items = node.type === "decision" ? node.options : node.checklist === undefined ? [] : node.checklist;
    assert(["start", "end", "action", "checkpoint", "decision"].includes(node.type as string) && Array.isArray(items) &&
      items.every(item => record(item) && identifier(item.id) && (node.type === "decision" || typeof item.required === "boolean")) &&
      new Set(items.map(item => item.id)).size === items.length, "Malformed execution node");
    nodes.set(node.id, node as unknown as ExecutionNode);
  }
  const edges = raw.edges as unknown[];
  assert(edges.every(edge => record(edge) && nodes.has(edge.source as string) && nodes.has(edge.target as string) &&
    (edge.option === undefined || identifier(edge.option))), "Malformed execution edge");
  const workflow = raw as unknown as ExecutionWorkflow;
  assert(nodes.get(workflow.entryNode)?.type === "start", "Malformed execution entry");
  // Same routing rules the content pipeline enforces: every step has exactly
  // the successors replay will ask for, and no path can loop.
  for (const node of nodes.values()) {
    const options = outgoing(workflow, node.id).map(edge => edge.option);
    const expected: (string | undefined)[] = node.type === "end" ? [] : node.options?.map(option => option.id) ?? [undefined];
    assert(options.length === expected.length && expected.every(option => options.includes(option)), "Malformed execution routing");
  }
  const done = new Set<string>();
  const visit = (id: string, path: Set<string>) => {
    assert(!path.has(id), "Cycle in execution data");
    if (done.has(id)) return;
    for (const edge of outgoing(workflow, id)) visit(edge.target, new Set(path).add(id));
    done.add(id);
  };
  visit(workflow.entryNode, new Set());
  return workflow;
}
