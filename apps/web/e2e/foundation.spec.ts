import { expect, test } from "@playwright/test";
import { chooseTheme, expectChosenTheme, expectTheme, library, titleOf } from "./library";

const blogTitle = titleOf("technical-blog");

test("static catalog and branch labels work without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Biết việc nào làm trước, chỗ nào phải chọn.");
  const featured = page.getByRole("region", { name: "Workflow nổi bật" });
  await expect(featured.locator(".entry")).toHaveCount(6);
  await expect(page.getByRole("link", { name: `Xem toàn bộ ${library.length} workflow` })).toHaveAttribute("href", "/vi/explore/");
  await expect(featured.getByRole("link", { name: titleOf("debug-reproduction") })).toBeVisible();
  await featured.getByRole("link", { name: titleOf("ai-assisted-development") }).click();
  await expect(page.locator("main noscript p")).toBeVisible();
  await expect(page.locator("main noscript p")).toContainText("Bật JavaScript để thực hiện workflow tương tác.");
  await expect(page.getByText("Nếu Đơn giản: Triển khai")).toBeVisible();
  await expect(page.getByText("Nếu Phức tạp: Lập kế hoạch")).toBeVisible();
  await page.getByRole("link", { name: /Thư viện workflow/ }).click();
  await page.getByRole("region", { name: "Duyệt theo lĩnh vực" }).getByRole("link", { name: "Content Creation", exact: true }).click();
  await page.getByRole("rowheader").getByRole("link", { name: blogTitle }).click();
  await expect(page.getByRole("heading", { name: "Viết bản nháp" })).toBeVisible();
  await page.close();
});

test("keyboard skip link, palette persistence and system reset", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Đến nội dung chính" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await chooseTheme(page, "dark");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expectChosenTheme(page, "dark");
  await chooseTheme(page, "system");
  const original = await page.locator("body").evaluate(el => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).not.toHaveCSS("background-color", original);
});

test("320px mobile catalog and previews have no page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  for (const path of ["/", "/vi/workflows/technical-blog/", "/vi/workflows/ai-assisted-development/"]) {
    await page.goto(path);
    await expectTheme(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});

test("Vietnamese titles keep their accents on the letters", async ({ page }) => {
  await page.goto("/vi/workflows/debug-reproduction/");
  const title = page.getByRole("heading", { level: 1 });
  // Georgia has none of the stacked letters: the browser would draw their second accent beside them. So it stands in no place of the list.
  const family = await title.evaluate(heading => getComputedStyle(heading).fontFamily);
  expect(family).toMatch(/^Newsreader, Cambria\b/);
  expect(family).not.toContain("Georgia");
  await page.evaluate(() => document.fonts.ready);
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
