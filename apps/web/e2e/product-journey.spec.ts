import { expect, test, type Page } from "@playwright/test";
import { chooseTheme, homeSearch, homeSubmit, titleOf } from "./library";

const blogTitle = titleOf("technical-blog");

/** The header has the link beside its navigation, on a small screen in its menu. */
async function openMyWorkflows(page: Page) {
  const header = page.getByRole("banner");
  const menu = header.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
  await header.getByRole("link", { name: "Workflow của tôi", exact: true }).click();
}

for (const mode of [
  { width: 1440, height: 900, theme: "light" },
  { width: 390, height: 844, theme: "dark" }
] as const) {
  test(`first visit to completed workflow via discovery and saved progress (${mode.width}px ${mode.theme})`, async ({ page }) => {
    await page.setViewportSize({ width: mode.width, height: mode.height });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await chooseTheme(page, mode.theme);
    const search = homeSearch(page);
    await search.fill("tech creator toolkit");
    await homeSubmit(page).click();
    await page.getByRole("region", { name: "Kết quả tìm kiếm" }).getByRole("link", { name: /Làm nội dung kỹ thuật từ ý tưởng/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Làm nội dung kỹ thuật từ ý tưởng");
    await page.getByRole("link", { name: blogTitle }).click();
    const bookmark = page.getByRole("button", { name: `Lưu workflow: ${blogTitle}` });
    await bookmark.click();
    await expect(bookmark).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
    const guide = page.locator(".workspace-body");
    await guide.getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
    await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
    await expect(guide.getByRole("heading", { name: "Viết bản nháp", level: 2, exact: true })).toBeVisible();
    await openMyWorkflows(page);
    await expect(page.getByRole("region", { name: /Đã lưu/ }).getByRole("heading", { level: 3 }).getByRole("link", { name: blogTitle })).toBeVisible();
    await page.getByRole("region", { name: /Đang thực hiện/ }).getByRole("link", { name: `Tiếp tục workflow: ${blogTitle}` }).click();
    await expect(page).toHaveURL("/vi/workflows/technical-blog/#workflow-workspace");
    await expect(guide.getByRole("heading", { name: "Viết bản nháp", level: 2, exact: true })).toBeInViewport();
    await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
    await expect(guide.getByRole("heading", { name: "Hoàn thành workflow", level: 2, exact: true })).toBeVisible();
    await expect(guide.getByRole("region", { name: "Workflow liên quan" }).getByRole("link").first()).toBeVisible();
    await expect(guide.getByRole("link", { name: "Khám phá workflow khác" })).toBeVisible();
    await openMyWorkflows(page);
    await expect(page.getByRole("region", { name: /Đã hoàn thành/ }).getByRole("link", { name: `Xem lại workflow: ${blogTitle}` })).toBeVisible();
    await expect(page.getByRole("region", { name: /Đang thực hiện/ }).getByRole("link", { name: `Tiếp tục workflow: ${blogTitle}` })).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("data-theme", mode.theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(mode.width);
    expect(errors).toEqual([]);
  });
}
