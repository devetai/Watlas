import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { open, SECTIONS } from "./showcase";

/**
 * Every section once at each main width, wide in light and narrow in dark, in Vietnamese. All pairs would double the size of the repository
 * and find little more: both themes use the same rules with other values, and those are tested by number. The other widths and English are
 * looked at where the layout of a part or the length of its words can change.
 *
 * The pictures belong to one browser on one system (README). A picture that differs without a change of ours means: another browser.
 */
const take = process.env.DESIGN_TAKE;
/** Compares with the picture of the repository. With DESIGN_TAKE it only takes one, in the same way, and writes it into that folder. */
async function picture(what: Page | Locator, name: string) {
  if (take) await what.screenshot({ path: join(take, name), animations: "disabled", caret: "hide" });
  else await expect(what).toHaveScreenshot(name);
}

type Shot = { width: number; theme: "light" | "dark"; lang: "vi" | "en"; sections: readonly string[] };
const LAYOUT = ["fields", "workflows", "collections", "steps", "shell"];
const SHOTS: readonly Shot[] = [
  { width: 1440, theme: "light", lang: "vi", sections: SECTIONS },
  { width: 390, theme: "dark", lang: "vi", sections: SECTIONS },
  // Not the header: the frame of the showcase is narrower than a page.
  { width: 320, theme: "light", lang: "vi", sections: LAYOUT.filter(name => name !== "shell") },
  { width: 768, theme: "light", lang: "vi", sections: LAYOUT },
  { width: 1920, theme: "light", lang: "vi", sections: ["layouts", "workflows", "collections", "shell"] },
  { width: 320, theme: "light", lang: "en", sections: ["fields", "workflows", "steps"] },
  { width: 1440, theme: "light", lang: "en", sections: ["type", "workflows", "collections", "steps", "map"] },
  { width: 768, theme: "dark", lang: "en", sections: ["progress", "shell", "trouble"] }
];

for (const { width, theme, lang, sections } of SHOTS) {
  for (const section of sections) {
    test(`${section} ${width} ${theme} ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, { only: section, theme, lang });
      // Selectors like .toasts lie over the page and belong to no section.
      await picture(page.locator(`#${section}`), `${section}-${width}-${theme}-${lang}.png`);
    });
  }
}

const OPEN = [
  { name: "dialog", section: "dialogs", button: "Mở sơ đồ" },
  { name: "question", section: "dialogs", button: "Xóa tiến độ" },
  { name: "search", section: "finding", button: "Tìm kiếm" },
  { name: "dropdown", section: "choices", button: "Cách xem" }
];
for (const { name, section, button } of OPEN) {
  for (const width of [390, 1440]) {
    test(`${name} open ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, { only: section });
      await page.getByRole("button", { name: button, exact: true }).first().click();
      await page.mouse.move(0, 0);
      await picture(page, `${name}-open-${width}.png`);
    });
  }
}
test("menu open 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await open(page, { only: "shell" });
  await page.getByRole("button", { name: "Menu" }).click();
  await picture(page.locator("#shell"), "menu-open-390.png");
});
for (const width of [390, 1440]) {
  test(`toast open ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, { only: "messages" });
    await page.getByRole("button", { name: "toast()", exact: true }).click();
    await page.mouse.move(0, 0);
    await picture(page.locator(".toasts .toast"), `toast-open-${width}.png`);
  });
}
