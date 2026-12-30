import { expect, type Page, test } from "@playwright/test";
import { open } from "./showcase";

const contrasts = (page: Page) => page.evaluate(() => {
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!canvas) throw new Error("no canvas");
  const paint = (value: string) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = value;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data];
  };
  const light = (color: number[]) => color.slice(0, 3).reduce((sum, value, i) => {
    const part = value / 255;
    return sum + (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4) * ([0.2126, 0.7152, 0.0722][i] ?? 0);
  }, 0);
  const behind = (element: Element | null): number[] => {
    for (let at = element; at; at = at.parentElement) {
      const color = paint(getComputedStyle(at).backgroundColor);
      if (color[3] === 255) return color;
    }
    return [255, 255, 255, 255];
  };
  const low = new Set<string>();
  let texts = 0;
  for (const element of document.querySelectorAll("main *")) {
    if (element.closest("svg, .said, .show-swatch, [aria-disabled=true], :disabled, dialog:not([open])")) continue;
    if (![...element.childNodes].some(node => node.nodeType === 3 && node.textContent?.trim())) continue;
    const style = getComputedStyle(element);
    if (element.getClientRects().length === 0) continue;
    texts++;
    const [a, b] = [light(paint(style.color)), light(behind(element))];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = Number.parseFloat(style.fontSize);
    if (ratio < (size >= 24 ? 3 : 4.5)) low.add(`${element.tagName}.${element.getAttribute("class")} ${ratio.toFixed(2)} ${element.textContent?.trim().slice(0, 30)}`);
  }
  return { low: [...low], texts };
});

for (const theme of ["light", "dark"] as const) {
  test(`has enough contrast, ${theme}`, async ({ page }) => {
    await open(page, { theme });
    const { low, texts } = await contrasts(page);
    expect(texts).toBeGreaterThan(300);
    expect(low).toEqual([]);
    const pairs = await page.locator("[data-least]").evaluateAll(all => all.map(small => ({ ratio: Number(small.getAttribute("data-ratio")), least: Number(small.getAttribute("data-least")) })));
    expect(pairs.length).toBeGreaterThan(20);
    expect(pairs.filter(pair => pair.ratio < pair.least)).toEqual([]);
  });
}

test("gives every control a name", async ({ page }) => {
  await open(page);
  const nameless = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button, a, input, select, dialog, [role=progressbar], nav, summary")]
    .filter(element => {
      const labels = (element as HTMLInputElement).labels;
      return !(element.ariaLabel || element.getAttribute("aria-labelledby") || element.textContent?.trim() || labels?.length);
    })
    .map(element => element.outerHTML.slice(0, 120)));
  expect(nameless).toEqual([]);
  const twice = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map(element => element.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  expect(twice).toEqual([]);
});

for (const { width, touch, least } of [{ width: 390, touch: true, least: 44 }, { width: 1440, touch: true, least: 44 }, { width: 1440, touch: false, least: 37.5 }]) {
  test(`has targets of ${least} px at ${width} px, ${touch ? "finger" : "mouse"}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" });
    const page = await context.newPage();
    await open(page);
    const small = await page.evaluate(() => [...document.querySelectorAll("main :is(button, a, select, input, summary)")].filter(element => {
      // Links inside a sentence are measured by the line. A box is as large as its label.
      if (element.closest("dialog:not([open])") || element.getClientRects().length === 0) return false;
      if (element.matches("a") && element.closest("p, .prose") && !element.matches("[data-alone]")) return false;
      const target = element.matches("input[type=checkbox], input[type=radio]") ? element.closest("label") ?? element : element;
      const box = target.getBoundingClientRect();
      return box.height < 24 || box.width < 24;
    }).map(element => `${element.tagName}.${element.getAttribute("class")} ${element.textContent?.slice(0, 20)} ${Math.round(element.getBoundingClientRect().width)}x${Math.round(element.getBoundingClientRect().height)}`));
    expect(small).toEqual([]);
    // Controls outside of text. The parts that the design makes smaller stand in the list.
    const main = await page.evaluate(least => [...document.querySelectorAll("main :is(.button:not(.search-foot *, .search-box *, summary), .icon-button, .check, .select select, .field input, .decision button, .pages li a, .options button)")]
      .filter(element => element.getClientRects().length > 0 && element.getBoundingClientRect().height < least - .1)
      .map(element => `${element.getAttribute("class")} ${element.getBoundingClientRect().height}`), least);
    expect(main).toEqual([]);
    await context.close();
  });
}

test("shows the focus on every control", async ({ page }) => {
  await open(page, { only: "buttons" });
  await page.keyboard.press("Tab");
  const seen = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const at = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const style = getComputedStyle(element);
      return { key: element.outerHTML.slice(0, 160), line: style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) >= 2 };
    });
    if (!at || seen.has(at.key + i)) break;
    seen.add(at.key + i);
    expect(at.line, at.key).toBe(true);
    await page.keyboard.press("Tab");
  }
  expect(seen.size).toBeGreaterThan(15);
});

test("stands still when the reader asks for it", async ({ page }) => {
  await open(page);
  const moving = await page.evaluate(() => [...document.querySelectorAll("main *")].filter(element => {
    const style = getComputedStyle(element);
    return style.transitionDuration.split(",").some(time => Number.parseFloat(time) > 0 && style.transitionProperty !== "none") || style.animationName !== "none";
  }).length);
  expect(moving).toBe(0);
});

test("works in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const lines = await page.evaluate(() => {
    const style = (selector: string) => getComputedStyle(document.querySelector(selector) as Element);
    // A transparent outline gets a color from the system here. Its width counts only if it differs from the ground of the part.
    const outline = (selector: string) => {
      const { outlineStyle, outlineWidth, outlineColor, backgroundColor } = style(selector);
      const seen = outlineStyle === "solid" && !/^(?:transparent|rgba\(.*, 0\))$/.test(outlineColor) && outlineColor !== backgroundColor;
      return seen ? outlineWidth : `not seen: ${outlineStyle} ${outlineColor}`;
    };
    return {
      notice: outline(".notice"),
      code: style(".code").borderTopWidth,
      tooltip: outline(".tooltip"),
      option: style(".decision button").borderTopWidth,
      chosen: style('.decision button[aria-pressed="true"]').borderTopWidth,
      cover: style(".collections-cover").borderTopWidth,
      pressed: style('.switch button[aria-pressed="true"]').backgroundColor !== style('.switch button[aria-pressed="false"]').backgroundColor,
      tick: style(".check input:checked").backgroundColor !== style(".check input:not(:checked, :disabled)").backgroundColor,
      piece: style('.progress i[data-state="done"]').backgroundColor !== style('.progress i[data-state="open"]').backgroundColor
    };
  });
  expect(lines).toEqual({ notice: "1px", code: "1px", tooltip: "1px", option: "1px", chosen: "3px", cover: "1px", pressed: true, tick: true, piece: true });
});
