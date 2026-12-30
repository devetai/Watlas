import type { Page } from "@playwright/test";

export type View = { lang?: "vi" | "en"; theme?: "light" | "dark"; only?: string; framed?: "1"; file?: "index.html" | "dist/static.html" };

/** Sections of the showcase, in its order. `showcase.browser.ts` checks that the list is complete. */
export const SECTIONS = [
  "colors", "type", "space", "layouts", "icons", "buttons", "fields", "choices", "navigation", "reading", "messages", "dialogs",
  "workflows", "collections", "finding", "steps", "progress", "map", "shell", "trouble"
] as const;

export async function open(page: Page, { file = "index.html", ...choices }: View = {}) {
  const url = new URL(`../../showcase/${file}`, import.meta.url);
  url.search = new URLSearchParams({ theme: "light", ...choices }).toString();
  await page.goto(url.href);
  await page.waitForSelector("[data-ready]");
  // A native select keeps the place of its words from before the font came. So: all fonts first, then one new layout.
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map(font => font.load()));
    document.body.hidden = true;
    void document.body.offsetHeight;
    document.body.hidden = false;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
}
