/** Graphs that no real workflow has, from a fixed seed. Valid for the engine: one start, one end, no circle, each option once. */
import type { Workflow, WorkflowNode } from "@watlas/contracts";

type Edge = Omit<Workflow["edges"][number], "id">;

const LONG = "Kiểm-tra-toàn-bộ-kết-quả-trước-khi-chuyển-giao-cho-nhóm-tiếp-theo";
const NAMES = [
  "Đọc yêu cầu",
  "Tách việc lớn thành từng phần nhỏ để giao cho từng người",
  "Kiểm tra",
  "Viết bản nháp đầu tiên",
  "Hỏi người dùng thật xem kết quả có giúp họ không",
  "Sửa lỗi",
  "Đo lại",
];
const start: WorkflowNode = { id: "start", type: "start", label: "Bắt đầu" };
const end: WorkflowNode = { id: "end", type: "end", label: "Hoàn thành" };

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const wrap = (id: string, nodes: WorkflowNode[], edges: Edge[]): Workflow => ({
  id,
  schemaVersion: 1,
  version: "1.0.0",
  progressVersion: 1,
  title: id,
  summary: id,
  domain: "ai",
  estimatedMinutes: 1,
  aliases: [],
  entryNode: "start",
  nodes,
  edges: edges.map((edge, i) => ({ ...edge, id: `e${i}` })),
});

function step(id: string, i: number, options = 0): WorkflowNode {
  if (options) {
    const label = (k: number) => (k % 3 === 1 ? `Hướng ${k + 1} khi chưa đủ dữ liệu để quyết định` : `Hướng ${k + 1}`);
    return {
      id,
      type: "decision",
      label: `Chọn hướng nào ở chỗ ${i}?`,
      contentFile: "a.mdx",
      options: Array.from({ length: options }, (_, k) => ({ id: `o${k}`, label: label(k) })),
    };
  }
  const label = i % 17 === 9 ? LONG : (NAMES[i % NAMES.length] ?? "");
  return { id, type: i % 7 === 5 ? "checkpoint" : "action", label, contentFile: "a.mdx" } as WorkflowNode;
}

/** Any graph: every step leads forward to random later steps. `share`: part of the steps that are choices. */
export function anyGraph(size: number, seed: number, share: number, most: number, limit = 1000): Workflow {
  const next = random(seed);
  const nodes: WorkflowNode[] = [start];
  const edges: Edge[] = [];
  const ids = ["start", ...Array.from({ length: size - 2 }, (_, i) => `n${i + 1}`), "end"];
  let left = limit - size;
  for (let i = 1; i < size - 1; i++) {
    const options = i < size - 2 && next() < share ? Math.min(2 + Math.floor(next() * (most - 1)), left + 1) : 0;
    nodes.push(step(ids[i] ?? "", i, options > 1 ? options : 0));
    if (options > 1) left -= options - 1;
  }
  nodes.push(end);
  nodes.forEach((from, i) => {
    if (from.type === "end") return;
    const far = () => ids[i + 1 + Math.floor(next() ** 2 * (size - i - 1))] ?? "end";
    // The first way leads to the next step, so that every step can be reached.
    const targets = from.options?.map((_, k) => (k ? far() : (ids[i + 1] ?? "end"))) ?? [ids[i + 1] ?? "end"];
    targets.forEach((target, k) => {
      edges.push({ source: from.id, target, ...(from.options && { option: `o${k}` }) });
    });
  });
  return wrap(`any-${size}-${seed}`, nodes, edges);
}

/** Choices one after another. Each has `ways` branches of one step that meet again. 10 choices of 2 are 1,024 ways. */
export function inARow(choices: number, ways: number): Workflow {
  const nodes: WorkflowNode[] = [start];
  const edges: Edge[] = [];
  let last = ["start"];
  for (let c = 0; c < choices; c++) {
    nodes.push(step(`d${c}`, c, ways));
    for (const source of last) edges.push({ source, target: `d${c}` });
    last = Array.from({ length: ways }, (_, k) => {
      const id = `s${c}-${k}`;
      nodes.push(step(id, c * ways + k));
      edges.push({ source: `d${c}`, target: id, option: `o${k}` });
      return id;
    });
  }
  for (const source of last) edges.push({ source, target: "end" });
  return wrap(`row-${choices}x${ways}`, [...nodes, end], edges);
}

/** Choices inside choices: a full tree of `depth` levels whose leaves meet at the end, two by two or all at once. */
export function nested(depth: number, pairs: boolean): Workflow {
  const nodes: WorkflowNode[] = [start];
  const edges: Edge[] = [{ source: "start", target: "t" }];
  let count = 0;
  const grow = (id: string, level: number): string[] => {
    nodes.push(step(id, count++, level < depth ? 2 : 0));
    if (level === depth) return [id];
    const ends = [0, 1].flatMap(k => {
      edges.push({ source: id, target: `${id}${k}`, option: `o${k}` });
      return grow(`${id}${k}`, level + 1);
    });
    if (!pairs || !level) return ends;
    const join = `${id}-join`;
    nodes.push(step(join, count++));
    for (const source of ends) edges.push({ source, target: join });
    return [join];
  };
  for (const source of grow("t", 0)) edges.push({ source, target: "end" });
  return wrap(`nested-${depth}${pairs ? "-pairs" : ""}`, [...nodes, end], edges);
}

/** The most connections the schema allows: 100 steps, 1,000 edges. */
export function most(): Workflow {
  const [size, choices] = [100, 12];
  const next = random(7);
  const nodes: WorkflowNode[] = [start];
  const edges: Edge[] = [{ source: "start", target: "n1" }];
  let left = 1000 - 1 - (size - 2 - choices);
  for (let i = 1; i < size - 1; i++) {
    if (i > choices) {
      nodes.push(step(`n${i}`, i));
      edges.push({ source: `n${i}`, target: i === size - 2 ? "end" : `n${i + 1}` });
      continue;
    }
    const count = Math.min(100, Math.floor(left / (choices - i + 1)));
    left -= count;
    nodes.push(step(`n${i}`, i, count));
    for (let k = 0; k < count; k++) {
      const far = choices + 1 + (i === 1 ? k - 1 : Math.floor(next() * (size - 2 - choices)));
      edges.push({ source: `n${i}`, target: k === 0 ? `n${i + 1}` : `n${Math.min(size - 2, far)}`, option: `o${k}` });
    }
  }
  return wrap("most-100-1000", [...nodes, end], edges);
}

export const generated = (): Workflow[] => [
  anyGraph(3, 1, 0, 2),
  ...[12, 30, 60, 100].flatMap(size => [anyGraph(size, 1, 0.25, 3), anyGraph(size, 2, 0.4, 4), anyGraph(size, 3, 0.3, 10)]),
  // A long curve starts right beside the sign of another step: found by a search over 3,600 graphs.
  anyGraph(100, 24, 0.15, 20),
  inARow(10, 2),
  inARow(10, 3),
  inARow(4, 10),
  nested(2, false),
  nested(3, true),
  nested(5, false),
  most(),
];
