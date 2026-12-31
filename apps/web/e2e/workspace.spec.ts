import { expect, test, type Page } from "@playwright/test";
import { chooseTheme } from "./library";

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const key = "watlas:session:v1:ai-assisted-development";
const blogKey = "watlas:session:v1:technical-blog";
const guide = (page: Page) => page.locator(".workspace-body");
/** Progress in words: beside the line on a wide screen, above the strip on a small one. */
const count = (page: Page) => page.locator(".workspace-head :is(.progress > span, div > p)");
const step = (page: Page, name: string) => guide(page).getByRole("heading", { name, exact: true, level: 2 });
const complete = (page: Page) => guide(page).getByRole("button", { name: "Hoàn thành bước này", exact: true });
const persisted = (page: Page, name = key) => page.evaluate(k => localStorage.getItem(k), name);
const showNode = (page: Page, id: string) => page.locator(`.wm [data-id="${id}"]`).click();

/** The question before something is lost. The focus starts on the answer that keeps everything. */
async function answer(page: Page, yes: boolean) {
  const question = page.getByRole("alertdialog");
  const keep = question.getByRole("button", { name: "Không, giữ nguyên" });
  await expect(keep).toBeFocused();
  await (yes ? question.getByRole("button").first() : keep).click();
  await expect(question).toHaveCount(0);
}

async function enterDecision(page: Page) {
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect(step(page, "Xác định yêu cầu")).toBeVisible();
  await expect(complete(page)).toBeDisabled();
  await expect(complete(page)).toHaveAccessibleDescription(/Đánh dấu các mục bắt buộc/);
  await guide(page).getByRole("checkbox", { name: /Đã xác định mục tiêu/ }).check();
  await guide(page).getByRole("checkbox", { name: /Đã thống nhất tiêu chí nghiệm thu/ }).check();
  await expect(complete(page)).toBeEnabled();
  await expect(complete(page)).toHaveAccessibleDescription("");
  await complete(page).click();
  await expect(step(page, "Độ phức tạp?")).toBeVisible();
  await expect(count(page)).toHaveText("1 bước đã xong. Tổng 4–5 bước");
}

test("branch switching, preview, required gates, persistence and final completion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ai);
  await enterDecision(page);
  await guide(page).getByRole("button", { name: /^Phức tạp/ }).click();
  await expect(step(page, "Lập kế hoạch")).toBeVisible();
  await expect(count(page)).toHaveText("2/5 bước");
  await guide(page).getByRole("checkbox", { name: /Kế hoạch đã được xác nhận/ }).check();
  await complete(page).click();
  await expect(step(page, "Triển khai")).toBeVisible();
  const before = await persisted(page);
  expect(before).toBeTruthy();
  await page.reload();
  await expect(step(page, "Triển khai")).toBeVisible();
  await showNode(page, "complexity");
  await expect(guide(page).getByText(/Đang xem lại/)).toBeVisible();
  await expect(guide(page).getByText(/đổi lựa chọn trước đây; tiến độ sau lựa chọn có thể bị xóa/)).toBeVisible();
  expect(await persisted(page)).toBe(before);

  await guide(page).getByRole("button", { name: /^Đơn giản/ }).click();
  await expect(page.getByRole("alertdialog")).toHaveAccessibleName("Đổi sang “Đơn giản”? 1 bước đã hoàn thành sau lựa chọn này sẽ bị xóa.");
  await answer(page, false);
  await expect(guide(page).getByRole("button", { name: /^Đơn giản/ })).toBeFocused();
  expect(await persisted(page)).toBe(before);
  await guide(page).getByRole("button", { name: /^Đơn giản/ }).click();
  await answer(page, true);
  await expect(step(page, "Triển khai")).toBeVisible();
  const switched = JSON.parse((await persisted(page)) ?? "{}");
  await expect(count(page)).toHaveText("2/4 bước");
  expect(switched.completedNodeIds).toEqual(["requirements", "complexity"]);
  expect(switched.decisions.complexity).toBe("simple");
  expect(switched.checklist["planning.plan"]).toBeUndefined();
  expect(switched.checklist["requirements.goal"]).toBe(true);
  await guide(page).getByRole("checkbox", { name: /Mã nguồn đúng phạm vi/ }).check();
  await complete(page).click();
  await expect(step(page, "Kiểm thử & review")).toBeVisible();
  await expect(complete(page)).toBeDisabled();
  await expect(complete(page)).toHaveAccessibleDescription(/Xác nhận đã kiểm tra kết quả/);
  await guide(page).getByRole("checkbox", { name: /Đã kiểm tra kết quả theo hướng dẫn/ }).check();
  await complete(page).click();
  await expect(step(page, "Hoàn thành workflow")).toBeVisible();
  await expect(page.locator('.wm [data-id="end"]')).toHaveAccessibleName(/đã xong/);
  const final = JSON.parse((await persisted(page)) ?? "{}");
  await expect(count(page)).toHaveText("4/4 bước");
  expect(final.status).toBe("completed");
  expect(final.completedNodeIds).toEqual(["requirements", "complexity", "implementation", "review"]);
  await page.reload();
  await expect(step(page, "Hoàn thành workflow")).toBeVisible();
  expect(errors).toEqual([]);
});

test("linear workflow, reset confirmation and separate workflow namespaces", async ({ page }) => {
  await page.goto(blog);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect(step(page, "Lập dàn ý")).toBeVisible();
  await expect(complete(page)).toBeDisabled();
  await guide(page).getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
  await complete(page).click();
  await expect(step(page, "Viết bản nháp")).toBeVisible();
  await complete(page).click();
  await expect(step(page, "Hoàn thành workflow")).toBeVisible();
  expect(await persisted(page, key)).toBeNull();
  const before = await persisted(page, blogKey);
  await page.getByRole("button", { name: "Đặt lại", exact: true }).click();
  await answer(page, false);
  expect(await persisted(page, blogKey)).toBe(before);
  await page.getByRole("button", { name: "Đặt lại", exact: true }).click();
  await answer(page, true);
  await expect(step(page, "Lập dàn ý")).toBeVisible();
  expect(JSON.parse((await persisted(page, blogKey)) ?? "{}").completedNodeIds).toEqual([]);
});

test("corrupt progress is preserved until the user explicitly resets", async ({ page }) => {
  await page.goto(`${ai}#workflow-workspace`);
  await page.evaluate(k => localStorage.setItem(k, "{corrupt"), key);
  await page.reload();
  const reset = page.getByRole("button", { name: "Đặt lại tiến độ", exact: true });
  await expect(reset).toBeVisible();
  expect(await persisted(page)).toBe("{corrupt");
  await reset.click();
  await answer(page, false);
  expect(await persisted(page)).toBe("{corrupt");
  await reset.click();
  await answer(page, true);
  await expect(step(page, "Xác định yêu cầu")).toBeVisible();
  expect(JSON.parse((await persisted(page)) ?? "{}").activeNodeId).toBe("requirements");
});

test("keyboard and pointer diagram previews do not advance progress", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const before = await persisted(page);
  // Every branch has its name, also the one without a step of its own.
  await expect(page.locator(".wm").getByText("nhánh “Đơn giản”")).toBeVisible();
  await expect(page.locator(".wm").getByText("nhánh “Phức tạp”")).toBeVisible();
  const node = page.locator('.wm [data-id="planning"]');
  await node.focus();
  await node.press("Enter");
  await expect(step(page, "Lập kế hoạch")).toBeVisible();
  await expect(guide(page).getByText(/Đang xem trước/)).toBeVisible();
  await expect(guide(page).getByText("Chỉ xem hướng dẫn; tiến độ không thay đổi.")).toBeVisible();
  await expect(guide(page).getByRole("checkbox", { name: /Kế hoạch đã được xác nhận/ })).toBeDisabled();
  expect(await persisted(page)).toBe(before);
  await guide(page).getByRole("button", { name: "Về bước đang làm" }).click();
  await expect(step(page, "Xác định yêu cầu")).toBeVisible();
  await page.locator('.wm [data-id="review"]').click();
  await expect(step(page, "Kiểm thử & review")).toBeVisible();
  expect(await persisted(page)).toBe(before);
});

for (const width of [320, 390]) {
  test(`mobile guided-first diagram fits and closes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(ai);
    await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
    const open = page.getByRole("button", { name: "Xem sơ đồ" });
    await expect(page.locator(".wm")).toHaveCount(0);
    await open.click();
    const overlay = page.getByRole("dialog");
    await expect(overlay).toBeVisible();
    const canvas = overlay.locator(".wm-canvas");
    await expect(canvas.locator("[data-id]")).toHaveCount(7);
    await expect.poll(async () => canvas.evaluate(el => {
      const box = el.getBoundingClientRect();
      return [...el.querySelectorAll("[data-id]")].filter(node => {
        const r = node.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left >= box.left - 1 && r.right <= box.right + 1 &&
          r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
      }).length;
    })).toBe(7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
    await expect(overlay).toBeHidden();
    await expect(open).toBeFocused();
    const before = await persisted(page);
    await open.click();
    await overlay.locator('[data-id="planning"]').click();
    await expect(overlay).toBeHidden();
    await expect(step(page, "Lập kế hoạch")).toBeFocused();
    await expect(guide(page).getByText(/Đang xem trước/)).toBeVisible();
    expect(await persisted(page)).toBe(before);
  });
}

test("clipboard denial gives manual copy guidance and the prompt remains readable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async () => { throw new Error("clipboard denied"); },
    }});
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await showNode(page, "planning");
  await expect(guide(page).getByText(/Phân tích yêu cầu và đề xuất kế hoạch triển khai/)).toBeVisible();
  await guide(page).getByRole("button", { name: /^Sao chép: / }).first().click();
  await expect(guide(page).getByText(/sao chép thủ công|chọn.*sao chép/i)).toBeVisible();
});

test("unreadable storage still allows an in-memory workflow and preserves unknown data", async ({ page }) => {
  await page.addInitScript(k => {
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    set.call(localStorage, k, "existing session");
    Storage.prototype.getItem = function (name) {
      if (name === k) throw new Error("storage read denied");
      return get.call(this, name);
    };
    // Test-only inspection bypasses the injected failure.
    Object.defineProperty(window, "__storedProgress", { value: () => get.call(localStorage, k) });
  }, key);
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect(step(page, "Xác định yêu cầu")).toBeVisible();
  await guide(page).getByRole("checkbox", { name: /Đã xác định mục tiêu/ }).check();
  await guide(page).getByRole("checkbox", { name: /Đã thống nhất tiêu chí nghiệm thu/ }).check();
  await complete(page).click();
  await expect(step(page, "Độ phức tạp?")).toBeVisible();
  expect(await page.evaluate(() => Reflect.apply(Reflect.get(window, "__storedProgress"), window, []))).toBe("existing session");
});

test("copy button passes the exact visible prompt to clipboard and reports success", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async (value: string) => { Reflect.set(window, "__copiedPrompt", value); },
    }});
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await showNode(page, "planning");
  const block = guide(page).locator(".code").first();
  const prompt = await block.locator("pre code").textContent();
  await block.getByRole("button", { name: /^Sao chép: / }).click();
  await expect(block.getByRole("status")).toHaveText("Đã sao chép");
  expect(await page.evaluate(() => Reflect.get(window, "__copiedPrompt"))).toBe(prompt);
});


test("a phone starts with one press and comes back to the current step", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ai);
  const start = page.getByRole("button", { name: "Bắt đầu workflow", exact: true });
  await expect(start).toBeInViewport();
  await start.click();
  await expect(page).toHaveURL(`${ai}#workflow-workspace`);
  const current = step(page, "Xác định yêu cầu");
  await expect(current).toBeFocused();
  await expect(current).toBeInViewport();
  await expect(count(page)).toBeInViewport();
  const before = await persisted(page);
  await page.goto(ai);
  await page.getByRole("link", { name: "Tiếp tục workflow" }).click();
  await expect(current).toBeFocused();
  await expect(current).toBeInViewport();
  expect(await persisted(page)).toBe(before);
});

test("without JavaScript the first view is the whole page, whatever the address asks for", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  for (const path of [ai, `${ai}?step=planning#workflow-workspace`]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByText("Các bước trong quy trình", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Lập kế hoạch" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Không gian workflow" })).toHaveCount(0);
  }
  await page.close();
});

test("reading ahead never changes what is stored, with the mouse on the map or with the keyboard", async ({ page }) => {
  await page.goto(ai);
  await enterDecision(page);
  const everything = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  const before = await everything();
  const steps = page.locator(".wm [data-id]");
  const names = await steps.locator(".wm-name").allTextContents();
  expect(names).toHaveLength(7);
  // The title takes the focus in the next frame. A key before that would go to the title.
  const settled = () => expect(page.locator(".workspace-step h2").first()).toBeFocused();
  for (let i = 0; i < names.length; i++) {
    await steps.nth(i).click();
    await expect(steps.nth(i)).toHaveAttribute("aria-pressed", "true");
    await settled();
    expect(await everything(), `mouse: ${names[i]}`).toBe(before);
    await steps.nth((i + 1) % names.length).press("Enter");
    await expect(steps.nth((i + 1) % names.length)).toHaveAttribute("aria-pressed", "true");
    await settled();
    expect(await everything(), `keyboard: ${names[i]}`).toBe(before);
  }
  await page.goto(`${ai}?step=no-such-step#workflow-workspace`);
  await expect(step(page, "Độ phức tạp?")).toBeVisible();
  expect(await everything()).toBe(before);
});

test("a step that is picked is an entry of the history, work is not", async ({ page }) => {
  await page.goto(ai);
  await enterDecision(page);
  await showNode(page, "planning");
  await expect(page).toHaveURL(`${ai}?step=planning#workflow-workspace`);
  await showNode(page, "review");
  await expect(page).toHaveURL(`${ai}?step=review#workflow-workspace`);
  await page.goBack();
  await expect(step(page, "Lập kế hoạch")).toBeFocused();
  await page.reload();
  await expect(step(page, "Lập kế hoạch")).toBeVisible();
  await page.goBack();
  await expect(step(page, "Độ phức tạp?")).toBeFocused();
  await expect(page).toHaveURL(`${ai}#workflow-workspace`);
  await page.goForward();
  await expect(step(page, "Lập kế hoạch")).toBeFocused();
  // Back leaves the workspace, and what was done stays done.
  await page.goBack();
  const before = await persisted(page);
  await page.goBack();
  await expect(page).toHaveURL(ai);
  await expect(page.getByRole("link", { name: "Tiếp tục workflow" })).toBeVisible();
  await expect(guide(page)).toBeHidden();
  expect(await persisted(page)).toBe(before);
  await page.getByRole("link", { name: "Tiếp tục workflow" }).click();
  await expect(step(page, "Độ phức tạp?")).toBeFocused();
});

test("the link to the overview keeps progress and Continue there means the current step", async ({ page }) => {
  await page.goto(ai);
  await enterDecision(page);
  await showNode(page, "planning");
  await page.getByRole("link", { name: "Giới thiệu và chuẩn bị" }).click();
  await expect(guide(page)).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await page.getByRole("link", { name: "Tiếp tục workflow" }).click();
  await expect(step(page, "Độ phức tạp?")).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  // The skip link of the header leads to the step and not out of the workspace.
  await page.locator('a[href="#main"]').first().focus();
  await page.keyboard.press("Enter");
  await expect(step(page, "Độ phức tạp?")).toBeFocused();
  await expect(page).toHaveURL(/#workflow-workspace$/);
});

test("a returning reader hears how far the work is", async ({ page }) => {
  await page.goto(ai);
  await enterDecision(page);
  await expect(page.getByText(/Lần trước bạn đã xong/)).toHaveCount(0);
  await page.goto(`${ai}?again#workflow-workspace`);
  await expect(page.getByText("Lần trước bạn đã xong 1 bước. Tiếp tục từ đây.")).toBeVisible();
  await guide(page).getByRole("button", { name: /^Đơn giản/ }).click();
  await expect(step(page, "Triển khai")).toBeFocused();
  await expect(page.getByText(/Lần trước bạn đã xong/)).toHaveCount(0);
});

test("a press on the locked button completes nothing and marks what is missing", async ({ page }) => {
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await guide(page).getByRole("checkbox", { name: /Đã xác định mục tiêu/ }).check();
  const before = await persisted(page);
  await expect(guide(page).getByRole("checkbox", { name: /chưa đánh dấu/ })).toHaveCount(0);
  await complete(page).focus();
  await page.keyboard.press("Enter");
  await expect(guide(page).getByRole("checkbox", { name: /Đã thống nhất.*chưa đánh dấu/ })).toHaveAttribute("aria-invalid", "true");
  await expect(guide(page).getByRole("checkbox", { name: /chưa đánh dấu/ })).toHaveCount(1);
  await expect(complete(page)).toHaveAccessibleDescription(/còn 1 mục.*đã được tô rõ/);
  expect(await persisted(page)).toBe(before);
  await guide(page).getByRole("checkbox", { name: /Đã thống nhất/ }).check();
  await expect(guide(page).getByRole("checkbox", { name: /chưa đánh dấu/ })).toHaveCount(0);
});

test("theme and language keep the step and the progress", async ({ page }) => {
  await page.goto(ai);
  await enterDecision(page);
  await showNode(page, "planning");
  await chooseTheme(page, "dark");
  await expect(step(page, "Lập kế hoạch")).toBeVisible();
  const before = await persisted(page);
  await page.getByRole("banner").getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(`${ai.replace("/vi/", "/en/")}?step=planning#workflow-workspace`);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(guide(page).getByText("Preview.")).toBeVisible();
  await expect(count(page)).toHaveText("1 step done. 4–5 steps in total");
  await guide(page).getByRole("button", { name: "Back to your current step" }).click();
  await expect(guide(page).getByRole("group", { name: "Choose a branch" })).toBeVisible();
  expect(await persisted(page)).toBe(before);
});

test("the bar of a phone always leads to the next thing and leaves when it is on screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const bar = page.locator(".workspace-dock");
  await bar.getByRole("button", { name: "Đến checklist, còn 2 mục" }).click();
  const boxes = guide(page).getByRole("checkbox");
  await expect(boxes.first()).toBeFocused();
  await expect(boxes.first()).toBeInViewport();
  await expect(bar).toBeHidden();
  for (const box of await boxes.all()) await box.check();
  await step(page, "Xác định yêu cầu").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, 0));
  await bar.getByRole("button", { name: "Hoàn thành bước này" }).click();
  await expect(step(page, "Độ phức tạp?")).toBeFocused();
  await page.evaluate(() => scrollTo(0, 0));
  await bar.getByRole("button", { name: "Đến phần chọn nhánh" }).click();
  await expect(guide(page).getByRole("button", { name: /^Đơn giản/ })).toBeFocused();
  await guide(page).getByRole("button", { name: /^Bước trước/ }).click();
  await bar.getByRole("button", { name: "Về bước đang làm" }).click();
  await expect(step(page, "Độ phức tạp?")).toBeFocused();
});

test("on a small screen Back closes the map, and a picked step takes its place", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(ai);
  await enterDecision(page);
  const map = page.getByRole("button", { name: "Xem sơ đồ" });
  const overlay = page.getByRole("dialog");
  await map.click();
  await expect(overlay.getByRole("button", { name: "Đóng sơ đồ" })).toBeFocused();
  await page.goBack();
  await expect(overlay).toHaveCount(0);
  await expect(map).toBeFocused();
  await expect(step(page, "Độ phức tạp?")).toBeVisible();
  await map.click();
  await overlay.locator('[data-id="planning"]').click();
  await expect(overlay).toHaveCount(0);
  await expect(step(page, "Lập kế hoạch")).toBeFocused();
  // One entry for map and step together.
  await page.goBack();
  await expect(step(page, "Độ phức tạp?")).toBeFocused();
  await expect(overlay).toHaveCount(0);
});

test("a change in another tab takes a question about old progress away", async ({ context }) => {
  const [page, other] = [await context.newPage(), await context.newPage()];
  await page.goto(blog);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await other.goto(`${blog}#workflow-workspace`);
  await page.getByRole("button", { name: "Đặt lại", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await guide(other).getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(guide(page).getByRole("checkbox", { name: /Đã lập dàn ý/ })).toBeChecked();
});

test.describe("from the overview into the workspace and back", () => {
  test("on a slow line only the view of the address is ever shown", async ({ page }) => {
    // The scripts do not come: the browser has not applied the fragment yet.
    let release = () => {};
    const late = new Promise<void>(done => { release = done; });
    await page.route("**/_astro/*.js", async route => {
      await late;
      await route.continue();
    });
    await page.goto(`${ai}#workflow-workspace`, { waitUntil: "commit" });
    const words = page.locator(".workspace-loading").getByRole("link", { name: "Giới thiệu và chuẩn bị" });
    await expect(words).toBeVisible();
    await expect(page.locator("#workflow-overview")).toBeHidden();
    // The way back works before any script of the page is there.
    await words.click();
    await expect(page.locator("#workflow-overview h1")).toBeVisible();
    await expect(page.locator("#workflow-workspace")).toBeHidden();
    await page.goBack({ waitUntil: "commit" });
    await expect(page.locator("#workflow-workspace")).toBeVisible();
    release();
    await expect(page.locator(".workspace-body")).toBeVisible();
    await expect(page.locator("#workflow-overview")).toBeHidden();
    await page.waitForLoadState("load");
    await expect(page.locator("html")).not.toHaveAttribute("data-view");
  });
  test("a step in an address without the workspace does not replace the current one", async ({ page }) => {
    await page.goto(`${ai}?step=planning`);
    await page.getByRole("link", { name: "Đọc trước" }).click();
    await expect(page).toHaveURL(`${ai}#workflow-workspace`);
    await expect(page.getByRole("heading", { level: 2, name: "Bắt đầu workflow" })).toBeFocused();
  });
  test("the way back gives the focus to the title of the overview", async ({ page }) => {
    await page.goto(ai);
    await page.getByRole("link", { name: "Đọc trước" }).click();
    await page.locator("#workflow-workspace").getByRole("link", { name: "Giới thiệu và chuẩn bị" }).press("Enter");
    await expect(page.locator("#workflow-overview h1")).toBeFocused();
  });
  test("code that scrolls can be reached by keyboard, also when its font loads after the first view", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(ai);
    await page.getByRole("link", { name: "Đọc trước" }).click();
    const way = page.locator(".wm [data-id]");
    let wide = 0;
    for (let i = 0; i < await way.count(); i += 1) {
      await way.nth(i).click();
      await page.evaluate(() => document.fonts.ready);
      for (const box of await page.locator(".code pre").all()) {
        if (!await box.evaluate(element => element.scrollWidth > element.clientWidth + 1)) continue;
        wide += 1;
        await expect(box).toHaveAttribute("tabindex", "0");
      }
    }
    expect(wide).toBeGreaterThan(0);
  });
});

test("a wide screen gives its room to the text, a usual one keeps the frame", async ({ page }) => {
  const width = (part: string) => page.locator(part).first().evaluate(element => element.getBoundingClientRect().width);
  const sizes: number[][] = [];
  for (const window of [1440, 1896]) {
    await page.setViewportSize({ width: window, height: 900 });
    await page.goto(`${ai}?${window}#workflow-workspace`);
    await expect(page.locator(".workspace-map")).toBeVisible();
    sizes.push([await width(".workspace-body"), await width(".workspace-map"), await width(".workspace-step")]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(window);
  }
  const [[usual = 0, map = 0, step = 0] = [], [wide = 0, sameMap = 0, wideStep = 0] = []] = sizes;
  expect(usual).toBeLessThanOrEqual(1200);
  expect(wide).toBeGreaterThan(1500);
  expect(Math.abs(map - sameMap)).toBeLessThan(1);
  expect(wideStep).toBeGreaterThan(step * 1.4);
});
