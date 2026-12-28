import { readdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { firstPage, library } from "./library";

const routes = readdirSync("apps/web/dist", { recursive: true, encoding: "utf8" })
  .filter(path => path.endsWith("index.html"))
  .map(path => `/${path.replace(/index\.html$/, "")}`)
  .sort();

// Every generated page is checked, in the language it is written in.
const names = {
  vi: { theme: "Giao diện", nav: "Điều hướng chính", keywords: "Từ khóa", apply: "Áp dụng bộ lọc", active: /Đang thực hiện/, start: "Bắt đầu workflow", required: "Bắt buộc", preview: "Đang xem trước" },
  en: { theme: "Theme", nav: "Main navigation", keywords: "Keyword", apply: "Apply filters", active: /In progress/, start: "Start workflow", required: "Required", preview: "Preview" },
};
// Parts of the page list, so that workers share it. Together they are every page.
const parts = Array.from({ length: Math.ceil(routes.length / 45) }, (_, index) => ({ part: index + 1, pages: routes.slice(index * 45, index * 45 + 45) }));
const namesOf = (route: string) => names[route.startsWith("/en/") ? "en" : "vi"];

async function contrastFindings(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas unavailable for resolved-color checks");
    const color = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    };
    const luminance = (rgb: number[]) => rgb.slice(0, 3).reduce((total, component, index) => {
      const x = component / 255;
      return total + (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4) *
        [0.2126, 0.7152, 0.0722][index];
    }, 0);
    const contrast = (a: number[], b: number[]) => {
      const first = luminance(a);
      const second = luminance(b);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };
    const background = (element: Element | null): number[] => {
      if (!element) return color("white");
      const own = color(getComputedStyle(element).backgroundColor);
      if (own[3] === 255) return own;
      const parent = background(element.parentElement);
      const alpha = own[3] / 255;
      return own.slice(0, 3).map((value, index) => value * alpha + parent[index] * (1 - alpha));
    };
    const visible = (element: Element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return rect.height > 1 && rect.width > 1 && style.visibility === "visible" && style.display !== "none";
    };
    const findings: string[] = [];
    // Restrict this check to resolved solid colors used by the current UI. A manual
    // review is still needed for gradients, imagery, opacity, and external content.
    const controls = [
      ".theme select", ".global-search input", ".discovery-filters input", ".discovery-filters select",
      ".button", ".domain-links a",
    ].join(",");
    for (const control of document.querySelectorAll(controls)) {
      if (!visible(control) || control.matches(":disabled")) continue;
      const style = getComputedStyle(control);
      const parent = background(control.parentElement);
      const outlineRatio = Math.max(contrast(color(style.borderTopColor), parent), contrast(background(control), parent));
      if (outlineRatio < 3 && !control.matches(".quiet")) findings.push(`control ${control.tagName} ${control.textContent?.slice(0, 45)}: ${outlineRatio.toFixed(2)}`);
      if (control.getBoundingClientRect().height < 44) findings.push(`short control ${control.tagName} ${control.textContent?.slice(0, 45)}`);
    }
    for (const element of document.querySelectorAll("body *")) {
      if (element.closest("svg") || !visible(element) || element.closest(":disabled")) continue;
      const text = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      if (!text.length) continue;
      const style = getComputedStyle(element);
      const textColor = color(style.color);
      if (textColor[3] !== 255) continue;
      const ratio = contrast(textColor, background(element));
      const required = Number.parseFloat(style.fontSize) >= 24 ||
        (Number.parseFloat(style.fontSize) >= 18.67 && Number.parseInt(style.fontWeight, 10) >= 700) ? 3 : 4.5;
      if (ratio < required) findings.push(`text ${element.tagName} ${text[0].textContent?.trim().slice(0, 45)}: ${ratio.toFixed(2)} < ${required}`);
    }
    return findings;
  });
}

test("the page list is the built site", () => {
  expect(routes.length).toBeGreaterThanOrEqual(22);
  expect(parts.flatMap(({ pages }) => pages)).toEqual(routes);
});

for (const { part, pages } of parts) test(`all generated pages have semantic landmarks, named controls, and unique IDs (part ${part})`, async ({ page }) => {
  test.setTimeout(90_000);
  const cdp = await page.context().newCDPSession(page);
  for (const route of pages) {
    const text = namesOf(route);
    await page.goto(route);
    await expect(page.getByRole("combobox", { name: text.theme })).toBeVisible();
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", route.startsWith("/en/") ? "en" : "vi");
    await expect(page.getByRole("navigation", { name: text.nav })).toBeVisible();
    if (route.includes("/workflows/")) await expect(page.locator(".diagram-steps button").first()).toBeVisible();
    if (route.includes("/explore/")) await expect(page.getByRole("searchbox", { name: text.keywords })).toBeVisible();
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const named = new Set(["button", "link", "combobox", "checkbox", "searchbox", "textbox", "application"]);
    const unlabeled = nodes.filter(node => !node.ignored && named.has(node.role?.value) && !node.name?.value?.trim());
    expect(unlabeled.map(node => node.role?.value), route).toEqual([]);
    const errors = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map(element => element.id);
      const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
      return [
        ...duplicates.map(id => `duplicate id: ${id}`),
        ...[...document.querySelectorAll("[aria-labelledby],[aria-describedby]")].flatMap(element =>
          ["aria-labelledby", "aria-describedby"].flatMap(attribute =>
            (element.getAttribute(attribute) ?? "").split(/\s+/).filter(Boolean)
              .filter(id => !document.getElementById(id)).map(id => `missing ${attribute}: ${id}`))),
      ];
    });
    expect(errors, route).toEqual([]);
  }
  await cdp.detach();
});

for (const theme of ["light", "dark"] as const) for (const { part, pages } of parts) {
  test(`resolved text/control contrast and touch targets in ${theme} mode (part ${part})`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    for (const route of pages) {
      const text = namesOf(route);
      await page.goto(route);
      await expect(page.getByRole("combobox", { name: text.theme })).toBeVisible();
      if (route === "/") {
        await page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" }).fill("AI");
        await page.locator(".global-search form").getByRole("button", { name: "Tìm kiếm" }).click();
        await expect(page.locator(".search-results .result-count")).toContainText("kết quả");
      }
      if (route.includes("/explore/")) {
        await expect(page.getByRole("button", { name: text.apply })).toBeEnabled();
        await page.locator(".advanced-filters summary").click();
      }
      if (route.endsWith("/my-workflows/")) await expect(page.getByRole("heading", { name: text.active })).toBeVisible();
      if (route.includes("/workflows/")) {
        await page.getByRole("button", { name: text.start }).click();
        await expect(page.locator(".diagram-steps button").first()).toBeVisible();
        await expect(page.locator(".workspace-guide")).toBeVisible();
        if (route.includes("ai-assisted-development")) {
          await expect(page.locator(".workspace-guide")).toContainText(text.required);
          await expect(page.getByRole("note").first()).toBeVisible();
          await page.locator('.diagram-steps button[data-id="start"]').click();
          await expect(page.locator(".workspace-guide")).toContainText(text.preview);
        }
      }
      expect(await contrastFindings(page), route).toEqual([]);
    }
  });
}

test("desktop header visual order follows keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Giao diện" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Đến nội dung chính" })).toBeFocused();
  const stops = [
    page.getByRole("link", { name: "Watlas – Trang chủ" }),
    ...await page.locator("header a[hreflang]").all(),
    page.getByRole("combobox", { name: "Giao diện" }),
    page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Tìm kiếm" }),
  ];
  let prior = -1;
  for (const stop of stops) {
    await page.keyboard.press("Tab");
    await expect(stop).toBeFocused();
    const rect = await stop.boundingBox();
    expect(rect).not.toBeNull();
    expect(rect?.x).toBeGreaterThan(prior);
    prior = rect?.x ?? prior;
    expect(await stop.evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe("none");
  }
});

test("mobile dialog traps Tab, labels branches in Vietnamese, and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/vi/workflows/ai-assisted-development/");
  const open = page.getByRole("button", { name: "Xem sơ đồ" });
  await open.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Sơ đồ quy trình" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("application", { name: "Sơ đồ các bước và nhánh" })).toBeVisible();
  await expect(dialog.getByRole("img", { name: "Từ Độ phức tạp? đến Lập kế hoạch · Phức tạp" })).toHaveCount(1);
  for (let index = 0; index < 30; index++) {
    await page.keyboard.press("Tab");
    // Native modal may briefly return focus to the browser viewport between wraps;
    // no focusable page element outside the modal may receive focus.
    expect(await page.evaluate(() => document.activeElement === document.body ||
      !!document.activeElement?.closest("dialog[open]"))).toBeTruthy();
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test("static browsing stays usable without JavaScript; hydration placeholders do not block content", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/vi/explore/");
  await expect(page.locator(".discovery-filters")).toBeHidden();
  await expect(page.locator(".entry")).toHaveCount(firstPage(library.length));
  await page.goto("/vi/workflows/ai-assisted-development/");
  await expect(page.locator(".workspace-loading")).toBeHidden();
  await expect(page.getByText("Phức tạp → Lập kế hoạch")).toBeVisible();
  await page.close();
});
