import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import type { Workflow } from "@watlas/contracts";
import type { Collection } from "@watlas/search";

// Expected counts come from the pinned snapshot, not from the page under test.
const release = new URL("../../../content-release/", import.meta.url);
type Metadata = { topic: string; secondaryTopics: string[]; difficulty: string; tools: string[]; intents: string[]; outputs: string[]; prerequisites: string[]; relatedIds: string[] };
export const metadata = JSON.parse(readFileSync(new URL("discovery.json", release), "utf8")) as {
  workflows: Record<string, Metadata>; collections: Collection[]; guides: { id: string }[];
};
// In catalog order, which is by ID; new entries stand last in the file.
export const library = Object.keys(metadata.workflows).sort().map(id =>
  JSON.parse(readFileSync(new URL(`${id}/workflow.json`, release), "utf8")) as Workflow);
export const inDomain = (domain: string) => library.filter(workflow => workflow.domain === domain);
export const withTopic = (topic: string) => library.filter(({ id }) => {
  const entry = metadata.workflows[id];
  return entry?.topic === topic || entry?.secondaryTopics.includes(topic);
});
export const titleOf = (id: string) => (library.find(workflow => workflow.id === id) as Workflow).title;

export const pageSize = 30;
export const firstPage = (count: number) => Math.min(count, pageSize);
export const pageCount = (count: number) => Math.ceil(count / pageSize);

/** The search field of the Vietnamese home page. Its label counts the library. */
export const homeSearch = (page: Page) => page.getByRole("searchbox", { name: `Tìm trong ${library.length} workflow` });
/** The header has a button of the same name. */
export const homeSubmit = (page: Page) => page.getByRole("main").getByRole("button", { name: "Tìm kiếm", exact: true });

/** The rows of Explore, in the built page and under a filter. */
export const rows = (page: Page) => page.getByRole("region", { name: "Workflow phù hợp" }).getByRole("row").filter({ has: page.getByRole("rowheader") });
export const rowLinks = (page: Page) => rows(page).getByRole("rowheader").getByRole("link");
export const exploreCount = (page: Page) => page.getByRole("region", { name: "Workflow phù hợp" }).getByRole("heading", { level: 2 });
export const conditions = (page: Page) => page.getByRole("button", { name: /^Bỏ lọc / });

/** The choice of the theme: a list in the frame of today, a button with a panel or the menu of a phone in the new one (layouts/Page.astro). */
const themes = { light: "Sáng", dark: "Tối", system: "Hệ thống" };
const oldTheme = (page: Page, name: string) => page.getByRole("banner").getByRole("combobox", { name });
const newTheme = (page: Page, name: string) => page.getByRole("banner").getByRole("button", { name: new RegExp(`^${name}: `) });
export async function expectTheme(page: Page, name = "Giao diện") {
  const menu = page.getByRole("banner").getByRole("button", { name: "Menu" });
  await expect(oldTheme(page, name).or(newTheme(page, name)).or(menu)).toBeVisible();
  if (!await menu.isVisible()) return;
  await menu.click();
  await expect(page.getByRole("banner").getByRole("group", { name })).toBeVisible();
}
export async function chooseTheme(page: Page, value: keyof typeof themes) {
  await expectTheme(page);
  if (await oldTheme(page, "Giao diện").isVisible()) return void await oldTheme(page, "Giao diện").selectOption(value);
  if (await newTheme(page, "Giao diện").isVisible()) await newTheme(page, "Giao diện").click();
  await page.getByRole("banner").getByRole("group", { name: "Giao diện" }).getByRole("button", { name: themes[value] }).click();
  await page.keyboard.press("Escape");
}
/** Whether `value` is the choice that the header shows. */
export async function expectChosenTheme(page: Page, value: keyof typeof themes) {
  if (await oldTheme(page, "Giao diện").count()) await expect(oldTheme(page, "Giao diện")).toHaveValue(value);
  else await expect(newTheme(page, "Giao diện")).toHaveAccessibleName(`Giao diện: ${themes[value]}`);
}
/** Links of the header, not those that the footer repeats. */
export const mainNavigation = (page: Page) => page.getByRole("navigation", { name: "Điều hướng chính" });

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
type Violation = { id: string; nodes: { target: string[]; failureSummary: string }[] };
/** WCAG 2.2 AA and best practice. Evaluated, not added as a script: the security policy of the site refuses that. */
export async function violations(page: Page) {
  await page.evaluate(axe);
  return page.evaluate(async () => {
    const { run } = Reflect.get(window, "axe") as { run: (options: object) => Promise<{ violations: Violation[] }> };
    const { violations: found } = await run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
    return found.flatMap(({ id, nodes }) => nodes.map(node => `${id} ${node.target.join(" ")}: ${node.failureSummary}`));
  });
}
