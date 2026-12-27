import { expect, test, type Page } from "@playwright/test";

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const key = "watlas:session:v1:ai-assisted-development";
const blogKey = "watlas:session:v1:technical-blog";
const guide = (page: Page) => page.locator(".workspace-guide");
const step = (page: Page, name: string) => guide(page).getByRole("heading", { name, exact: true, level: 2 });
const complete = (page: Page) => guide(page).getByRole("button", { name: "Hoàn thành bước này", exact: true });
const persisted = (page: Page, name = key) => page.evaluate(k => localStorage.getItem(k), name);
const showNode = (page: Page, id: string) => page.locator(`.diagram-steps button[data-id="${id}"]`).click();

async function enterDecision(page: Page) {
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect(step(page, "Xác định yêu cầu")).toBeVisible();
  await expect(complete(page)).toBeDisabled();
  await expect(complete(page)).toHaveAccessibleDescription(/Đánh dấu các mục bắt buộc/);
  await guide(page).getByRole("checkbox", { name: /Đã xác định mục tiêu/ }).check();
  await guide(page).getByRole("checkbox", { name: /Đã thống nhất tiêu chí nghiệm thu/ }).check();
  await expect(complete(page)).toBeEnabled();
  await expect(guide(page).locator("#workflow-gate-help")).toHaveCount(0);
  await complete(page).click();
  await expect(step(page, "Độ phức tạp?")).toBeVisible();
  await expect(page.locator(".workspace-progress")).toHaveText("1 bước đã xong");
}

test("branch switching, preview, required gates, persistence and final completion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ai);
  await enterDecision(page);
  await guide(page).getByRole("button", { name: "Phức tạp", exact: true }).click();
  await expect(step(page, "Lập kế hoạch")).toBeVisible();
  await expect(page.locator(".workspace-progress")).toHaveText("2/5 bước");
  await guide(page).getByRole("checkbox", { name: /Kế hoạch đã được xác nhận/ }).check();
  await complete(page).click();
  await expect(step(page, "Triển khai")).toBeVisible();
  const before = await persisted(page);
  expect(before).toBeTruthy();
  await page.reload();
  await expect(step(page, "Triển khai")).toBeVisible();
  await showNode(page, "complexity");
  await expect(guide(page).getByText(/Đang xem trước/)).toBeVisible();
  await expect(guide(page).getByText(/đổi lựa chọn trước đây; tiến độ sau lựa chọn có thể bị xóa/)).toBeVisible();
  expect(await persisted(page)).toBe(before);

  page.once("dialog", dialog => dialog.dismiss());
  await guide(page).getByRole("button", { name: "Đơn giản", exact: true }).click();
  expect(await persisted(page)).toBe(before);
  page.once("dialog", dialog => dialog.accept());
  await guide(page).getByRole("button", { name: "Đơn giản", exact: true }).click();
  await expect(step(page, "Triển khai")).toBeVisible();
  const switched = JSON.parse((await persisted(page)) ?? "{}");
  await expect(page.locator(".workspace-progress")).toHaveText("2/4 bước");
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
  await expect(page.locator('.react-flow__node[data-id="end"]')).toHaveAttribute("aria-label", /Đã hoàn thành/);
  const final = JSON.parse((await persisted(page)) ?? "{}");
  await expect(page.locator(".workspace-progress")).toHaveText("4/4 bước");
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
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: "Đặt lại", exact: true }).click();
  expect(await persisted(page, blogKey)).toBe(before);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Đặt lại", exact: true }).click();
  await expect(step(page, "Lập dàn ý")).toBeVisible();
  expect(JSON.parse((await persisted(page, blogKey)) ?? "{}").completedNodeIds).toEqual([]);
});

test("corrupt progress is preserved until the user explicitly resets", async ({ page }) => {
  await page.goto(ai);
  await page.evaluate(k => localStorage.setItem(k, "{corrupt"), key);
  await page.reload();
  const reset = page.getByRole("button", { name: "Đặt lại tiến độ", exact: true });
  await expect(reset).toBeVisible();
  expect(await persisted(page)).toBe("{corrupt");
  page.once("dialog", dialog => dialog.dismiss());
  await reset.click();
  expect(await persisted(page)).toBe("{corrupt");
  page.once("dialog", dialog => dialog.accept());
  await reset.click();
  await expect(step(page, "Xác định yêu cầu")).toBeVisible();
  expect(JSON.parse((await persisted(page)) ?? "{}").activeNodeId).toBe("requirements");
});

test("keyboard and pointer diagram previews do not advance progress", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const before = await persisted(page);
  await expect(page.locator(".diagram-canvas").getByText("Đơn giản", { exact: true })).toBeVisible();
  await expect(page.locator(".diagram-canvas").getByText("Phức tạp", { exact: true })).toBeVisible();
  const node = page.locator('.react-flow__node[data-id="planning"]');
  await node.focus();
  await node.press("Enter");
  await expect(step(page, "Lập kế hoạch")).toBeVisible();
  await expect(guide(page).getByText(/Đang xem trước/)).toBeVisible();
  await expect(guide(page).getByText("Chỉ xem hướng dẫn; tiến độ không thay đổi.")).toBeVisible();
  await expect(guide(page).getByRole("checkbox", { name: /Kế hoạch đã được xác nhận/ })).toBeDisabled();
  expect(await persisted(page)).toBe(before);
  await guide(page).getByRole("button", { name: "Về bước đang làm" }).click();
  await expect(step(page, "Xác định yêu cầu")).toBeVisible();
  await page.locator('.react-flow__node[data-id="review"]').click();
  await expect(step(page, "Kiểm thử & review")).toBeVisible();
  expect(await persisted(page)).toBe(before);
});

for (const width of [320, 390]) {
  test(`mobile guided-first diagram fits and closes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(ai);
    await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
    const open = page.getByRole("button", { name: "Xem sơ đồ", exact: true });
    await expect(page.locator(".diagram-canvas")).toBeHidden();
    await open.click();
    const overlay = page.getByRole("dialog");
    await expect(overlay).toBeVisible();
    const canvas = overlay.locator(".diagram-canvas");
    await expect(canvas.locator(".react-flow__node")).toHaveCount(7);
    await expect.poll(async () => canvas.evaluate(el => {
      const box = el.getBoundingClientRect();
      return [...el.querySelectorAll(".react-flow__node")].filter(node => {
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
    await overlay.locator('.diagram-steps button[data-id="planning"]').click();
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
  await guide(page).getByRole("button", { name: "Sao chép", exact: true }).first().click();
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
  const block = guide(page).locator(".code-block").first();
  const prompt = await block.locator("pre code").textContent();
  await block.getByRole("button", { name: "Sao chép", exact: true }).click();
  await expect(guide(page).getByText("Đã sao chép", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "__copiedPrompt"))).toBe(prompt);
});


test("mobile overview offers a direct path to start or resume the current guide", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ai);
  const jump = page.getByRole("link", { name: "Đến hướng dẫn workflow" });
  await expect(jump).toBeInViewport();
  await jump.click();
  const start = page.getByRole("button", { name: "Bắt đầu workflow", exact: true });
  await expect(start).toBeInViewport();
  await start.click();
  const current = step(page, "Xác định yêu cầu");
  await expect(current).toBeFocused();
  await expect(current).toBeInViewport();
  await expect(page.locator(".workspace-progress")).toBeInViewport();
  const before = await persisted(page);
  await page.goto(ai);
  await page.getByRole("link", { name: "Tiếp tục workflow" }).click();
  await expect(current).toBeFocused();
  await expect(current).toBeInViewport();
  expect(await persisted(page)).toBe(before);
});

test("the overview jump reaches the static fallback without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  await page.goto(ai);
  await page.getByRole("link", { name: "Đến hướng dẫn workflow" }).click();
  await expect(page.getByText("Các bước trong quy trình", { exact: true })).toBeInViewport();
  await expect(page.getByText("Phức tạp → Lập kế hoạch")).toBeVisible();
  await page.close();
});
