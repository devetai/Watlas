import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

/** axe-core is no dependency of the repository: DESIGN_AXE is the path of an axe.min.js, as for the design system. */
const script = process.env.DESIGN_AXE;
/** Four branches; a branch without a step; no choice at all. */
const WORKFLOWS = ["article-performance-review", "ai-assisted-development", "technical-blog"];
type Found = { id: string; nodes: { target: string[]; failureSummary?: string }[] };
type Axe = { getRules(): { ruleId: string }[]; run(context: string, options: object): Promise<{ violations: Found[]; incomplete: Found[]; passes: unknown[] }> };

/** Every rule of axe, also the experimental ones. */
const look = (page: Page, at: string) =>
  page.evaluate(async context => {
    const { axe } = window as unknown as { axe: Axe };
    const rules = Object.fromEntries(axe.getRules().map(rule => [rule.ruleId, { enabled: true }]));
    const { violations, incomplete, passes } = await axe.run(context, { rules });
    const short = (all: Found[]) => all.map(({ id, nodes }) => `${id}: ${nodes.length}x ${nodes[0]?.target.join(" ")} | ${nodes[0]?.failureSummary?.replace(/\s+/g, " ").slice(0, 200)}`);
    // The approved colors aim at AA, 4.5 : 1. This rule asks for AAA, 7 : 1.
    return { violations: short(violations.filter(({ id }) => id !== "color-contrast-enhanced")), incomplete: short(incomplete), passes: passes.length };
  }, at);

test.describe("axe, all rules", () => {
  test.skip(!script, "DESIGN_AXE is not set to the path of axe.min.js");
  test.beforeAll(() => {
    if (script && !existsSync(script)) throw new Error(`DESIGN_AXE: no file at ${script}`);
  });
  for (const [where, size] of [["page", { viewport: { width: 1280, height: 720 } }], ["phone dialog", { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }]] as const) {
    test.describe(where, () => {
      test.use(size);
      for (const theme of ["light", "dark"] as const) {
        for (const locale of ["vi", "en"] as const) {
          test(`${where}, ${theme}, ${locale}`, async ({ page }) => {
            await page.goto(new URL("./dist/index.html", import.meta.url).href);
            await page.addScriptTag({ path: script as string });
            await page.evaluate(
              ([name, language]) => {
                document.documentElement.dataset.theme = name;
                document.documentElement.lang = language;
              },
              [theme, locale] as const,
            );
            const english = await page.evaluate(() => window.MAPS.en.map(workflow => workflow.id));
            const ids = WORKFLOWS.filter(id => locale === "vi" || english.includes(id));
            expect(ids.length).toBeGreaterThan(0);
            for (const id of ids) {
              for (const steps of [0, 5, 7, 99]) {
                await page.evaluate(
                  ([name, language, count, dialog]) => {
                    window.lab.clear();
                    window.lab.draw(name, { locale: language, dialog, session: window.lab.follow(name, count, [1]) });
                    document.querySelector("details")?.setAttribute("open", "");
                  },
                  [id, locale, steps, where === "phone dialog"] as const,
                );
                const name = `${id}, ${steps} steps`;
                const { violations, incomplete, passes } = await look(page, where === "page" ? ".wm-box" : "dialog[open]");
                test.info().annotations.push({ type: "for a person", description: `${name}: ${incomplete.join("; ")}` });
                expect.soft(passes, name).toBeGreaterThan(3);
                expect.soft(violations, name).toEqual([]);
              }
            }
          });
        }
      }
    });
  }
});
