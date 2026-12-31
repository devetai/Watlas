import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { answer } from "./desk";
import type { Workflow } from "@watlas/contracts";
import { expectTheme, library, titleOf } from "./library";

// The catalog that this build was made from says which languages have reviewed content (ADR-021).
type English = { workflows: { definition: Workflow }[]; discovery: { collections: { id: string; title: string }[]; guides: { id: string; title: string }[] } };
const catalog = JSON.parse(readFileSync(new URL("../../../generated/catalog.json", import.meta.url), "utf8")) as { translations?: { en?: English } };
const english = catalog.translations?.en;
const start = async (page: Page, name: string) => page.getByRole("button", { name, exact: true }).first().click();

if (!english) {
  test("a language without reviewed content has no page and no link", async ({ page, request }) => {
    for (const path of ["/en/", "/en/explore/", "/en/data/catalog.json"]) expect((await request.get(path)).status(), path).toBe(404);
    for (const path of ["/", "/vi/explore/", "/missing/"]) {
      await page.goto(path);
      await expect(page.locator("[hreflang], a[href^='/en/']")).toHaveCount(0);
    }
  });
} else {
  const workflows = english.workflows.map(entry => entry.definition);
  const sample = workflows.find(workflow => workflow.nodes.some(node => node.type === "decision")) as Workflow;
  const only = library.find(({ id }) => !workflows.some(workflow => workflow.id === id)) as Workflow;

  test("progress and saved list follow the reader into the other language and back", async ({ page }) => {
    await page.goto(`/vi/workflows/${sample.id}/`);
    await page.getByRole("button", { name: /^Lưu workflow/ }).click();
    await start(page, "Bắt đầu workflow");
    const item = page.locator(".workspace fieldset input[type=checkbox]").first();
    await item.check();
    const stored = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).sort(([a], [b]) => a < b ? -1 : 1)));
    const before = await stored();

    await page.getByRole("banner").getByRole("link", { name: "English", exact: true }).click();
    // The reader was at work, so the other language opens the work and not the first view.
    await expect(page).toHaveURL(new RegExp(`/en/workflows/${sample.id}/#workflow-workspace$`));
    await expect(page.getByRole("heading", { level: 1, name: sample.title })).toBeVisible();
    await expect(page.locator(".workspace fieldset input[type=checkbox]").first()).toBeChecked();
    await expect(page.getByRole("button", { name: /^Save workflow/, includeHidden: true })).toHaveAttribute("aria-pressed", "true");
    // The same records under the same keys: no second session for a second language.
    expect(await stored()).toEqual(before);
    const required = page.locator(".workspace fieldset input[type=checkbox]");
    for (let i = 0; i < await required.count(); i++) await required.nth(i).check();
    await start(page, "Complete this step");
    const changed = await stored();
    expect(Object.keys(changed)).toEqual(Object.keys(before));

    await page.getByRole("banner").getByRole("link", { name: "Tiếng Việt", exact: true }).click();
    await expect(page.locator(".workspace")).toContainText("1 bước đã xong");
    expect(await stored()).toEqual(changed);
  });

  test("My workflows keeps what has no translation and leads to it in Vietnamese", async ({ page }) => {
    await page.goto(`/vi/workflows/${only.id}/`);
    await expect(page.locator("header a[hreflang=en]")).toHaveAttribute("href", "/en/explore/");
    await start(page, "Bắt đầu workflow");
    await page.goto("/en/my-workflows/");
    const title = page.getByRole("heading", { level: 2, name: titleOf(only.id) });
    await expect(title).toHaveAttribute("lang", "vi");
    await expect(page.getByRole("link", { name: `Continue from here: ${titleOf(only.id)}` })).toHaveAttribute("href", `/vi/workflows/${only.id}/#workflow-workspace`);
    await expect(page.getByText("0 of ", { exact: false })).toBeVisible();
    // Its name is read in its own language wherever a message repeats it.
    await page.goto("/en/");
    await expect(page.getByRole("link", { name: "Continue your unfinished workflows" })).toHaveAttribute("href", "/en/my-workflows/");
    await page.goto("/en/my-workflows/");
    await page.getByRole("button", { name: /^Delete progress/ }).click();
    await answer(page, true);
    await expect(page.locator(".toasts span[lang=vi]")).toHaveText(titleOf(only.id));
  });

  test("progress of a workflow that left the library is not offered in any language", async ({ page }) => {
    await page.goto(`/vi/workflows/${only.id}/`);
    await start(page, "Bắt đầu workflow");
    await page.evaluate(id => {
      const key = `watlas:session:v1:${id}`;
      localStorage.setItem("watlas:session:v1:gone-flow", (localStorage.getItem(key) ?? "").replaceAll(id, "gone-flow"));
      localStorage.removeItem(key);
    }, only.id);
    for (const path of ["/", "/en/"]) {
      const catalog = page.waitForResponse(/data\/catalog\.json/);
      await page.goto(path);
      await catalog;
      await expect(page.locator(".home-resume"), path).toHaveCount(0);
    }
  });

  test("the switch stands beside the name of the site on common phones", async ({ page }) => {
    // "Tiếng Việt" needs more room than "English".
    for (const [path, width] of [["/vi/explore/", 360], ["/en/explore/", 390]] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      const [brand, link] = [await page.locator("header .brand").boundingBox(), await page.locator("header a[hreflang]").boundingBox()];
      const middle = (box: typeof brand) => (box?.y ?? 0) + (box?.height ?? 0) / 2;
      expect(Math.abs(middle(link) - middle(brand)), path).toBeLessThanOrEqual(1);
      expect(link?.width, path).toBeGreaterThanOrEqual(44);
    }
  });

  test("the switch keeps filters and the place in the workspace", async ({ page }) => {
    await page.goto("/vi/explore/development/?difficulty=intermediate&q=api");
    await expect(page.locator("#explore-query")).toBeEnabled();
    await page.getByRole("banner").getByRole("link", { name: "English", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/explore\/development\/\?difficulty=intermediate$/);
    await expect(page.getByRole("button", { name: "Remove filter “Difficulty: Intermediate”" })).toBeVisible();
    await page.goto(`/en/workflows/${sample.id}/#workflow-workspace`);
    await expectTheme(page, "Theme");
    await page.getByRole("banner").getByRole("link", { name: "Tiếng Việt", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/vi/workflows/${sample.id}/#workflow-workspace$`));  });

  test("each language searches its own library", async ({ page }) => {
    await page.goto(`/en/?q=${encodeURIComponent(sample.title.toUpperCase())}`);
    await expect(page.locator(".home-results li a").first()).toHaveAttribute("href", `/en/workflows/${sample.id}/`);
    await page.goto(`/en/?q=${encodeURIComponent("quy trình tiếng việt")}`);
    await expect(page.getByText("Nothing found.", { exact: false })).toBeVisible();
    await page.goto(`/en/explore/?q=${encodeURIComponent(sample.title)}`);
    await expect(page.locator(`#explore-results a[href="/en/workflows/${sample.id}/"], main a[href="/en/workflows/${sample.id}/"]`).first()).toBeVisible();
    await page.goto(`/?q=${encodeURIComponent(titleOf(sample.id))}`);
    await expect(page.locator(".home-results li a").first()).toHaveAttribute("href", `/vi/workflows/${sample.id}/`);
  });

  test("English pages speak English, name their counterpart and load only their own data", async ({ page }) => {
    test.setTimeout(90_000);
    const [collection, guide] = [english.discovery.collections[0], english.discovery.guides[0]];
    for (const path of ["/en/", "/en/explore/", "/en/about/", "/en/my-workflows/", `/en/workflows/${sample.id}/`, `/en/collections/${collection?.id}/`, `/en/guides/${guide?.id}/`]) {
      const requests: string[] = [];
      page.on("request", request => requests.push(new URL(request.url()).pathname));
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      const text = await page.locator("body").evaluate(body => {
        const copy = body.cloneNode(true) as HTMLElement;
        for (const node of copy.querySelectorAll("[lang=vi], script")) node.remove();
        return copy.textContent ?? "";
      });
      expect(text, path).not.toMatch(/[\u0103\u0111\u01A1\u01B0\u1EA0-\u1EF9]/i);
      const other = await page.locator("header a[hreflang=vi]").getAttribute("href");
      expect(other).toBe(path === "/en/" ? "/" : path.replace("/en/", "/vi/"));
      // Only the graphs are shared.
      expect(requests.filter(url => url.startsWith("/vi/") && !url.startsWith("/vi/data/execution/")), path).toEqual([]);
      page.removeAllListeners("request");
    }
  });

  test("a whole workflow can be done in English with the keyboard-reachable controls", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto(`/en/workflows/${sample.id}/`);
    await start(page, "Start workflow");
    const workspace = page.locator(".workspace");
    for (let step = 0; step < sample.nodes.length && !(await workspace.getByText("Workflow complete").count()); step++) {
      const heading = await workspace.locator("h2").first().textContent();
      const branches = workspace.getByRole("group", { name: "Choose a branch" });
      if (await branches.count()) await branches.getByRole("button").first().click();
      else {
        const boxes = workspace.locator("input[type=checkbox]");
        for (let i = 0; i < await boxes.count(); i++) await boxes.nth(i).check();
        await start(page, "Complete this step");
      }
      await expect(workspace.locator("h2").first()).not.toHaveText(heading ?? "");
    }
    await expect(workspace.getByText("Workflow complete")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect(page.getByRole("link", { name: "My workflows" }).last()).toHaveAttribute("href", "/en/my-workflows/");
  });
}
