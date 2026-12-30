import { expect, test } from "@playwright/test";
import { open, SECTIONS } from "./showcase";

const WIDTHS = [320, 390, 768, 1440, 1920];

test("shows every section and works without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => message.type() === "error" && errors.push(message.text()));
  await open(page);
  expect(await page.locator("main > section").evaluateAll(all => all.map(section => section.id))).toEqual([...SECTIONS]);
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
  expect(errors).toEqual([]);
});

test("switches theme, language and width", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Tối", exact: true }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page.locator("#buttons")).toContainText("Continue");
  await page.getByRole("button", { name: "390 px" }).click();
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("#buttons")).toContainText("Continue");
  expect(await frame.locator("html").evaluate(html => [html.dataset.theme, innerWidth])).toEqual(["dark", 390]);
});

test("static HTML and React agree", async ({ page }) => {
  await open(page, { file: "dist/static.html" });
  expect(await page.evaluate(() => (window as unknown as { hydrationErrors: string[] }).hydrationErrors)).toEqual([]);
  // It answers after hydration.
  await page.locator("#choices").getByRole("button", { name: "Theo chủ đề" }).first().click();
  await expect(page.locator("#choices").getByRole("button", { name: "Theo chủ đề" }).first()).toHaveAttribute("aria-pressed", "true");
});

test("reads and leads on without script", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(new URL("../../showcase/dist/static.html", import.meta.url).href);
  const header = page.locator("#shell .masthead");
  await expect(header.getByRole("link", { name: "Bộ sưu tập" })).toBeVisible();
  await expect(header.getByRole("button")).toHaveCount(0);
  await expect(page.locator("#workflows").getByRole("link", { name: "Cải thiện prompt bằng bộ kiểm thử" }).first()).toBeVisible();
  await context.close();
});

for (const width of WIDTHS) {
  for (const lang of ["vi", "en"] as const) {
    test(`does not scroll sideways at ${width} px, ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, { lang });
      const wide = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        const held = (element: Element) => !!element.closest(".said, .tooltip, .show-scroll, .show-steps, pre, .skip, svg");
        return [...document.querySelectorAll("main *")]
          .filter(element => !held(element) && element.getBoundingClientRect().right > limit + 1)
          .map(element => `${element.tagName}.${element.getAttribute("class")}`);
      });
      expect(wide).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
}

for (const width of [390, 1440]) {
  test(`holds text at 200% at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, { framed: "1" });
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const cut = await page.evaluate(() => [...document.querySelectorAll("main *")].filter(element => {
      const style = getComputedStyle(element);
      // A field scrolls its own text; what has one pixel is only for screen readers.
      if (element.closest("input, svg, .show-scroll, .show-steps, pre") || element.clientWidth <= 1 || style.visibility === "hidden") return false;
      const hides = style.overflowX === "hidden" || style.overflowX === "clip";
      return hides && element.scrollWidth > element.clientWidth + 1;
    }).map(element => `${element.tagName}.${element.getAttribute("class")}`));
    expect(cut).toEqual([]);
  });
}

test("a frame that scrolls cuts no name of a map", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, { only: "map" });
  const cut = await page.locator(".show-scroll").evaluateAll(frames => frames.flatMap(frame => {
    const { top } = frame.getBoundingClientRect();
    // Only upwards: a frame can be scrolled down to what hangs over there.
    return [...frame.querySelectorAll("em, b, small")].filter(name => name.getBoundingClientRect().top < top).map(name => name.textContent);
  }));
  expect(cut).toEqual([]);
});
