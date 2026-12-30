import { expect, test } from "@playwright/test";
import { open } from "./showcase";

test("Dialog holds the focus, closes with Escape and gives the focus back", async ({ page }) => {
  await open(page, { only: "dialogs" });
  const opener = page.getByRole("button", { name: "Mở sơ đồ" });
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Sơ đồ" });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    // The browser itself may take a turn between the last and the first control, the page behind never.
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog[open]"))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
  // It opens again after every way to close it.
  await opener.click();
  await expect(dialog).toBeVisible();
});

test("ConfirmDialog starts on the safe answer", async ({ page }) => {
  await open(page, { only: "dialogs" });
  const opener = page.getByRole("button", { name: "Xóa tiến độ" }).first();
  await opener.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("button", { name: "Không, giữ nguyên" })).toBeFocused();
  await expect(dialog).toHaveAccessibleDescription(/Không lấy lại được/);
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("Dropdown opens, closes with Escape and when the focus leaves", async ({ page }) => {
  await open(page, { only: "choices" });
  const button = page.getByRole("button", { name: "Cách xem" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const panel = page.locator(`[id="${await button.getAttribute("aria-controls")}"]`);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(panel.getByRole("button", { name: "Theo chủ đề" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  await page.mouse.click(5, 5);
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("choices answer to the keys of the browser", async ({ page }) => {
  await open(page, { only: "choices" });
  const box = page.getByRole("checkbox").nth(1);
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).toBeChecked();
  await page.getByRole("radio", { name: /Lỗi lặp ổn định/ }).first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /Lỗi gián đoạn/ }).first()).toBeChecked();
  const view = page.getByRole("group", { name: "Cách xem" }).first().getByRole("button", { name: "Theo chủ đề" });
  await view.focus();
  await page.keyboard.press("Enter");
  await expect(view).toHaveAttribute("aria-pressed", "true");
});

test("Tooltip shows on focus and hides with Escape until the next move", async ({ page }) => {
  await open(page, { only: "buttons" });
  const button = page.getByRole("button", { name: "Đóng" });
  const tooltip = button.locator(".tooltip");
  await page.getByRole("button", { name: "Bắt đầu lại" }).last().focus();
  await button.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(tooltip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await button.hover();
  await expect(tooltip).toBeVisible();
  // The pointer may rest on it.
  await tooltip.hover();
  await expect(tooltip).toBeVisible();
});

test("a locked button keeps its place and its reason", async ({ page }) => {
  await open(page, { only: "steps" });
  const button = page.getByRole("button", { name: "Hoàn thành bước" }).first();
  await button.focus();
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleDescription("Còn 1 mục bắt buộc cần đánh dấu.");
  await page.keyboard.press("Enter");
  // The press shows what is missing instead of doing nothing.
  const missing = page.getByRole("checkbox", { name: /Đã kiểm tra ca đối chứng/ }).first();
  await expect(missing).toHaveAttribute("aria-invalid", "true");
  await missing.press("Space");
  await expect(button).not.toHaveAttribute("aria-disabled", "true");
});

test("DecisionOptions decides with one press, and not while it is locked", async ({ page }) => {
  await open(page, { only: "steps" });
  const groups = page.getByRole("group", { name: "Chọn nhánh" });
  const first = groups.nth(0).getByRole("button").first();
  await first.press("Enter");
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(first).toContainText("Đã chọn");
  const locked = groups.nth(2).getByRole("button").first();
  await expect(locked).toHaveAccessibleDescription(/Bạn đang đọc trước/);
  await locked.press("Enter");
  await expect(locked).toHaveAttribute("aria-pressed", "false");
});

test("SearchDialog moves through the results from the field", async ({ page }) => {
  await open(page, { only: "finding" });
  const opener = page.getByRole("button", { name: "Tìm kiếm", exact: true });
  await opener.click();
  const field = page.getByRole("combobox");
  await expect(field).toBeFocused();
  const selected = () => page.getByRole("dialog").locator('[aria-selected="true"]');
  await expect(selected()).toHaveCount(1);
  await page.keyboard.press("ArrowDown");
  await expect(selected()).toContainText("Development");
  await page.keyboard.press("End");
  await expect(selected()).toContainText("Content Creation");
  await page.keyboard.press("ArrowDown");
  await expect(selected()).toContainText("AI");
  expect(await field.getAttribute("aria-activedescendant")).toBe(await selected().getAttribute("id"));
  await page.keyboard.type("tai hien");
  await expect(selected()).toContainText("Tái hiện và khoanh vùng lỗi phần mềm");
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText("1 workflow");
  await page.keyboard.type("zz");
  await expect(page.getByRole("dialog")).toContainText("Không có kết quả");
  await page.getByRole("dialog").getByRole("button", { name: "Xóa" }).click();
  await expect(field).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(opener).toBeFocused();
});

test("SiteHeader opens its menu on a phone and closes it with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, { only: "shell" });
  const button = page.getByRole("button", { name: "Menu" });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const link = page.locator(".menu").getByRole("link", { name: "Hướng dẫn" });
  await expect(link).toBeVisible();
  await link.focus();
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(button).toBeFocused();
  // The focus may also still be on the button that opened it.
  await button.press("Enter");
  await expect(link).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  // A wide window has the names of the pages in the band.
  await button.click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(".menu")).toBeHidden();
  await expect(page.locator(".nav").getByRole("link", { name: "Hướng dẫn" })).toBeVisible();
});

test("WorkflowTable sorts from its heads", async ({ page }) => {
  await open(page, { only: "workflows" });
  const head = page.getByRole("columnheader", { name: "Thời lượng" });
  await expect(head).toHaveAttribute("aria-sort", "ascending");
  await head.getByRole("button").press("Enter");
  await expect(head).toHaveAttribute("aria-sort", "descending");
  await page.setViewportSize({ width: 390, height: 844 });
  // As a list it has no heads, and is still a table for screen readers.
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(5);
});

test("a message stays with a way back and leaves without one", async ({ page }) => {
  await page.clock.install();
  await open(page, { only: "messages" });
  const region = page.locator(".toasts");
  await expect(region).toBeAttached();
  await page.getByRole("button", { name: "toast()" }).click();
  await expect(region).toContainText("Đã bỏ lưu.");
  await page.clock.fastForward(10_000);
  await expect(region).toContainText("Đã bỏ lưu.");
  await region.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(region).toBeEmpty();
});

test("Code copies, or says how when the browser refuses", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, { only: "reading" });
  const code = page.locator(".code").first();
  // The long line can be reached and scrolled with the keyboard.
  await expect(code.locator("pre")).toHaveAttribute("tabindex", "0");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("no")) } }));
  await code.getByRole("button").click();
  await expect(code.getByRole("status")).toHaveText(/nhấn Ctrl\+C/);
  expect(await page.evaluate(() => getSelection()?.toString())).toContain("git bisect start");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.resolve() } }));
  await code.getByRole("button").click();
  await expect(code.getByRole("button")).toHaveText("Đã sao chép");
});
