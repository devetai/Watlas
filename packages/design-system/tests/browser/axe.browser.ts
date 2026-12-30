import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { open, SECTIONS } from "./showcase";

const script = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
/** The goal, WCAG 2.2 AA. Every other rule runs as well, AAA contrast among them, and what it finds stands in the report. */
const GOAL = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
type Found = { id: string; tags: string[]; impact: string | null; nodes: { target: string[]; failureSummary?: string }[] };
const OPEN = [
  { button: "Mở sơ đồ", at: "dialog[open]", section: "dialogs" },
  { button: "Xóa tiến độ", at: "dialog[open]", section: "dialogs" },
  { button: "Tìm kiếm", at: "dialog[open]", section: "finding" },
  { button: "Cách xem", at: "#choices", section: "choices" },
  { button: "Menu", at: "#shell", section: "shell" }
];
type Axe = { getRules: () => { ruleId: string }[]; run: (context: string, options: object) => Promise<{ violations: Found[]; incomplete: Found[]; passes: unknown[] }> };

test.describe("axe, all rules", () => {
  for (const width of [390, 1440]) {
    for (const theme of ["light", "dark"] as const) {
      test(`${width} px, ${theme}`, async ({ page }) => {
        test.setTimeout(240_000);
        await page.setViewportSize({ width, height: 900 });
        await open(page, { theme });
        await page.addScriptTag({ path: script });
        const look = async (at: string, name: string) => {
          const result = await page.evaluate(async ([context, goal]) => {
            const { axe } = window as unknown as { axe: Axe };
            const rules = Object.fromEntries(axe.getRules().map(rule => [rule.ruleId, { enabled: true }]));
            const { violations: found, incomplete, passes } = await axe.run(context, { rules });
            const short = (all: Found[]) => all.map(found => `${found.id}: ${found.nodes.length}x ${found.nodes[0]?.target.join(" ")} | ${found.nodes[0]?.failureSummary?.replace(/\s+/g, " ").slice(0, 200)}`);
            const aimed = ({ tags }: Found) => tags.some(tag => goal.includes(tag));
            return { beyond: short(found.filter(one => !aimed(one))), violations: short(found.filter(aimed)), incomplete: short(incomplete), passes: passes.length };
          }, [at, GOAL] as const);
          test.info().annotations.push({ type: "incomplete", description: `${name}: ${result.incomplete.join("; ")}` });
          test.info().annotations.push({ type: "beyond AA", description: `${name}: ${result.beyond.join("; ")}` });
          expect.soft(result.passes, name).toBeGreaterThan(3);
          expect.soft(result.violations, name).toEqual([]);
        };
        for (const section of SECTIONS) await look(`#${section}`, section);
        // What lies closed in the page is looked at once it is open.
        for (const { button, at, section } of OPEN) {
          if (button === "Menu" && width !== 390) continue;
          await page.locator(`#${section}`).getByRole("button", { name: button, exact: true }).first().click();
          await look(at, `${button}, open`);
          await page.keyboard.press("Escape");
        }
      });
    }
  }
});
