import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";

const script = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
/** The goal, WCAG 2.2 AA. Every other rule runs as well, AAA contrast among them, and what it finds stands in the report. */
const GOAL = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
/** Four branches; a branch without a step; no choice at all. */
const WORKFLOWS = ["article-performance-review", "ai-assisted-development", "technical-blog"];
type Found = { id: string; tags: string[]; nodes: { target: string[]; failureSummary?: string }[] };
type Axe = { getRules(): { ruleId: string }[]; run(context: string, options: object): Promise<{ violations: Found[]; incomplete: Found[]; passes: unknown[] }> };

/** Every rule of axe, also the experimental ones. */
const look = (page: Page, at: string) =>
  page.evaluate(async ([context, goal]) => {
    const { axe } = window as unknown as { axe: Axe };
    const rules = Object.fromEntries(axe.getRules().map(rule => [rule.ruleId, { enabled: true }]));
    const { violations, incomplete, passes } = await axe.run(context, { rules });
    const short = (all: Found[]) => all.map(({ id, nodes }) => `${id}: ${nodes.length}x ${nodes[0]?.target.join(" ")} | ${nodes[0]?.failureSummary?.replace(/\s+/g, " ").slice(0, 200)}`);
    const aimed = ({ tags }: Found) => tags.some(tag => goal.includes(tag));
    return { violations: short(violations.filter(aimed)), beyond: short(violations.filter(one => !aimed(one))), incomplete: short(incomplete), passes: passes.length };
  }, [at, GOAL] as const);

test.describe("axe, all rules", () => {
  for (const [where, size] of [["page", { viewport: { width: 1280, height: 720 } }], ["phone dialog", { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }]] as const) {
    test.describe(where, () => {
      test.use(size);
      for (const theme of ["light", "dark"] as const) {
        for (const locale of ["vi", "en"] as const) {
          test(`${where}, ${theme}, ${locale}`, async ({ page }) => {
            await page.goto(new URL("./dist/index.html", import.meta.url).href);
            await page.addScriptTag({ path: script });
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
                const { violations, beyond, incomplete, passes } = await look(page, where === "page" ? ".wm-box" : "dialog[open]");
                test.info().annotations.push({ type: "for a person", description: `${name}: ${incomplete.join("; ")}` });
                test.info().annotations.push({ type: "beyond AA", description: `${name}: ${beyond.join("; ")}` });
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
