import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";
import { library, metadata, titleOf } from "./library";

const path = "/vi/collections/path-new-developer/";
const thematic = "/vi/collections/agent-building/";
const order = metadata.collections.find(({ id }) => id === "path-new-developer")?.workflowIds ?? [];
const isPath = ({ id }: { id: string }) => id.startsWith("path-");
const key = "watlas:bookmarks:v1";
const list = (page: Page) => page.getByRole("region", { name: /^(Thứ tự nên làm|Workflow trong bộ sưu tập)$/ });
const saveOf = (page: Page, id: string) => list(page).getByRole("button", { name: `Lưu workflow: ${titleOf(id)}`, exact: true });
const saved = (page: Page) => page.evaluate(name => JSON.parse(localStorage.getItem(name) ?? "null")?.workflowIds ?? [], key);

test.describe("list of collections", () => {
  test("leads to every collection once, paths with their workflows in order", async ({ page }) => {
    await page.goto("/vi/collections/");
    const paths = page.getByRole("region", { name: "Lộ trình theo thứ tự" });
    const goals = page.getByRole("region", { name: "Theo mục tiêu công việc" });
    const hrefs = (part: typeof paths) => part.getByRole("heading").getByRole("link").evaluateAll(links => links.map(link => link.getAttribute("href")));
    const address = ({ id }: { id: string }) => `/vi/collections/${id}/`;
    expect(await hrefs(paths)).toEqual(metadata.collections.filter(isPath).map(address));
    expect((await hrefs(goals)).sort()).toEqual(metadata.collections.filter(one => !isPath(one)).map(address).sort());
    for (const [i, one] of metadata.collections.filter(isPath).entries()) {
      const steps = paths.locator("ol").nth(i).getByRole("link");
      expect(await steps.evaluateAll(links => links.map(link => link.getAttribute("href")))).toEqual(one.workflowIds.map(id => `/vi/workflows/${id}/`));
    }
    await expect(goals.getByRole("heading", { level: 3 })).toHaveText([/AI$/, /Development$/, /Content Creation$/]);
    await paths.getByRole("link", { name: "Chọn lộ trình" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chọn lộ trình học phù hợp");
  });

  test("a small library is one group and has no empty part for paths", async ({ page }) => {
    await page.goto("/en/collections/");
    await expect(page.getByRole("region")).toHaveCount(1);
    await expect(page.getByRole("region", { name: "By goal" }).getByRole("heading", { level: 3 })).toHaveCount(4);
  });
});

test("a cover is cut at the left and right only", async ({ page }) => {
  const cut = () => page.locator(".cover-art").evaluateAll(covers => covers.flatMap(cover => {
    const { width, height } = cover.getBoundingClientRect();
    const [, , wide = 1, high = 1] = (cover.getAttribute("viewBox") ?? "").split(" ").map(Number);
    const hidden = high * Math.max(width / wide, height / high) - height;
    const frame = cover.parentElement?.getBoundingClientRect().height ?? 0;
    return hidden > 1 || Math.abs(frame - height) > 1 ? [`${Math.round(width)} x ${Math.round(height)} in ${Math.round(frame)}: ${Math.round(hidden)} px cut`] : [];
  }));
  for (const address of ["/vi/collections/", thematic, "/vi/collections/ai-quality-toolkit/", "/", "/vi/explore/development/"]) {
    await page.goto(address);
    await expect(page.locator(".cover-art").first()).toBeAttached();
    for (const width of [320, 390, 620, 768, 959, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await cut(), `${address} at ${width}`).toEqual([]);
    }
  }
});

test("the lines of a chain keep their weight in any order of the sheets", async ({ page }) => {
  await page.goto(path);
  const width = await page.locator(".strand").first().evaluate(strand => {
    const late = new CSSStyleSheet();
    late.replaceSync(".route-art { stroke-width: 1.5; }");
    document.adoptedStyleSheets = [late];
    return getComputedStyle(strand).strokeWidth;
  });
  expect(width).toBe("1.75px");
});

test("related collections begin at one height", async ({ page }) => {
  const related = page.getByRole("region", { name: "Bộ sưu tập liên quan" }).getByRole("article");
  for (const { id } of metadata.collections) {
    await page.goto(`/vi/collections/${id}/`);
    const tops = await related.evaluateAll(items => items.map(item => Math.round(item.getBoundingClientRect().top)));
    expect(new Set(tops).size, id).toBeLessThanOrEqual(1);
  }
});

test.describe("a collection", () => {
  test("a path begins with its first workflow and numbers the rest", async ({ page }) => {
    await page.goto(path);
    const start = page.getByRole("link", { name: new RegExp(`^Bắt đầu từ workflow 1 ?: ${titleOf(order[0] ?? "")}$`) });
    await expect(start).toHaveAttribute("href", `/vi/workflows/${order[0]}/`);
    await expect(list(page).locator("ol.path-order > li > b")).toHaveText(order.map((_, i) => String(i + 1)));
    const minutes = order.reduce((sum, id) => sum + (library.find(workflow => workflow.id === id)?.estimatedMinutes ?? 0), 0);
    await expect(list(page).getByRole("definition")).toHaveText(`${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`);
    // Without an order there is no first step.
    await page.goto(thematic);
    await expect(page.getByRole("link", { name: /^Bắt đầu từ/ })).toHaveCount(0);
  });

  test("the links beside a path move the focus to their question", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(path);
    const links = page.getByRole("navigation", { name: "Đọc thêm trong bộ này" }).getByRole("link");
    await expect(links).toHaveCount(4);
    for (const link of await links.all()) {
      const name = await link.innerText();
      await link.press("Enter");
      await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeFocused();
      await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeInViewport();
    }
  });

  test("saves from the list, stays in step with another tab, and knows it later", async ({ page, context }) => {
    const [first = "", second = ""] = order;
    const other = await context.newPage();
    for (const one of [page, other]) {
      await one.goto(path);
      await expect(list(one).getByRole("button")).toHaveCount(order.length);
      await expect(saveOf(one, first)).toHaveAttribute("aria-pressed", "false");
    }
    await saveOf(page, first).click();
    await saveOf(page, second).press("Enter");
    expect(await saved(page)).toEqual([first, second]);
    for (const one of [page, other]) for (const id of [first, second]) await expect(saveOf(one, id)).toHaveAttribute("aria-pressed", "true");
    await saveOf(other, first).click();
    await expect(saveOf(page, first)).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(saveOf(page, second)).toHaveAttribute("aria-pressed", "true");
    expect(await saved(page)).toEqual([second]);
  });

  test("offers the selected address when it cannot be copied", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));
    await page.goto(`${path}?utm_source=chat#section-2`);
    const address = new URL(path, page.url()).href;
    const copy = page.getByRole("button", { name: "Sao chép liên kết" });
    const field = page.getByRole("textbox", { name: "Địa chỉ trang" });
    const selected = () => field.evaluate((input: HTMLInputElement) => input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0));
    await copy.click();
    await expect(page.locator(".collection-tools").getByRole("status").first()).toHaveText("Hãy tự sao chép địa chỉ này:");
    await expect(field).toBeFocused();
    expect(await selected()).toBe(address);
    // A second try selects it again, although nothing else on the page changes.
    await copy.press("Enter");
    await expect(field).toBeFocused();
    expect(await selected()).toBe(address);
  });

  test("a damaged list is not overwritten and says why", async ({ page }) => {
    await page.addInitScript(name => localStorage.setItem(name, "{broken"), key);
    await page.goto(path);
    const button = saveOf(page, order[0] ?? "");
    await expect(button).toHaveAttribute("aria-disabled", "true");
    // From the browser itself: Playwright does not read a description out of an `output`.
    const tree = await page.context().newCDPSession(page);
    const { nodes } = await tree.send("Accessibility.getFullAXTree");
    const spoken = nodes.find(({ role, name }) => role?.value === "button" && name?.value === `Lưu workflow: ${titleOf(order[0] ?? "")}`);
    expect(spoken?.description?.value).toContain("Danh sách đã lưu bị lỗi");
    await button.press("Enter");
    expect(await page.evaluate(name => localStorage.getItem(name), key)).toBe("{broken");
    await expect(page.locator("#collection-saved").getByRole("link")).toHaveAttribute("href", "/vi/my-workflows/");
  });

  test("the save buttons do not move the list when they come", async ({ page }) => {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await expect(list(page).getByRole("button")).toHaveCount(order.length);
      const after = await list(page).boundingBox();
      await page.locator("span[data-save]").evaluateAll(places => { for (const place of places) place.replaceChildren(); });
      expect((await list(page).boundingBox())?.height).toBeCloseTo(after?.height ?? 0, 0);
    }
  });
});

test.describe("guides", () => {
  test("a section of the list opens the guide at that section", async ({ page }) => {
    await page.goto("/vi/guides/");
    await page.getByRole("navigation", { name: "Trong bài này: Cách sử dụng Watlas" }).getByRole("link", { name: "Lưu tiến độ" }).click();
    await expect(page).toHaveURL(/\/vi\/guides\/using-watlas\/#section-3$/);
    const heading = page.getByRole("heading", { level: 2, name: "Lưu tiến độ" });
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();
  });

  test("contents, neighbors and paths lead on", async ({ page }) => {
    await page.goto("/vi/guides/choose-learning-path/");
    const contents = page.getByRole("navigation", { name: "Trong bài này" });
    await contents.getByRole("link", { name: "Cách đi một lộ trình" }).press("Enter");
    await expect(page.getByRole("heading", { level: 2, name: "Cách đi một lộ trình" })).toBeFocused();
    const paths = page.getByRole("region", { name: "Bạn thuộc nhóm nào?" }).getByRole("link");
    expect((await paths.evaluateAll(links => links.map(link => link.getAttribute("href")))).sort()).toEqual(metadata.collections.filter(isPath).map(({ id }) => `/vi/collections/${id}/`).sort());
    const others = page.getByRole("navigation", { name: "Hướng dẫn khác" }).getByRole("link");
    await expect(others).toHaveCount(1);
    await others.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cách sử dụng Watlas");
    await expect(others).toHaveAttribute("href", "/vi/guides/choose-learning-path/");
    // The only guide of its language has no neighbors.
    await page.goto("/en/guides/using-watlas/");
    await expect(page.getByRole("navigation", { name: "Other guides" })).toHaveCount(0);
  });

  test("a line of the text holds at most about 80 characters", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1000 });
    await page.goto("/vi/guides/using-watlas/");
    const longest = await page.locator(".reading-text p").evaluateAll(texts => Math.max(...texts.map(text => {
      const range = document.createRange();
      range.selectNodeContents(text);
      const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
      return lines > 1 ? (text.textContent ?? "").length / lines : 0;
    })));
    expect(longest).toBeGreaterThan(40);
    expect(longest).toBeLessThan(80);
  });
});

test("everything stands in the HTML without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto(path);
  await expect(list(page).locator("ol.path-order > li")).toHaveCount(order.length);
  await expect(list(page).getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sao chép liên kết" })).toHaveCount(0);
  await page.goto("/vi/guides/using-watlas/");
  await page.getByRole("link", { name: "Lưu tiến độ" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Lưu tiến độ" })).toBeInViewport();
  await page.close();
});

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const pages = ["/vi/collections/", "/en/collections/", path, thematic, "/en/collections/developer-quality-toolkit/", "/vi/guides/", "/en/guides/", "/vi/guides/choose-learning-path/"];
for (const colorScheme of ["light", "dark"] as const) test(`axe finds nothing, ${colorScheme}`, async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ colorScheme });
  for (const width of [390, 1440]) for (const address of pages) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(address, { waitUntil: "networkidle" });
    // Through the console: the security policy of the page forbids a script element.
    await page.evaluate(axeSource);
    const found = await page.evaluate(async () => {
      const { axe } = window as unknown as { axe: { run(options: object): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
      const { violations } = await axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
      return violations.map(({ id, nodes }) => `${id}: ${nodes.slice(0, 3).map(({ html }) => html.slice(0, 120)).join(" | ")}`);
    });
    expect.soft(found, `${address} at ${width}`).toEqual([]);
  }
});

test("every page of collections and guides fits from 320 to 1920 px", async ({ page }) => {
  test.setTimeout(120_000);
  const addresses = [...pages, ...metadata.collections.map(({ id }) => `/vi/collections/${id}/`)];
  for (const address of new Set(addresses)) {
    await page.goto(address);
    for (const width of [320, 768, 1024, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${address} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
});
