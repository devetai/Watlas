/** Nothing overlaps and no line runs through a foreign step, in every real workflow and in graphs that are much harder. */
import type { Workflow } from "@watlas/contracts";
import { expect, it } from "vitest";
import { real } from "./support/catalog";
import { generated, inARow, most } from "./support/graphs";
import { draw, type DrawnLine, type DrawnRow, readMap } from "./support/read-map";

/** Least height of a row in pixels; a taller one gives the lines more room. */
const ROW = 48;
/** Half of the largest sign, and half a pixel. */
const SIGN = 9;

/** Point of a line at a part of the way down. */
function pointAt({ path, from, to }: DrawnLine, part: number): { x: number; y: number } {
  const y = part * 100;
  if (from === to) return { x: from, y };
  const [top, bottom] = path.includes("V26") ? [26, 74] : [0, 100];
  if (y <= top) return { x: from, y };
  if (y >= bottom) return { x: to, y };
  const u = (y - top) / (bottom - top);
  const v = 1 - u;
  return { x: (v ** 3 + 3 * v * v * u) * from + (3 * v * u * u + u ** 3) * to, y: v ** 3 * top + 3 * v * v * u * 50 + 3 * v * u * u * 50 + u ** 3 * bottom };
}

function faults(workflow: Workflow, rows: DrawnRow[]): string[] {
  const wrong: string[] = [];
  const at = new Map(rows.flatMap((row, i) => (row.id ? [[row.id, i] as const] : [])));
  rows.forEach((row, r) => {
    const next = rows[r + 1];
    if (!next && row.lines.length) wrong.push("lines below the last row");
    if (!next) return;
    for (const line of row.lines) {
      for (let i = 0; i <= 40; i++) {
        const point = pointAt(line, i / 40);
        for (const [sign, end, y] of [[row, line.from, 0], [next, line.to, 100]] as const) {
          if (sign.id && end !== sign.x && Math.hypot(point.x - sign.x, ((point.y - y) / 100) * ROW) < SIGN + line.width / 2) wrong.push(`a line touches ${sign.id}`);
        }
      }
    }
  });
  // Each connection has a way of its own past every step between its ends.
  for (const { source, target } of workflow.edges) {
    const [from, to] = [at.get(source) ?? 0, at.get(target) ?? 0];
    let ends = [rows[from]?.x];
    for (let r = from; r < to; r++) {
      const sign = rows[r + 1];
      const free = (x: number) => r + 1 === to || !sign?.id || Math.abs(x - sign.x) >= SIGN;
      ends = rows[r]?.lines.filter(line => ends.includes(line.from) && free(line.to)).map(line => line.to) ?? [];
    }
    if (!ends.includes(rows[to]?.x)) wrong.push(`${source} > ${target} has no free way`);
  }
  if (rows.length < workflow.nodes.length || new Set(rows.map(row => row.id ?? row.spoken)).size < workflow.nodes.length) wrong.push("steps share a row");
  return [...new Set(wrong)].map(text => `${workflow.id}: ${text}`);
}

it.each(["vi", "en"] as const)("keeps lines and steps apart in every real workflow, %s", locale => {
  expect(real[locale].flatMap(workflow => faults(workflow, readMap(draw(workflow, null, null, locale))))).toEqual([]);
}, 60_000);

it("keeps them apart in generated graphs", () => {
  expect(generated().flatMap(workflow => faults(workflow, readMap(draw(workflow, null, null))))).toEqual([]);
}, 60_000);

it("draws the same graph in the same way", () => {
  const workflow = real.vi[3] as Workflow;
  expect(draw(structuredClone(workflow), null, null)).toBe(draw(workflow, null, null));
});

it("needs time for the size of a graph, not for the number of its ways", () => {
  const time = (workflow: Workflow) => {
    const begun = performance.now();
    draw(workflow, null, null);
    return performance.now() - begun;
  };
  time(inARow(2, 2));
  // 32 choices in a row are 4,294,967,296 ways. The limit is generous because other work may run beside the test.
  expect(time(inARow(32, 2))).toBeLessThan(2000);
  expect(time(most())).toBeLessThan(5000);
}, 20_000);
