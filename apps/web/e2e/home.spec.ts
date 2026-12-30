import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import home from "../src/content/home.json" with { type: "json" };
import { homeSearch, homeSubmit, library, metadata, titleOf } from "./library";

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
type Violation = { id: string; nodes: { target: string[]; failureSummary: string }[] };
/** WCAG 2.2 AA and best practice. Evaluated, not added as a script: the security policy of the site refuses that. */
async function violations(page: Page) {
  await page.evaluate(axe);
  return page.evaluate(async () => {
    const { run } = Reflect.get(window, "axe") as { run: (options: object) => Promise<{ violations: Violation[] }> };
    const { violations: found } = await run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
    return found.flatMap(({ id, nodes }) => nodes.map(node => `${id} ${node.target.join(" ")}: ${node.failureSummary}`));
  });
}

const results = (page: Page) => page.getByRole("region", { name: "Kết quả tìm kiếm" });
const samples = (page: Page) => page.getByRole("group", { name: "Workflow mẫu theo lĩnh vực" });
const sampleTitle = (page: Page, field: keyof typeof home.samples) => page.getByRole("heading", { level: 2, name: titleOf(home.samples[field][0] ?? "") });
async function begin(page: Page, id: string) {
  await page.goto(`/vi/workflows/${id}/`);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect(page.getByRole("checkbox").first()).toBeVisible();
}

for (const colorScheme of ["light", "dark"] as const) for (const width of [390, 1440]) {
  test(`both home pages and open results pass axe at ${width}px, ${colorScheme}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/en/"]) {
      await page.goto(path);
      await expect(page.locator("#global-query")).toBeEnabled();
      expect(await violations(page), path).toEqual([]);
    }
    for (const query of ["api", "xyzxyz"]) {
      await page.goto(`/?q=${query}`);
      await expect(results(page).getByRole("heading", { level: 2 })).toContainText("kết quả cho");
      expect(await violations(page), query).toEqual([]);
    }
  });
}

test("everything but the search is readable without JavaScript, and the samples change", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/");
  await expect(sampleTitle(page, "ai")).toBeVisible();
  await expect(sampleTitle(page, "development")).toBeHidden();
  await samples(page).locator("label", { hasText: "Development" }).click();
  await expect(sampleTitle(page, "development")).toBeVisible();
  await expect(sampleTitle(page, "ai")).toBeHidden();
  await expect(page.getByRole("list", { name: "Các bước trong quy trình" })).toHaveCount(1);
  await expect(page.locator("noscript p")).toContainText("Bật JavaScript để tìm kiếm");
  await expect(page.getByRole("region", { name: "Lộ trình học" }).getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Bộ sưu tập" }).getByRole("heading", { level: 3 })).toHaveCount(home.collections.length);
  await page.close();
});

test("the arrow keys go through the samples and each one leads to its workflow", async ({ page }) => {
  await page.goto("/");
  await samples(page).getByRole("radio", { name: "AI" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(samples(page).getByRole("radio", { name: "Development" })).toBeChecked();
  await expect(sampleTitle(page, "development")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(sampleTitle(page, "content-creation")).toBeVisible();
  await expect(page).toHaveURL("/");
  await page.getByRole("link", { name: "Mở workflow này" }).click();
  await expect(page).toHaveURL(`/vi/workflows/${home.samples["content-creation"][0]}/`);
});

test("topics count what their filter shows", async ({ page }) => {
  await page.goto("/");
  const [topic] = Object.values(metadata.workflows).map(entry => entry.topic);
  const link = page.getByRole("region", { name: "Duyệt theo lĩnh vực" }).locator(`a[href$="?topic=${topic}"]`);
  const count = Number((await link.locator("small").innerText()).replace(/\D/g, ""));
  await link.click();
  await expect(page.locator(".result-count")).toHaveText(`${count} workflow`);
});

test("results take the place of the samples and can be saved", async ({ page }) => {
  await page.goto("/");
  await homeSearch(page).fill(titleOf("technical-blog"));
  await homeSubmit(page).click();
  await expect(results(page).getByRole("heading", { level: 2 })).toHaveText(/^\d+ kết quả cho “/);
  await expect(samples(page)).toBeHidden();
  await expect(page.getByRole("region", { name: "Workflow nổi bật" })).toBeVisible();
  const save = results(page).getByRole("button", { name: `Lưu workflow: ${titleOf("technical-blog")}` });
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.goto("/vi/my-workflows/");
  await expect(page.getByRole("region", { name: "Đã lưu (1)" })).toContainText(titleOf("technical-blog"));
  await page.goto("/");
  await expect(samples(page)).toBeVisible();
});

test("every search is a step of its own in the history", async ({ page }) => {
  await page.goto("/");
  for (const query of ["api", "blog"]) {
    await homeSearch(page).fill(query);
    await homeSubmit(page).click();
    await expect(results(page).getByRole("heading", { level: 2 })).toContainText(`“${query}”`);
  }
  await page.goBack();
  await expect(page).toHaveURL("/?q=api");
  await expect(homeSearch(page)).toHaveValue("api");
  await expect(results(page).getByRole("heading", { level: 2 })).toContainText("“api”");
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(homeSearch(page)).toHaveValue("");
  await expect(samples(page)).toBeVisible();
});

test("trying again keeps the focus at the results", async ({ page }) => {
  let broken = true;
  await page.route("**/vi/data/search/core.json", route => broken ? route.fulfill({ status: 500, body: "" }) : route.continue());
  await page.goto("/?q=api");
  await expect(results(page).getByRole("alert")).toBeVisible();
  broken = false;
  await results(page).getByRole("button", { name: "Thử lại" }).press("Enter");
  const heading = results(page).getByRole("heading", { level: 2 });
  await expect(heading).toContainText("kết quả cho “api”");
  await expect(heading).toBeFocused();
});

test("the index loads as soon as the field has the focus", async ({ page }) => {
  await page.goto("/");
  await expect(homeSearch(page)).toBeEnabled();
  const index = page.waitForRequest("**/vi/data/search/core.json", { timeout: 5_000 });
  await homeSearch(page).focus();
  await index;
  await expect(page).toHaveURL("/");
});

test("text at 200% does not widen a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/en/"]) {
    await page.goto(path);
    await expect(page.locator("#global-query")).toBeEnabled();
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    for (const sample of await page.locator(".home-samples label").all()) {
      await sample.click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} ${await sample.innerText()}`).toBeLessThanOrEqual(390);
    }
  }
});

test("a damaged list of saved workflows is kept, and results say why nothing can be saved", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("watlas:bookmarks:v1", "{broken"));
  await page.goto("/?q=api");
  const save = results(page).getByRole("button", { name: /^Lưu workflow: / }).first();
  await expect(save).toHaveAttribute("aria-disabled", "true");
  await expect(results(page).getByRole("status")).not.toBeEmpty();
  await expect(results(page).getByRole("link", { name: "Quản lý danh sách đã lưu" })).toHaveAttribute("href", "/vi/my-workflows/");
  // It stays in reach and says why; a press changes nothing.
  await save.press("Enter");
  expect(await page.evaluate(() => localStorage.getItem("watlas:bookmarks:v1"))).toBe("{broken");
});

test("unfinished work says how far it is, and going on becomes the main action", async ({ page }) => {
  await begin(page, "ai-assisted-development");
  await begin(page, "technical-blog");
  for (const item of await page.getByRole("checkbox").all()) await item.check();
  await page.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
  await page.goto("/");
  const resume = page.getByRole("region", { name: "Tiếp tục workflow đang làm" });
  await expect(resume).toContainText("Đã xong 1/2 bước");
  await expect(resume.getByRole("link", { name: "1 workflow khác đang làm" })).toHaveAttribute("href", "/vi/my-workflows/");
  await expect(resume.getByRole("link", { name: `Tiếp tục: ${titleOf("technical-blog")}` })).toHaveClass(/main/);
  await expect(page.getByRole("link", { name: "Mở workflow này" })).toHaveClass(/plain/);
});

test("a reader without progress loads no data and no engine", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  await page.goto("/", { waitUntil: "networkidle" });
  expect(requests.filter(path => path.includes("/data/"))).toEqual([]);
});

test("no width scrolls sideways, also with work under way", async ({ page }) => {
  test.setTimeout(60_000);
  await begin(page, "ai-assisted-development");
  for (const width of [320, 390, 768, 1024, 1440, 1920]) for (const path of ["/", "/en/", "/?q=api"]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await expect(page.locator("#global-query")).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} ${width}`).toBeLessThanOrEqual(width);
  }
});

test("the page names the library it holds", async ({ page }) => {
  await page.goto("/");
  await expect(homeSearch(page)).toBeEnabled();
  await expect(page.getByRole("link", { name: `Xem toàn bộ ${library.length} workflow` })).toHaveAttribute("href", "/vi/explore/");
  await expect(page.getByRole("link", { name: `Xem toàn bộ ${metadata.collections.length} bộ` })).toHaveAttribute("href", "/vi/collections/");
});
