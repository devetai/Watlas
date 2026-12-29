/** Graphs that no real workflow has, from a fixed seed. Valid for the engine: one start, one end, no circle, each option once. */
import type { Workflow, WorkflowNode } from "@watlas/contracts";

const random = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const LONG = "Kiểm-tra-toàn-bộ-kết-quả-trước-khi-chuyển-giao-cho-nhóm-tiếp-theo";
const NAMES = ["Đọc yêu cầu", "Tách việc lớn thành từng phần nhỏ để giao cho từng người", "Kiểm tra", "Viết bản nháp đầu tiên", "Hỏi người dùng thật xem kết quả có giúp họ không", "Sửa lỗi", "Đo lại"];
type Edge = Workflow["edges"][number];
const wrap = (id: string, nodes: WorkflowNode[], edges: Omit<Edge, "id">[]): Workflow => ({
  id, schemaVersion: 1, version: "1.0.0", progressVersion: 1, title: id, summary: id, domain: "ai", estimatedMinutes: 1, aliases: [], entryNode: "start",
  nodes, edges: edges.map((edge, i) => ({ ...edge, id: `e${i}` })),
});
const node = (id: string, i: number, options = 0): WorkflowNode => options
  ? { id, type: "decision", label: `Chọn hướng nào ở chỗ ${i}?`, contentFile: "a.mdx", options: Array.from({ length: options }, (_, k) => ({ id: `o${k}`, label: k % 3 === 1 ? `Hướng ${k + 1} khi chưa đủ dữ liệu để quyết định` : `Hướng ${k + 1}` })) }
  : { id, type: i % 7 === 5 ? "checkpoint" : "action", label: i % 17 === 9 ? LONG : NAMES[i % NAMES.length] ?? "", contentFile: "a.mdx" } as WorkflowNode;
const start: WorkflowNode = { id: "start", type: "start", label: "Bắt đầu" }, end: WorkflowNode = { id: "end", type: "end", label: "Hoàn thành" };

/** Any graph: every step leads forward to random later steps. `share`: part of the steps that are choices. */
export function anyGraph(size: number, seed: number, share: number, most: number, limit = 1000): Workflow {
  const next = random(seed), nodes: WorkflowNode[] = [start], edges: Omit<Edge, "id">[] = [];
  const ids = ["start", ...Array.from({ length: size - 2 }, (_, i) => `n${i + 1}`), "end"];
  let left = limit - size;
  for (let i = 1; i < size - 1; i++) {
    const options = i < size - 2 && next() < share ? Math.min(2 + Math.floor(next() * (most - 1)), left + 1) : 0;
    nodes.push(node(ids[i] ?? "", i, options > 1 ? options : 0));
    if (options > 1) left -= options - 1;
  }
  nodes.push(end);
  const lonely = new Set(ids.slice(1));
  nodes.forEach((from, i) => {
    if (from.type === "end") return;
    const far = () => ids[i + 1 + Math.floor(next() ** 2 * (size - i - 1))] ?? "end";
    // The first way leads to the next step, so that every step can be reached.
    const targets = from.options?.map((_, k) => k ? far() : ids[i + 1] ?? "end") ?? [ids[i + 1] ?? "end"];
    targets.forEach((target, k) => { lonely.delete(target); edges.push({ source: from.id, target, ...(from.options && { option: `o${k}` }) }); });
  });
  if (lonely.size) throw new Error("A step cannot be reached");
  return wrap(`any-${size}-${seed}`, nodes, edges);
}
/** Choices one after another. Each has `ways` branches of one step that meet again. 10 choices of 2 are 1,024 ways. */
export function inARow(choices: number, ways: number): Workflow {
  const nodes: WorkflowNode[] = [start], edges: Omit<Edge, "id">[] = []; let last = ["start"];
  for (let c = 0; c < choices; c++) {
    nodes.push(node(`d${c}`, c, ways)); for (const source of last) edges.push({ source, target: `d${c}` });
    last = Array.from({ length: ways }, (_, k) => { const id = `s${c}-${k}`; nodes.push(node(id, c * ways + k)); edges.push({ source: `d${c}`, target: id, option: `o${k}` }); return id; });
  }
  for (const source of last) edges.push({ source, target: "end" });
  return wrap(`row-${choices}x${ways}`, [...nodes, end], edges);
}
/** Choices inside choices: a full tree of `depth` levels whose leaves meet at the end, two by two or all at once. */
export function nested(depth: number, pairs: boolean): Workflow {
  const nodes: WorkflowNode[] = [start], edges: Omit<Edge, "id">[] = [{ source: "start", target: "t" }]; let n = 0;
  const grow = (id: string, level: number): string[] => {
    nodes.push(node(id, n++, level < depth ? 2 : 0)); if (level === depth) return [id];
    const ends = [0, 1].flatMap(k => { edges.push({ source: id, target: `${id}${k}`, option: `o${k}` }); return grow(`${id}${k}`, level + 1); });
    if (!pairs || !level) return ends;
    const join = `${id}-join`; nodes.push(node(join, n++)); for (const source of ends) edges.push({ source, target: join }); return [join];
  };
  for (const source of grow("t", 0)) edges.push({ source, target: "end" });
  return wrap(`nested-${depth}${pairs ? "-pairs" : ""}`, [...nodes, end], edges);
}
/** The most connections the schema allows: 100 steps, 1,000 edges. */
export const most = () => {
  const nodes: WorkflowNode[] = [start], edges: Omit<Edge, "id">[] = [{ source: "start", target: "n1" }], size = 100, choices = 12;
  for (let i = 1; i < size - 1; i++) nodes.push(node(`n${i}`, i, i <= choices ? 76 : 0));
  let left = 1000 - 1 - (size - 2 - choices); const next = random(7);
  for (let i = 1; i <= choices; i++) {
    const count = Math.min(100, Math.floor(left / (choices - i + 1))); left -= count; nodes[i] = node(`n${i}`, i, count);
    for (let k = 0; k < count; k++) edges.push({ source: `n${i}`, target: k === 0 ? `n${i + 1}` : `n${Math.min(size - 2, choices + 1 + (i === 1 ? k - 1 : Math.floor(next() * (size - 2 - choices))))}`, option: `o${k}` });
  }
  for (let i = choices + 1; i < size - 1; i++) edges.push({ source: `n${i}`, target: i === size - 2 ? "end" : `n${i + 1}` });
  return wrap("most-100-1000", [...nodes, end], edges);
};
export const generated = (): Workflow[] => [
  anyGraph(3, 1, 0, 2), ...[12, 30, 60, 100].flatMap(size => [[1, .25, 3], [2, .4, 4], [3, .3, 10]].map(([seed, share, options]) => anyGraph(size, seed ?? 1, share ?? 0, options ?? 2))),
  // A long curve starts right beside the sign of another step: found by a search over 3,000 graphs.
  anyGraph(100, 67, .15, 20),
  inARow(10, 2), inARow(10, 3), inARow(4, 10), nested(2, false), nested(3, true), nested(5, false), most(),
];
