import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { open, SECTIONS } from "./showcase";

/** axe-core is no dependency of the repository: DESIGN_AXE is the path of an axe.min.js. */
const script = process.env.DESIGN_AXE;
type Found = { id: string; impact: string | null; nodes: { target: string[]; failureSummary?: string }[] };
const OPEN = [
  { button: "Mở sơ đồ", at: "dialog[open]", section: "dialogs" },
  { button: "Xóa tiến độ", at: "dialog[open]", section: "dialogs" },
  { button: "Tìm kiếm", at: "dialog[open]", section: "finding" },
  { button: "Cách xem", at: "#choices", section: "choices" },
  { button: "Menu", at: "#shell", section: "shell" }
];
type Axe = { getRules: () => { ruleId: string }[]; run: (context: string, options: object) => Promise<{ violations: Found[]; incomplete: Found[]; passes: unknown[] }> };

test.describe("axe, all rules", () => {
  test.skip(!script, "DESIGN_AXE is not set to the path of axe.min.js");
  test.beforeAll(() => {
    if (script && !existsSync(script)) throw new Error(`DESIGN_AXE: no file at ${script}`);
  });
  for (const width of [390, 1440]) {
    for (const theme of ["light", "dark"] as const) {
      test(`${width} px, ${theme}`, async ({ page }) => {
        test.setTimeout(240_000);
        await page.setViewportSize({ width, height: 900 });
        await open(page, { theme });
        await page.addScriptTag({ path: script as string });
        const look = async (at: string, name: string) => {
          const result = await page.evaluate(async context => {
            const { axe } = window as unknown as { axe: Axe };
            const rules = Object.fromEntries(axe.getRules().map(rule => [rule.ruleId, { enabled: true }]));
            const { violations: found, incomplete, passes } = await axe.run(context, { rules });
            const short = (all: Found[]) => all.map(found => `${found.id}: ${found.nodes.length}x ${found.nodes[0]?.target.join(" ")} | ${found.nodes[0]?.failureSummary?.replace(/\s+/g, " ").slice(0, 200)}`);
            // The approved colors aim at AA, 4.5 : 1. The rule of AAA, 7 : 1, runs as well, and its findings stand in the report.
            const violations = found.filter(({ id }) => id !== "color-contrast-enhanced");
            const enhanced = found.filter(({ id }) => id === "color-contrast-enhanced");
            return { enhanced: short(enhanced), violations: short(violations), incomplete: short(incomplete), passes: passes.length };
          }, at);
          test.info().annotations.push({ type: "incomplete", description: `${name}: ${result.incomplete.join("; ")}` });
          test.info().annotations.push({ type: "AAA contrast", description: `${name}: ${result.enhanced.join("; ")}` });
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
