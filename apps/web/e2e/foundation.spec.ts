import { expect, test } from "@playwright/test";
import { library, titleOf } from "./library";

const blogTitle = titleOf("technical-blog");

test("static catalog and branch labels work without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thư viện workflow");
  await expect(page.locator(".entry")).toHaveCount(6);
  await expect(page.getByRole("link", { name: `Xem toàn bộ ${library.length} workflow` })).toHaveAttribute("href", "/vi/explore/");
  await expect(page.locator(".entry[href='/vi/workflows/debug-reproduction/']")).toBeVisible();
  await page.locator(".entry[href='/vi/workflows/ai-assisted-development/']").click();
  await expect(page.locator("noscript p")).toBeVisible();
  await expect(page.locator("noscript p")).toContainText("Bật JavaScript để thực hiện workflow tương tác.");
  await expect(page.getByText("Đơn giản → Triển khai")).toBeVisible();
  await expect(page.getByText("Phức tạp → Lập kế hoạch")).toBeVisible();
  await page.getByRole("link", { name: /Thư viện workflow/ }).click();
  await page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link", { name: /^Content Creation/ }).click();
  await page.getByRole("link", { name: blogTitle }).click();
  await expect(page.getByText("Viết bản nháp", { exact: true })).toBeVisible();
  await page.close();
});

test("keyboard skip link, palette persistence and system reset", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Đến nội dung chính" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const theme = page.getByRole("combobox", { name: "Giao diện" });
  await theme.selectOption("dark");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expect(theme).toHaveValue("dark");
  await theme.selectOption("system");
  const original = await page.locator("body").evaluate(el => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).not.toHaveCSS("background-color", original);
});

test("320px mobile catalog and previews have no page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  for (const path of ["/", "/vi/workflows/technical-blog/", "/vi/workflows/ai-assisted-development/"]) {
    await page.goto(path);
    await expect(page.getByRole("combobox")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});

test("Vietnamese titles keep their accents on the letters", async ({ page }) => {
  await page.goto("/vi/workflows/debug-reproduction/");
  const title = page.getByRole("heading", { level: 1 });
  // Georgia has none of the stacked letters: the browser would draw their second accent beside them.
  expect(await title.evaluate(heading => getComputedStyle(heading).fontFamily)).toMatch(/Cambria.*Georgia/);
  // Only a system with Cambria can show the result; elsewhere the letters depend on the fonts of that system.
  const detached = await title.evaluate(heading => {
    const width = (text: string, family = "") => {
      const probe = document.createElement("span");
      probe.textContent = text;
      probe.style.fontFamily = family;
      heading.append(probe);
      const measured = probe.getBoundingClientRect().width;
      probe.remove();
      return measured;
    };
    if (width("Wim", "Cambria, monospace") === width("Wim", "monospace")) return [];
    return ["âầấẩẫậ", "êềếểễệ", "ôồốổỗộ", "ăằắẳẵặ", "ơờớởỡợ", "ưừứửữự"].flatMap(([base, ...marked]) =>
      marked.filter(letter => width(letter) > width(base as string) * 1.2));
  });
  expect(detached).toEqual([]);
});
