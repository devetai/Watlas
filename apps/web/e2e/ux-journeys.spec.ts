import { expect, test, type Page } from "@playwright/test";
import { metadata, titleOf } from "./library";

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const guide = (page: Page) => page.locator(".workspace-guide");
const begin = (page: Page) => page.getByRole("button", { name: "Bắt đầu workflow", exact: true });
const search = (page: Page) => page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" });

test("home search lives in the address, focuses from the header and offers a way on", async ({ page }) => {
  await page.goto("/vi/explore/");
  await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Tìm kiếm", exact: true }).click();
  await expect(search(page)).toBeFocused();
  await page.keyboard.type("kiem thu");
  await page.keyboard.press("Enter");
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" });
  const entries = results.locator(".document-list > li");
  await expect(page).toHaveURL("/?q=kiem+thu");
  await expect(entries).toHaveCount(10);
  await results.getByRole("button", { name: /^Xem cả \d+ kết quả$/ }).click();
  await expect(results.getByRole("heading", { level: 2 })).toBeFocused();
  expect(await entries.count()).toBeGreaterThan(10);
  await entries.first().getByRole("link").click();
  await page.goBack();
  await expect(search(page)).toHaveValue("kiem thu");
  await expect(entries).toHaveCount(10);
  await search(page).fill("xyzxyz");
  await page.keyboard.press("Enter");
  await expect(results.getByRole("link", { name: "Development" })).toHaveAttribute("href", "/vi/explore/development/");
  await results.getByRole("button", { name: "Xóa tìm kiếm" }).click();
  await expect(search(page)).toBeFocused();
  await expect(results).toHaveCount(0);
  await expect(page).toHaveURL("/");
});

test("filters can be removed one at a time and survive a change of domain", async ({ page }) => {
  await page.goto("/vi/explore/?q=api&difficulty=beginner");
  const chips = page.locator(".applied-filters");
  await expect(chips.getByRole("button")).toHaveCount(2);
  await page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link", { name: /^Development/ }).click();
  await expect(page).toHaveURL("/vi/explore/development/?q=api&difficulty=beginner");
  await chips.getByRole("button", { name: "Bỏ lọc Độ khó: Cơ bản" }).click();
  await expect(page).toHaveURL("/vi/explore/development/?q=api");
  await expect(page.getByRole("heading", { name: "Workflow phù hợp" })).toBeFocused();
  await page.goto("/vi/explore/?q=xyzxyz");
  await page.getByRole("button", { name: "Xem tất cả workflow" }).click();
  await expect(page).toHaveURL("/vi/explore/");
  await expect(page.locator(".entry").first()).toBeVisible();
});

test("a returning reader resumes the latest workflow from the home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".resume")).toHaveCount(0);
  for (const path of [ai, blog]) {
    await page.goto(path);
    await begin(page).click();
  }
  await page.goto("/");
  await page.getByRole("link", { name: `Tiếp tục: ${titleOf("technical-blog")}` }).click();
  await expect(guide(page).getByRole("heading", { name: "Lập dàn ý", level: 2 })).toBeFocused();
  await page.goto("/vi/my-workflows/");
  await expect(page.getByRole("region", { name: /Đang thực hiện/ }).getByRole("heading", { level: 3 }).first()).toHaveText(titleOf("technical-blog"));
});

test("a learning path keeps its order and leads from one workflow to the next", async ({ page }) => {
  const path = metadata.collections.find(({ id }) => id === "path-new-developer");
  if (!path) throw new Error("Missing learning path");
  const [first = "", second = ""] = path.workflowIds;
  await page.goto(`/vi/collections/${path.id}/`);
  await expect(page.locator("ol.catalog > li")).toHaveCount(path.workflowIds.length);
  await page.getByRole("link", { name: titleOf(first) }).click();
  const places = page.locator(".path-places");
  await expect(places).toContainText(`Bước 1/${path.workflowIds.length}`);
  await expect(places.getByRole("link", { name: titleOf(second) })).toHaveAttribute("href", `/vi/workflows/${second}/`);
});

test("the whole workflow works from the keyboard, with steps to page through and a useful end", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(ai);
  // From the overview into the guide without passing every node of the map.
  await page.getByRole("link", { name: "Đến hướng dẫn workflow" }).press("Enter");
  await expect(guide(page).getByRole("heading", { level: 2 })).toBeFocused();
  const press = async (key: string) => page.keyboard.press(key);
  await press("Tab");
  await expect(begin(page)).toBeFocused();
  await press("Enter");
  const locked = guide(page).getByRole("button", { name: "Hoàn thành bước này" });
  await expect(locked).toBeDisabled();
  await locked.focus();
  await press("Enter");
  await expect(page.locator(".workspace-progress")).toHaveText("0 bước đã xong");
  await expect(page.getByText("Tổng 4–5 bước")).toBeVisible();
  for (const box of await guide(page).getByRole("checkbox").all()) { await box.focus(); await press("Space"); }
  await expect(page.getByText("Đã đủ điều kiện để hoàn thành bước này.")).toBeAttached();
  await locked.focus();
  await press("Enter");
  await expect(guide(page).getByRole("heading", { name: "Độ phức tạp?" })).toBeFocused();
  await guide(page).getByRole("button", { name: /^Bước trước/ }).press("Enter");
  await expect(guide(page).getByText(/Bước này đã hoàn thành/)).toBeVisible();
  await guide(page).getByRole("button", { name: /^Bước sau/ }).press("Enter");
  await expect(guide(page).getByRole("heading", { name: "Độ phức tạp?" })).toBeFocused();
  const simple = guide(page).getByRole("button", { name: "Đơn giản", exact: true });
  await expect(simple).toHaveAccessibleDescription("Bước tiếp: Triển khai");
  await simple.press("Enter");
  await expect(page.getByRole("progressbar", { name: "Tiến độ workflow" })).toHaveAttribute("max", "4");
  while (!(await guide(page).getByRole("heading", { name: "Hoàn thành workflow" }).count())) {
    for (const box of await guide(page).getByRole("checkbox").all()) { await box.focus(); await press("Space"); }
    await locked.press("Enter");
  }
  await expect(guide(page)).toContainText("Bạn đã xong 4 bước");
  await expect(guide(page).getByRole("heading", { name: "Kiểm tra bạn đã có" })).toBeVisible();
  await expect(guide(page)).toContainText("Độ phức tạp? → Đơn giản");
  for (const name of ["Workflow của tôi", "Workflow liên quan", "Khám phá workflow khác"]) {
    await expect(guide(page).getByRole("link", { name })).toBeVisible();
  }
});

test("the diagram is readable, scrolls with the page and follows the current step", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/vi/workflows/article-performance-review/");
  await begin(page).click();
  const canvas = page.locator(".diagram-canvas");
  const active = canvas.locator(".react-flow__node.active");
  const zoom = () => canvas.locator(".react-flow__viewport").evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
  await expect.poll(zoom).toBeGreaterThanOrEqual(0.6);
  const inside = async () => {
    const [box, node] = [await canvas.boundingBox(), await active.boundingBox()];
    return !!box && !!node && node.y >= box.y - 1 && node.y + node.height <= box.y + box.height + 1 && node.x >= box.x - 1 && node.x + node.width <= box.x + box.width + 1;
  };
  for (let step = 0; step < 4; step++) {
    await expect.poll(inside).toBe(true);
    if (await guide(page).locator(".choice").count()) { await guide(page).locator(".choice").last().click(); continue; }
    for (const box of await guide(page).getByRole("checkbox").all()) await box.check();
    await guide(page).getByRole("button", { name: "Hoàn thành bước này" }).click();
  }
  await canvas.hover();
  const [before, top] = [await zoom(), await page.evaluate(() => scrollY)];
  // The map's own step list scrolls first, then the page.
  await expect.poll(async () => {
    await page.mouse.wheel(0, 300);
    return page.evaluate(() => scrollY);
  }).toBeGreaterThan(top);
  expect(await zoom()).toBe(before);
});

for (const [width, height] of [[320, 640], [390, 844], [820, 1180], [1024, 768], [1440, 900]] as const) {
  test(`no overflow, clipping or serious layout shift at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      Reflect.set(window, "__cls", 0);
      new PerformanceObserver(list => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!entry.hadRecentInput) Reflect.set(window, "__cls", Reflect.get(window, "__cls") + entry.value);
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const check = async (label: string) => {
      const result = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        cls: Reflect.get(window, "__cls") as number,
        // Text wider than a box that hides it. Shortened labels carry their full text elsewhere.
        clipped: [...document.querySelectorAll<HTMLElement>("main *, header *")]
          .filter(el => el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible" &&
            !el.closest(".react-flow, .step-nav small, .resume, pre")).map(el => `${el.tagName}.${el.className}`),
      }));
      expect(result.overflow, `${label} overflow`).toBeLessThanOrEqual(0);
      expect(result.clipped, `${label} clipped`).toEqual([]);
      expect(result.cls, `${label} layout shift`).toBeLessThan(0.1);
    };
    const visit = async (path: string) => {
      await page.goto(path, { waitUntil: "networkidle" });
      await check(path);
    };
    for (const path of ["/", "/?q=prompt", "/vi/explore/", "/vi/explore/?q=xyzxyz", "/vi/collections/", "/vi/collections/path-new-developer/", "/vi/my-workflows/", ai]) await visit(path);
    await begin(page).click();
    // Coming back to work in progress, where the largest shift used to be.
    for (const path of [ai, `${ai}?again#workflow-workspace`, "/", "/vi/my-workflows/"]) await visit(path);
  });
}

test("forced colors and reduced motion keep the viewed step visible without animation", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(ai);
  const pressed = page.locator('.diagram-steps button[aria-pressed="true"]');
  await expect(pressed).toHaveCSS("outline-style", "solid");
  await expect(page.locator('.diagram-steps button[aria-pressed="false"]').first()).toHaveCSS("outline-style", "none");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("the theme follows a change made in another tab", async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await first.goto("/");
  await second.goto("/");
  await expect(second.getByRole("combobox", { name: "Giao diện" })).toBeEnabled();
  await first.getByRole("combobox", { name: "Giao diện" }).selectOption("dark");
  await expect(second.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(second.getByRole("combobox", { name: "Giao diện" })).toHaveValue("dark");
});
