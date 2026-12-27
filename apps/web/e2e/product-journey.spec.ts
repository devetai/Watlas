import { expect, test } from "@playwright/test";
import { titleOf } from "./library";

const blogTitle = titleOf("technical-blog");

for (const mode of [
  { width: 1440, height: 900, theme: "light" },
  { width: 390, height: 844, theme: "dark" }
] as const) {
  test(`first visit to completed workflow via discovery and saved progress (${mode.width}px ${mode.theme})`, async ({ page }) => {
    await page.setViewportSize({ width: mode.width, height: mode.height });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await page.getByRole("combobox", { name: "Giao diện" }).selectOption(mode.theme);
    const search = page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" });
    await search.fill("tech creator toolkit");
    await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
    await page.getByRole("region", { name: "Kết quả tìm kiếm" }).getByRole("link", { name: /Làm nội dung kỹ thuật từ ý tưởng/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Làm nội dung kỹ thuật từ ý tưởng");
    await page.getByRole("link", { name: blogTitle }).click();
    const bookmark = page.getByRole("button", { name: `Lưu workflow: ${blogTitle}` });
    await bookmark.click();
    await expect(page.getByRole("button", { name: `Bỏ lưu workflow: ${blogTitle}` })).toBeVisible();
    await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
    const guide = page.locator(".workspace-guide");
    await guide.getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
    await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
    await expect(guide.getByRole("heading", { name: "Viết bản nháp", level: 2, exact: true })).toBeVisible();
    await page.getByRole("navigation").getByRole("link", { name: "Workflow của tôi", exact: true }).click();
    await expect(page.getByRole("region", { name: /Đã lưu/ }).getByRole("heading", { level: 3 }).getByRole("link", { name: blogTitle })).toBeVisible();
    await page.getByRole("region", { name: /Đang thực hiện/ }).getByRole("link", { name: `Tiếp tục workflow: ${blogTitle}` }).click();
    await expect(page).toHaveURL("/vi/workflows/technical-blog/#workflow-workspace");
    await expect(guide.getByRole("heading", { name: "Viết bản nháp", level: 2, exact: true })).toBeInViewport();
    await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
    await expect(guide.getByRole("heading", { name: "Hoàn thành workflow", level: 2, exact: true })).toBeVisible();
    const related = page.getByRole("region", { name: "Workflow liên quan" });
    await expect(related.getByRole("link", { name: "Khám phá thêm" })).toBeVisible();
    await page.getByRole("navigation").getByRole("link", { name: "Workflow của tôi", exact: true }).click();
    await expect(page.getByRole("region", { name: /Đã hoàn thành/ }).getByRole("link", { name: `Xem lại workflow: ${blogTitle}` })).toBeVisible();
    await expect(page.getByRole("region", { name: /Đang thực hiện/ }).getByRole("link", { name: `Tiếp tục workflow: ${blogTitle}` })).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("data-theme", mode.theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(mode.width);
    expect(errors).toEqual([]);
  });
}
