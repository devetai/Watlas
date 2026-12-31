import { readdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { conditions, expectTheme, firstPage, homeSearch, homeSubmit, library, rows } from "./library";

const routes = readdirSync("apps/web/dist", { recursive: true, encoding: "utf8" })
  .filter(path => path.endsWith("index.html"))
  .map(path => `/${path.replaceAll("\\", "/").replace(/index\.html$/, "")}`)
  .sort();

// Every generated page is checked, in the language it is written in.
const names = {
  vi: { theme: "Giao diện", nav: "Điều hướng chính", keywords: "Từ khóa", filters: /^Bộ lọc/, active: /Chưa có gì ở đây/, start: "Bắt đầu workflow", required: "Bắt buộc", preview: "Đang xem trước" },
  en: { theme: "Theme", nav: "Main navigation", keywords: "Keyword", filters: /^Filters/, active: /Nothing here yet/, start: "Start workflow", required: "Required", preview: "Preview" },
};
// Parts of the page list, so that workers share it. Together they are every page.
// Small parts: each has to end in its time on a slow computer as well.
const size = 16;
const parts = Array.from({ length: Math.ceil(routes.length / size) }, (_, index) => ({ part: index + 1, pages: routes.slice(index * size, index * size + size) }));
const namesOf = (route: string) => names[route.startsWith("/en/") ? "en" : "vi"];

// Pages of Design System 2.0. With a mouse a control is 37.5 px high there and with a finger 44, as docs/design/DESIGN_SYSTEM.md says in
// "Sizes on a computer and on a phone". What stands outside of a sentence and is no control has 24 px at least (WCAG 2.2, 2.5.8). Every other page: 44 px always.
const versionTwo = (route: string) => ["/", "/en/"].includes(route) || /^\/(vi|en)\/(explore|collections|guides|workflows|my-workflows)\//.test(route);

async function contrastFindings(page: Page, least = 44, others = 0) {
  return page.evaluate(({ least, others }) => {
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
      ".theme select", ".search-box", ".discovery-filters input", ".discovery-filters select",
      ".button", ".domain-links a",
    ].join(",");
    for (const control of document.querySelectorAll(controls)) {
      if (!visible(control) || control.matches(":disabled")) continue;
      const style = getComputedStyle(control);
      const parent = background(control.parentElement);
      const outlineRatio = Math.max(contrast(color(style.borderTopColor), parent), contrast(background(control), parent));
      if (outlineRatio < 3 && !control.matches(".quiet")) findings.push(`control ${control.tagName} ${control.textContent?.slice(0, 45)}: ${outlineRatio.toFixed(2)}`);
      if (control.getBoundingClientRect().height < least) findings.push(`short control ${control.tagName} ${control.textContent?.slice(0, 45)}`);
    }
    if (others) for (const target of document.querySelectorAll("a, button, input, select, summary, label:has(input)")) {
      // The radio button of a sample is as large as its label, which is measured.
      if (!visible(target) || target.matches(":disabled, label > input") || getComputedStyle(target).display === "inline") continue;
      const { width, height } = target.getBoundingClientRect();
      if (Math.min(width, height) < others) findings.push(`small target ${target.tagName} ${target.textContent?.slice(0, 45)}: ${width.toFixed(1)} x ${height.toFixed(1)}`);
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
  }, { least, others });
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
    await test.step(route, () => expectTheme(page, text.theme));
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", route.startsWith("/en/") ? "en" : "vi");
    await expect(page.getByRole("navigation", { name: text.nav })).toBeVisible();
    const workflow = /\/workflows\/./.test(route);
    if (workflow) await expect(page.locator("#workflow-tools").getByRole("button").first()).toBeVisible();
    if (route.includes("/explore/")) await expect(page.getByRole("searchbox", { name: text.keywords })).toBeVisible();
    // A workflow page has a second view under the same address.
    for (const view of workflow ? ["#workflow-overview", "#workflow-workspace"] : [""]) {
      if (view === "#workflow-workspace") {
        await page.locator(`#workflow-action a[href="${view}"]`).click();
        await expect(page.locator(".wm button").first()).toBeVisible();
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      }
      const { nodes } = await cdp.send("Accessibility.getFullAXTree");
      const named = new Set(["button", "link", "combobox", "checkbox", "searchbox", "textbox", "application"]);
      const unlabeled = nodes.filter(node => !node.ignored && named.has(node.role?.value) && !node.name?.value?.trim());
      expect(unlabeled.map(node => node.role?.value), `${route}${view}`).toEqual([]);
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
      expect(errors, `${route}${view}`).toEqual([]);
    }
  }
  await cdp.detach();
});

const contrastTest = (name: string, theme: "light" | "dark", pages: string[], finger: boolean) => {
  test(name, async ({ page }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    // On a phone the diagram lies behind a button, which is measured with the page.
    const diagram = (page.viewportSize()?.width ?? 0) >= 1200;
    for (const route of pages) {
      const text = namesOf(route);
      await page.goto(route);
      await test.step(route, () => expectTheme(page, text.theme));
      if (route === "/") {
        await homeSearch(page).fill("AI");
        await homeSubmit(page).click();
        await expect(page.locator(".home-results h2")).toContainText("kết quả");
      }
      if (route.includes("/explore/")) {
        await expect(page.getByRole("searchbox", { name: text.keywords })).toBeEnabled();
        const filters = page.getByRole("button", { name: text.filters });
        if (await filters.isVisible()) await filters.click();
        await expect(page.getByRole("combobox").first()).toBeVisible();
      }
      if (route.endsWith("/my-workflows/")) await expect(page.getByRole("heading", { name: text.active })).toBeVisible();
      if (route.includes("/workflows/")) {
        await expect(page.locator("#workflow-tools").getByRole("button").first()).toBeVisible();
        expect(await contrastFindings(page, finger ? 44 : 37.5, 24), `${route} overview`).toEqual([]);
        await page.locator("#workflow-action").getByRole("button", { name: text.start }).click();
        if (diagram) await expect(page.locator(".wm button").first()).toBeVisible();
        await expect(page.locator(".workspace-body")).toBeVisible();
        if (route.includes("ai-assisted-development")) {
          await expect(page.locator(".workspace-body")).toContainText(text.required);
          await expect(page.getByRole("note").first()).toBeVisible();
          if (diagram) {
            await page.locator('.wm [data-id="start"]').click();
            await expect(page.locator(".workspace-body")).toContainText(text.preview);
          }
        }
      }
      const home = versionTwo(route);
      expect(await contrastFindings(page, home && !finger ? 37.5 : 44, home ? 24 : 0), route).toEqual([]);
    }
  });
};
for (const theme of ["light", "dark"] as const) for (const { part, pages } of parts) {
  contrastTest(`resolved text/control contrast and touch targets in ${theme} mode (part ${part})`, theme, pages, false);
}
for (const width of [390, 1280]) test.describe(`with a finger at ${width}px`, () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width, height: 844 } });
  for (const { part, pages } of parts) contrastTest(`touch targets (part ${part})`, "light", pages, true);
  test("touch targets of a filtered list", async ({ page }) => {
    await page.goto("/vi/explore/?q=api&difficulty=intermediate");
    await expect(conditions(page)).toHaveCount(2);
    await expect(rows(page).first()).toBeVisible();
    expect(await contrastFindings(page, 44, 24)).toEqual([]);
    const targets = page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link").or(conditions(page)).or(rows(page).getByRole("button"));
    expect(Math.min(...await targets.evaluateAll(list => list.map(target => target.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(44);
  });
});

test("desktop header visual order follows keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const navigation = page.getByRole("navigation", { name: "Điều hướng chính" });
  const home = page.getByRole("banner").getByRole("link", { name: "Watlas – Trang chủ" });
  const language = page.getByRole("banner").getByRole("link", { name: "English" });
  const link = (name: string) => navigation.getByRole("link", { name });
  const frames = {
    "/": [home, link("Khám phá"), link("Bộ sưu tập"), link("Hướng dẫn"), link("Giới thiệu"), page.getByRole("banner").getByRole("button", { name: "Tìm kiếm" }),
      page.getByRole("banner").getByRole("link", { name: "Workflow của tôi" }), language, page.getByRole("banner").getByRole("button", { name: /^Giao diện: / })],
    "/vi/about/": [home, language, page.getByRole("combobox", { name: "Giao diện" }), link("Tìm kiếm")],
  };
  for (const [path, stops] of Object.entries(frames)) {
    await page.goto(path);
    await expectTheme(page);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Đến nội dung chính" })).toBeFocused();
    let prior = -1;
    for (const stop of stops) {
      if (stop === language && await stop.count() === 0) continue;
      await page.keyboard.press("Tab");
      await expect(stop).toBeFocused();
      const rect = await stop.boundingBox();
      expect(rect, path).not.toBeNull();
      expect(rect?.x, path).toBeGreaterThan(prior);
      prior = rect?.x ?? prior;
      expect(await stop.evaluate(element => getComputedStyle(element).outlineStyle), path).not.toBe("none");
    }
  }
});

test("mobile dialog traps Tab, labels branches in Vietnamese, and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/vi/workflows/ai-assisted-development/#workflow-workspace");
  const open = page.getByRole("button", { name: "Xem sơ đồ" });
  await open.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Sơ đồ quy trình" });
  await expect(dialog).toBeVisible();
  const map = dialog.getByRole("list", { name: "Sơ đồ các bước và nhánh" });
  await expect(map).toBeVisible();
  await expect(map.getByRole("button", { name: /^Lập kế hoạch, nhánh “Phức tạp”, .*từ “Độ phức tạp\?”/ })).toHaveCount(1);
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
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await expect(rows(page)).toHaveCount(firstPage(library.length));
  await page.goto("/vi/workflows/ai-assisted-development/");
  await expect(page.locator(".workspace-loading")).toBeHidden();
  await expect(page.getByText("Nếu Phức tạp: Lập kế hoạch")).toBeVisible();
  await page.close();
});
