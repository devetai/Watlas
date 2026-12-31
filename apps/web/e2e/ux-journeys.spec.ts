import { expect, test, type Page } from "@playwright/test";
import { chooseTheme, conditions, expectChosenTheme, exploreCount, homeSearch, metadata, rowLinks, titleOf } from "./library";

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const guide = (page: Page) => page.locator(".workspace-body");
const begin = (page: Page) => page.getByRole("button", { name: "Bắt đầu workflow", exact: true });
const search = (page: Page) => homeSearch(page);

test("home search lives in the address, focuses from the header and offers a way on", async ({ page }) => {
  await page.goto("/vi/about/");
  await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Tìm kiếm", exact: true }).click();
  await expect(search(page)).toBeFocused();
  await page.keyboard.type("kiem thu");
  await page.keyboard.press("Enter");
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" });
  const entries = results.locator("ol > li");
  await expect(page).toHaveURL("/?q=kiem+thu");
  await expect(entries).toHaveCount(10);
  await results.getByRole("button", { name: /^Xem cả \d+ kết quả$/ }).click();
  await expect(results.getByRole("heading", { level: 2 })).toBeFocused();
  const total = await entries.count();
  expect(total).toBeGreaterThan(10);
  await entries.first().getByRole("link").click();
  await page.goBack();
  await expect(search(page)).toHaveValue("kiem thu");
  await expect(entries).toHaveCount(total);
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
  await expect(conditions(page)).toHaveCount(2);
  await page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link", { name: /^Development/ }).click();
  await expect(page).toHaveURL("/vi/explore/development/?q=api&difficulty=beginner");
  await page.getByRole("button", { name: "Bỏ lọc Độ khó: Cơ bản" }).click();
  await expect(page).toHaveURL("/vi/explore/development/?q=api");
  await expect(exploreCount(page)).toBeFocused();
  await page.goto("/vi/explore/?q=xyzxyz");
  await page.getByRole("button", { name: "Xem tất cả workflow" }).click();
  await expect(page).toHaveURL("/vi/explore/");
  await expect(rowLinks(page).first()).toBeVisible();
});

test("a returning reader resumes the latest workflow from the home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".home-resume")).toHaveCount(0);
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
  const order = page.getByRole("region", { name: "Thứ tự nên làm" }).locator("ol.path-order");
  await expect(order.locator("> li")).toHaveCount(path.workflowIds.length);
  await order.getByRole("link", { name: titleOf(first) }).click();
  const places = page.locator("#workflow-overview").getByRole("region", { name: "Bộ sưu tập" });
  await expect(places).toContainText(`Bước 1/${path.workflowIds.length}`);
  await expect(places.getByRole("link", { name: titleOf(second) })).toHaveAttribute("href", `/vi/workflows/${second}/`);
});

test("the whole workflow works from the keyboard, with steps to page through and a useful end", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(ai);
  // From the overview into the guide without passing every node of the map.
  await page.getByRole("link", { name: "Đọc trước" }).press("Enter");
  await expect(guide(page).getByRole("heading", { level: 2 }).first()).toBeFocused();
  const press = async (key: string) => page.keyboard.press(key);
  await press("Tab");
  await expect(guide(page).getByRole("button", { name: /^Đọc trước/ })).toBeFocused();
  await press("Tab");
  await expect(begin(page)).toBeFocused();
  await press("Enter");
  const locked = guide(page).getByRole("button", { name: "Hoàn thành bước này" });
  await expect(locked).toBeDisabled();
  await locked.focus();
  await press("Enter");
  const bar = page.getByRole("progressbar", { name: "Tiến độ workflow" });
  await expect(bar).toHaveAttribute("aria-valuetext", "0 bước đã xong. Tổng 4–5 bước");
  await expect(bar).not.toHaveAttribute("aria-valuemax");
  await expect(page.locator(".progress").getByText("0 bước đã xong. Tổng 4–5 bước")).toBeVisible();
  for (const box of await guide(page).getByRole("checkbox").all()) { await box.focus(); await press("Space"); }
  await expect(page.getByText("Đã đủ điều kiện để hoàn thành bước này.")).toBeAttached();
  await locked.focus();
  await press("Enter");
  await expect(guide(page).getByRole("heading", { name: "Độ phức tạp?" })).toBeFocused();
  await guide(page).getByRole("button", { name: /^Bước trước/ }).press("Enter");
  await expect(guide(page).getByText(/Bước này đã hoàn thành/)).toBeVisible();
  // Focus moves one frame after the step changes; a key sent before that lands on the heading.
  await expect(guide(page).getByRole("heading", { name: "Xác định yêu cầu" })).toBeFocused();
  await guide(page).getByRole("button", { name: /^Bước sau/ }).press("Enter");
  await expect(guide(page).getByRole("heading", { name: "Độ phức tạp?" })).toBeFocused();
  const simple = guide(page).getByRole("button", { name: /^Đơn giản/ });
  await expect(simple).toHaveAccessibleName("Đơn giản Bước tiếp: Triển khai");
  await simple.press("Enter");
  await expect(bar).toHaveAttribute("aria-valuemax", "4");
  while (!(await guide(page).getByRole("heading", { name: "Hoàn thành workflow" }).count())) {
    await expect(guide(page).getByRole("heading", { level: 2 }).first()).toBeFocused();
    for (const box of await guide(page).getByRole("checkbox").all()) { await box.focus(); await press("Space"); }
    await locked.press("Enter");
  }
  await expect(guide(page)).toContainText("Bạn đã xong 4 bước");
  await expect(guide(page).getByRole("heading", { name: "Kiểm tra bạn đã có" })).toBeVisible();
  await expect(guide(page)).toContainText("Độ phức tạp? → Đơn giản");
  for (const name of ["Workflow của tôi", "Khám phá workflow khác"]) {
    await expect(guide(page).getByRole("link", { name })).toBeVisible();
  }
  await expect(guide(page).getByRole("region", { name: "Workflow liên quan" }).getByRole("link").first()).toBeVisible();
});

test("the map is readable, scrolls with the page and follows the current step", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/vi/workflows/article-performance-review/");
  await begin(page).click();
  const canvas = page.locator(".wm-canvas");
  const active = canvas.locator('[aria-current="step"]');
  const inside = async () => {
    const [box, node] = [await canvas.boundingBox(), await active.boundingBox()];
    return !!box && !!node && node.y >= box.y - 1 && node.y + node.height <= box.y + box.height + 1 && node.x >= box.x - 1 && node.x + node.width <= box.x + box.width + 1;
  };
  for (let step = 0; step < 4; step++) {
    await expect.poll(inside).toBe(true);
    const choices = guide(page).getByRole("group", { name: "Chọn nhánh" }).getByRole("button");
    if (await choices.count()) { await choices.last().click(); continue; }
    for (const box of await guide(page).getByRole("checkbox").all()) await box.check();
    await guide(page).getByRole("button", { name: "Hoàn thành bước này" }).click();
  }
  const size = () => active.locator(".wm-name").evaluate(name => name.getBoundingClientRect().height / (name as HTMLElement).offsetHeight);
  const [before, top] = [await size(), await page.evaluate(() => scrollY)];
  expect(before).toBeGreaterThan(.95);
  await canvas.hover();
  // What scrolls inside comes first, then the page.
  await expect.poll(async () => {
    await page.mouse.wheel(0, 300);
    return page.evaluate(() => scrollY);
  }).toBeGreaterThan(top);
  expect(await size()).toBeCloseTo(before, 2);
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
            !el.closest(".wm-canvas, pre")).map(el => `${el.tagName}.${el.className}`),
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
    await visit(`${ai}?first#workflow-workspace`);
    await begin(page).first().click();
    // Coming back to work in progress, where the largest shift used to be.
    for (const path of [ai, `${ai}?again#workflow-workspace`, "/", "/vi/my-workflows/"]) await visit(path);
  });
}

test("forced colors and reduced motion keep the viewed step visible without animation", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${ai}#workflow-workspace`);
  const pressed = page.locator('.wm button[aria-pressed="true"]');
  await expect(pressed).toHaveCSS("outline-style", "solid");
  await expect(page.locator('.wm button[aria-pressed="false"]').first()).toHaveCSS("outline-style", "none");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("the theme follows a change made in another tab", async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await first.goto("/");
  await second.goto("/");
  await expect(second.locator("astro-island[component-url*='/Header.']:not([ssr])")).toBeAttached();
  await chooseTheme(first, "dark");
  await expect(second.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectChosenTheme(second, "dark");
});

test("a locked step stays readable under the pointer and a decision is named in the map list", async ({ page }) => {
  await page.goto("/vi/workflows/technical-blog/");
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const locked = page.getByRole("button", { name: "Hoàn thành bước này", exact: true });
  await expect(locked).toHaveAttribute("aria-disabled", "true");
  const look = () => locked.evaluate(e => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.borderColor].join(); });
  const rest = await look();
  await locked.hover();
  await page.waitForTimeout(300);
  expect(await look()).toBe(rest);
  await page.goto("/vi/workflows/ai-assisted-development/#workflow-workspace");
  await expect(page.locator(".wm").getByRole("button", { name: /^Độ phức tạp\?.*Quyết định/ })).toBeVisible();
});

test("a map enlarged by double tap on a phone can be moved", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/vi/workflows/ai-assisted-development/#workflow-workspace");
  await page.getByRole("button", { name: "Xem sơ đồ" }).click();
  const canvas = page.locator(".wm-canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("No canvas");
  const width = () => canvas.locator(".wm").evaluate(map => map.getBoundingClientRect().width);
  const normal = await width();
  // Beside the names: a press there opens no step.
  await page.mouse.dblclick(box.x + 6, box.y + 100);
  await expect.poll(width).toBeGreaterThan(normal * 1.5);
  const place = () => canvas.evaluate(element => [element.scrollLeft, element.scrollTop]);
  const before = await place();
  await page.mouse.move(box.x + 200, box.y + 300);
  await page.mouse.down();
  await page.mouse.move(box.x + 80, box.y + 160, { steps: 5 });
  await page.mouse.up();
  expect(await place()).not.toEqual(before);
  await expect(page.getByRole("dialog")).toBeVisible();
  // Zooming out from there ends in the whole map, not in an empty frame that cannot be moved.
  const smaller = page.locator(".wm-tools").getByRole("button", { name: /Thu nhỏ/ });
  for (let i = 0; i < 5; i++) await smaller.click();
  await expect.poll(() => canvas.evaluate(e => {
    const frame = e.getBoundingClientRect();
    return [...e.querySelectorAll("[data-id]")].every(node => {
      const r = node.getBoundingClientRect();
      return r.top >= frame.top - 1 && r.bottom <= frame.bottom + 1 && r.left >= frame.left - 1 && r.right <= frame.right + 1;
    });
  })).toBe(true);
});

test("typing in the search field survives links within the page, and reload keeps the reading position", async ({ page }) => {
  await page.goto("/");
  const field = homeSearch(page);
  await expect(field).toBeEnabled();
  await field.fill("viết blog");
  // The address the header of the other pages leads to, reached inside the page.
  await page.evaluate(() => { location.hash = "#tim-kiem"; });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("viết blog");

  await page.goto("/vi/workflows/technical-blog/");
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await page.goto("/vi/workflows/technical-blog/?again#workflow-workspace");
  await expect(page.locator(".workspace-step h2").first()).toBeFocused();
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  const top = await page.evaluate(() => scrollY);
  expect(top).toBeGreaterThan(0);
  // The place is kept when the browser says that the scrolling has ended.
  await expect.poll(() => page.evaluate(() => history.state?.top)).toBe(top);
  await page.reload();
  await expect(page.locator(".workspace-body")).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top - 60);
});

for (const width of [320, 390]) {
  test(`text at 200% leaves the step in view at ${width}px`, async ({ page }) => {
    // The browser's own font setting, which rem media queries follow.
    const session = await page.context().newCDPSession(page);
    await session.send("Page.enable");
    await session.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
    await page.setViewportSize({ width, height: 640 });
    await page.addInitScript(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (Reflect.get(window, "__full")) throw new DOMException("full", "QuotaExceededError");
        set.call(this, key, value);
      };
    });
    await page.goto("/vi/workflows/technical-blog/");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe("32px");
    await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
    // Starting moves focus to the step in the next frame. Acting before that is faster than any reader.
    await expect(page.locator(".workspace-step h2").first()).toBeFocused();
    const box = page.getByRole("checkbox", { name: /Đã lập dàn ý/ });
    await page.getByRole("button", { name: "Đặt lại", exact: true }).focus();
    const uncovered = () => box.evaluate(e => {
      const r = e.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e;
    });
    await box.focus();
    expect(await uncovered()).toBe(true);
    await page.evaluate(() => Reflect.set(window, "__full", true));
    await box.check();
    await expect(page.getByRole("button", { name: "Thử lưu lại" })).toBeVisible();
    await page.getByRole("button", { name: "Đặt lại", exact: true }).focus();
    await box.focus();
    expect(await uncovered()).toBe(true);
    const bar = page.locator(".workspace-head");
    expect(await bar.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("a slow reload keeps the reading position, but never against the reader", async ({ page }) => {
  const saved = () => page.evaluate(() => history.state?.top);
  await page.goto("/vi/workflows/technical-blog/?slow#workflow-workspace");
  await expect(page.locator(".workspace-step h2").first()).toBeFocused();
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  const top = await page.evaluate(() => scrollY);
  await expect.poll(saved).toBe(top);
  // While the page is not loaded, the browser goes to the fragment on its own.
  let release = () => {};
  const late = new Promise<void>(done => { release = done; });
  await page.route("**/*.woff2", async route => {
    await late;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator(".workspace-body")).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top - 60);
  await page.evaluate(() => document.querySelector("#workflow-workspace")?.scrollIntoView());
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top - 60);
  // The reader moves before the page is loaded.
  await page.keyboard.press("Control+Home");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(60);
  release();
  await page.waitForLoadState("load");
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(60);
});
