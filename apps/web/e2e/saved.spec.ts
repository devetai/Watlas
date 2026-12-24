import { expect, test, type Page } from "@playwright/test";

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const my = "/vi/my-workflows/";
const bookmarkKey = "watlas:bookmarks:v1";
const aiKey = "watlas:session:v1:ai-assisted-development";
const blogKey = "watlas:session:v1:technical-blog";
const read = (page: Page, key: string) => page.evaluate(k => localStorage.getItem(k), key);

test("bookmarks, progress and completion remain separate and persist through dashboard navigation", async ({ page }) => {
  await page.goto(ai);
  const bookmark = page.getByRole("button", { name: /Lưu workflow: .*AI Coding Agent/ });
  await expect(bookmark).toHaveAttribute("aria-pressed", "false");
  await bookmark.click();
  await expect(bookmark).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const session = await read(page, aiKey);
  expect(session).toBeTruthy();
  await page.goto(blog);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const guide = page.locator(".workspace-guide");
  await guide.getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
  await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
  await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
  await expect(guide.getByRole("heading", { name: "Hoàn thành workflow" })).toBeVisible();
  await page.goto(my);
  const saved = page.getByRole("region", { name: /Đã lưu/ });
  const current = page.getByRole("region", { name: /Đang thực hiện/ });
  const done = page.getByRole("region", { name: /Đã hoàn thành/ });
  await expect(saved.getByRole("link", { name: /AI Coding Agent/ })).toBeVisible();
  await expect(current.getByRole("link", { name: /Tiếp tục workflow: .*AI Coding Agent/ })).toHaveAttribute("href", ai);
  await expect(done.getByRole("link", { name: /Xem lại workflow: .*Technical Blog/ })).toHaveAttribute("href", blog);
  await page.reload();
  await expect(saved.getByRole("button", { name: /Lưu workflow: .*AI Coding Agent/ })).toHaveAttribute("aria-pressed", "true");
  await saved.getByRole("button", { name: /Lưu workflow: .*AI Coding Agent/ }).click();
  await expect(saved.getByRole("link", { name: /AI Coding Agent/ })).toHaveCount(0);
  expect(await read(page, aiKey)).toBe(session);
  expect(JSON.parse((await read(page, bookmarkKey)) ?? "").workflowIds).toEqual([]);
  await current.getByRole("link", { name: /Tiếp tục workflow: .*AI Coding Agent/ }).click();
  await expect(page.locator(".workspace-guide").getByRole("heading", { name: "Xác định yêu cầu" })).toBeVisible();
});

test("invalid bookmark and progress are preserved, reset only after explicit consent", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(({ bookmarkKey, aiKey }) => {
    localStorage.setItem(bookmarkKey, "{broken");
    localStorage.setItem(aiKey, "{bad-session");
  }, { bookmarkKey, aiKey });
  await page.goto(ai);
  await expect(page.getByRole("button", { name: /Lưu workflow: .*AI Coding Agent/ })).toBeDisabled();
  await page.goto(my);
  await expect(page.getByRole("region", { name: "Tiến độ cần kiểm tra" }).getByRole("link", { name: /Kiểm tra workflow/ })).toHaveAttribute("href", ai);
  const reset = page.getByRole("button", { name: "Đặt lại danh sách đã lưu" });
  await expect(reset).toBeVisible();
  page.once("dialog", dialog => dialog.dismiss());
  await reset.click();
  expect(await read(page, bookmarkKey)).toBe("{broken");
  page.once("dialog", dialog => dialog.accept());
  await reset.click();
  await expect(reset).toHaveCount(0);
  expect(JSON.parse((await read(page, bookmarkKey)) ?? "").workflowIds).toEqual([]);
  expect(await read(page, aiKey)).toBe("{bad-session");
  expect(await read(page, blogKey)).toBeNull();
});

test("unavailable localStorage is explicit and does not invent progress", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "getItem", { value() { throw new Error("blocked"); } });
  });
  await page.goto(my);
  await expect(page.getByText(/Không thể đọc danh sách đã lưu từ trình duyệt/)).toBeVisible();
  await expect(page.getByText(/Chưa đọc được tiến độ đang thực hiện/)).toBeVisible();
  await expect(page.getByText(/Chưa đọc được tiến độ đã hoàn thành/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Đặt lại danh sách đã lưu" })).toHaveCount(0);
});
