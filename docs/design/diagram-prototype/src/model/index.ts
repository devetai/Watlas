/** Joins the state (diagramModel, the only place with rules about sessions) with the layout. Knows no React and no browser. */
import type { Workflow, WorkflowNode } from "@watlas/contracts";
import type { Session } from "@watlas/workflow-core";
import { diagramModel, texts as shared } from "../../../../../packages/diagram/src/model";
import type { Layout } from "./layout";

type Words = { kinds: Record<WorkflowNode["type"], string>; branch: string; from(choice: string): string; straight(to: string): string; next(to: string): string };
const vi: Words = {
  kinds: { start: "Bắt đầu", end: "Kết thúc", action: "Việc cần làm", checkpoint: "Điểm kiểm tra", decision: shared.vi.decision },
  branch: "Nhánh", from: choice => `từ “${choice}”`, straight: to => `đi thẳng đến “${to}”`, next: to => `Tiếp theo: ${to}`,
};
const en: Words = {
  kinds: { start: "Start", end: "End", action: "Task", checkpoint: "Checkpoint", decision: shared.en.decision },
  branch: "Branch", from: choice => `from “${choice}”`, straight: to => `goes straight to “${to}”`, next: to => `Next: ${to}`,
};
export const texts = { vi: { ...shared.vi, ...vi }, en: { ...shared.en, ...en } };
export type Text = typeof texts.vi;

/** walked: done already. chosen: on the known way, still ahead. inactive: cannot be reached any more. */
export const lineStates = ["inactive", "available", "chosen", "walked"] as const;
export type LineState = (typeof lineStates)[number];
type NodeModel = ReturnType<typeof diagramModel>["nodes"][number];
export type Row = {
  key: string; x: number;
  /** One path for each state, for the space between this row and the next. */
  paths: Partial<Record<LineState, string>>;
  /** All ways run together below this row: one line, a little heavier than a branch. */
  trunk: boolean;
  /** Name of the option that leads here, and whether it was given up. */
  option?: string; gone: boolean;
  /** Where that option is chosen. Only spoken: the eye follows the line. */
  from: string;
} & ({ step: NodeModel; kind: WorkflowNode["type"]; ariaLabel: string; pass?: undefined } | { step?: undefined; ariaLabel?: undefined; pass: string });
export type MapModel = { rows: Row[]; width: number };

const EDGE = 16;

export function mapModel(workflow: Workflow, session: Session | null, place: Layout, text: Text): MapModel {
  const { rows, lines, min, max, unit } = place;
  const model = diagramModel(workflow, session, null, { nodes: rows.flatMap(({ node }, y) => node ? [{ node, position: { x: 0, y } }] : []), routes: new Map() }, text);
  const steps = new Map(model.nodes.map(step => [step.id, step]));
  const x = (column: number) => (column - min) * unit + EDGE;

  const state = model.edges.map((edge): LineState => {
    const [from, to] = [steps.get(edge.source)?.state, steps.get(edge.target)?.state];
    return edge.inactive ? "inactive" : !edge.selected ? "available" : from === "completed" && (to === "completed" || to === "active") ? "walked" : "chosen";
  });
  const stateOf = (edge: number) => state[edge] ?? "available";

  const paths = rows.map((): Partial<Record<LineState, string>> => ({})), count = rows.map(() => 0), drawn = new Set<string>(), covered = new Map<number, number>();
  const draw = (band: number, s: LineState, a: number, b: number) => {
    const key = `${band} ${a} ${b}`, box = paths[band];
    if (!box || drawn.has(key)) return;
    drawn.add(key);
    count[band] = (count[band] ?? 0) + 1;
    // A long way sideways is made in the middle of the space, away from the signs of both rows.
    const [y1, y2] = Math.abs(b - a) > 40 ? [26, 74] : [0, 100];
    box[s] = `${box[s] ?? ""}M${a} 0${a === b ? "V100" : `${y1 ? `V${y1}` : ""}C${a} 50 ${b} 50 ${b} ${y2}${y1 ? "V100" : ""}`}`;
  };
  // The strongest first: a weaker line in the same place would be hidden under it.
  const order = lines.map((_, i) => i).sort((a, b) => lineStates.indexOf(stateOf(lines[b]?.edge ?? 0)) - lineStates.indexOf(stateOf(lines[a]?.edge ?? 0)) || a - b);
  for (const i of order) {
    const line = lines[i];
    if (!line) continue;
    const s = stateOf(line.edge), a = x(rows[line.from]?.column ?? 0), b = x(rows[line.to]?.column ?? 0);
    if (line.turn !== line.from || line.to === line.from + 1) {
      for (let r = line.from; r < line.to; r++) draw(r, s, r <= line.turn ? a : b, r < line.turn ? a : b);
      continue;
    }
    // Into a shared column: draw only what no earlier line has drawn there.
    draw(line.from, s, a, b);
    const until = Math.min(line.to, covered.get(line.to) ?? line.to);
    for (let r = line.from + 1; r < until; r++) draw(r, s, b, b);
    covered.set(line.to, Math.min(until, line.from + 1));
  }

  // The name of an option stands at the step it leads to, or on its own row.
  const option = new Map<number, number>();
  for (const line of lines) if (rows[line.to]?.node && model.edges[line.edge]?.label && !rows[line.from]?.pass) option.set(line.to, line.edge);
  const after = new Map(workflow.edges.filter(edge => edge.option === undefined).map(edge => [edge.source, edge.target]));
  return {
    width: (max - min) * unit + 2 * EDGE,
    rows: rows.map((item, r): Row => {
      const lead = item.pass?.edge ?? option.get(r), from = lead === undefined ? "" : text.from(steps.get(model.edges[lead]?.source ?? "")?.label ?? "");
      const base = { x: x(item.column), paths: paths[r] ?? {}, trunk: count[r] === 1, from };
      if (item.pass) return { ...base, key: `pass ${item.pass.edge}`, option: item.pass.option, gone: stateOf(item.pass.edge) === "inactive", pass: steps.get(item.pass.target)?.label ?? "" };
      const step = steps.get(item.node.id) as NodeModel, { type } = item.node, edge = option.get(r), label = edge === undefined ? undefined : model.edges[edge]?.label;
      const target = after.get(step.id), below = rows[r + 1]?.node?.id;
      return {
        ...base, key: step.id, step, kind: type, option: label, gone: edge !== undefined && stateOf(edge) === "inactive",
        // First the words on screen in their order (WCAG 2.5.3), then what shape and lines show.
        ariaLabel: [step.label, step.state !== "available" && text[step.state], label && `${text.branch}: ${label}`, from,
          text.kinds[type] !== step.label && text.kinds[type], step.state === "available" && text.available,
          target && target !== below && text.next(steps.get(target)?.label ?? "")].filter(Boolean).join(", "),
      };
    }),
  };
}
