import type { Page } from "@playwright/test";

export type View = { lang?: "vi" | "en"; theme?: "light" | "dark"; only?: string; framed?: "1"; file?: "index.html" | "dist/static.html" };

/** Sections of the showcase, in its order. `showcase.browser.ts` checks that the list is complete. */
export const SECTIONS = [
  "colors", "type", "space", "layouts", "icons", "buttons", "fields", "choices", "navigation", "reading", "messages", "dialogs",
  "workflows", "collections", "finding", "steps", "progress", "map", "shell", "trouble"
] as const;

/** Waits for the fonts of the site. The faces for the moment before (Cambria, Arial …) name installed fonts, which a computer may not have: Linux has none. */
const OURS = ["Newsreader", "Be Vietnam Pro", "IBM Plex Mono"];
export async function fontsReady(page: Page) {
  const loaded = await page.evaluate(async ours => {
    const faces = [...document.fonts].filter(font => ours.includes(font.family.replaceAll('"', "")));
    await Promise.all(faces.map(font => font.load()));
    return faces.length;
  }, OURS);
  if (!loaded) throw new Error("No font of the site in this page");
}

export async function open(page: Page, { file = "index.html", ...choices }: View = {}) {
  const url = new URL(`../../showcase/${file}`, import.meta.url);
  url.search = new URLSearchParams({ theme: "light", ...choices }).toString();
  await page.goto(url.href);
  await page.waitForSelector("[data-ready]");
  // A native select keeps the place of its words from before the font came. So: all fonts first, then one new layout.
  await fontsReady(page);
  await page.evaluate(async () => {
    document.body.hidden = true;
    void document.body.offsetHeight;
    document.body.hidden = false;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
}
