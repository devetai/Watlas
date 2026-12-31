import { readFile } from "node:fs/promises";
import { chromium, expect, test, type Page } from "@playwright/test";
import { titleOf } from "./library";

const blog = "/vi/workflows/technical-blog/";
const work = `${blog}#workflow-workspace`;
const blogTitle = titleOf("technical-blog");
const blogKey = "watlas:session:v1:technical-blog";
const my = "/vi/my-workflows/";
const begin = (page: Page) => page.getByRole("button", { name: "Bắt đầu workflow", exact: true });
const complete = (page: Page) => page.getByRole("button", { name: "Hoàn thành bước này", exact: true });
/** The header has the link beside its navigation, on a small screen in its menu. */
async function openMyWorkflows(page: Page) {
  const header = page.getByRole("banner");
  const menu = header.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
  await header.getByRole("link", { name: "Workflow của tôi", exact: true }).click();
}
/** The question before something is lost. The focus starts on the answer that keeps everything. */
async function answer(page: Page, yes: boolean) {
  const question = page.getByRole("alertdialog");
  const keep = question.getByRole("button", { name: "Không, giữ nguyên" });
  await expect(keep).toBeFocused();
  await (yes ? question.getByRole("button").first() : keep).click();
  await expect(question).toHaveCount(0);
}
const outline = (page: Page) => page.getByRole("checkbox", { name: /Đã lập dàn ý/ });
const heading = (page: Page, name: string) => page.locator(".workspace-body").getByRole("heading", { name, level: 2, exact: true });
const stored = (page: Page, key = blogKey) => page.evaluate(k => localStorage.getItem(k), key);

async function finish(page: Page) {
  await outline(page).check();
  await complete(page).click();
  await complete(page).click();
  await expect(heading(page, "Hoàn thành workflow")).toBeVisible();
}

test("an open tab follows progress made in another tab", async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await first.goto(blog);
  await second.goto(work);
  await begin(first).click();
  await finish(first);
  await expect(heading(second, "Hoàn thành workflow")).toBeVisible();
  await expect(second.getByText(/Tiến độ vừa thay đổi ở tab khác/)).toBeVisible();
  // Removing the progress elsewhere is followed too.
  await first.goto(my);
  first.once("dialog", dialog => dialog.accept());
  await first.getByRole("button", { name: `Xóa tiến độ: ${blogTitle}` }).click();
  await expect(begin(second)).toBeVisible();
});

test("a stale tab never overwrites newer progress, even if it missed the change", async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  // A tab the browser froze does not receive the event.
  await second.addInitScript(() => window.addEventListener("storage", event => event.stopImmediatePropagation(), { capture: true }));
  await first.goto(blog);
  await second.goto(blog);
  // The second tab has to know the old state before the first one works.
  await expect(begin(second)).toBeVisible();
  await begin(first).click();
  await finish(first);
  const done = await stored(first);
  await expect(begin(second)).toBeVisible();
  await begin(second).click();
  await expect(heading(second, "Hoàn thành workflow")).toBeVisible();
  await expect(second.getByText(/thao tác vừa rồi chưa được áp dụng/)).toBeVisible();
  expect(await stored(first)).toBe(done);
});

test("a tab offering to reset damaged progress keeps progress that became valid", async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await second.addInitScript(() => window.addEventListener("storage", event => event.stopImmediatePropagation(), { capture: true }));
  await first.goto(work);
  await first.evaluate(k => localStorage.setItem(k, "{bad"), blogKey);
  await first.reload();
  await second.goto(work);
  await expect(second.getByRole("button", { name: "Đặt lại tiến độ" })).toBeVisible();
  await first.getByRole("button", { name: "Đặt lại tiến độ" }).click();
  await answer(first, true);
  await finish(first);
  const done = await stored(first);
  await second.getByRole("button", { name: "Đặt lại tiến độ" }).click();
  await answer(second, true);
  await expect(heading(second, "Hoàn thành workflow")).toBeVisible();
  expect(await stored(first)).toBe(done);
});

test("a page the browser kept for Back shows current progress", async ({ baseURL }) => {
  // Playwright turns the back/forward cache off, which would hide this case.
  const browser = await chromium.launch({
    // The full browser: the default headless shell never keeps a page for Back.
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : { channel: "chromium" }),
    chromiumSandbox: process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER !== "1",
    ignoreDefaultArgs: ["--disable-back-forward-cache"],
  });
  try {
    const page = await browser.newPage({ baseURL });
    // goBack() waits for a load event that a kept page never fires, hence history.back().
    await page.addInitScript(() => window.addEventListener("pageshow", event => { Reflect.set(window, "__kept", event.persisted); }));
    await page.goto(blog);
    await begin(page).click();
    await openMyWorkflows(page);
    await page.getByRole("region", { name: /Đang thực hiện/ }).getByRole("link", { name: /Tiếp tục workflow/ }).click();
    await finish(page);
    const done = await stored(page);
    await page.evaluate(() => history.back());
    await expect(page).toHaveURL(my);
    await page.evaluate(() => history.back());
    await expect(page).toHaveURL(work);
    expect(await page.evaluate(() => Reflect.get(window, "__kept"))).toBe(true);
    await expect(heading(page, "Hoàn thành workflow")).toBeVisible();
    expect(await stored(page)).toBe(done);
  } finally {
    await browser.close();
  }
});

/** Lets a test fill up and free the storage of one page. */
const limitStorage = (page: Page) => page.addInitScript(() => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (Reflect.get(window, "__full") && key.startsWith("watlas:session")) throw new DOMException("full", "QuotaExceededError");
    set.call(this, key, value);
  };
});

test("a failed save says so next to the work and can be retried", async ({ page }) => {
  await limitStorage(page);
  await page.goto(blog);
  await begin(page).click();
  const before = await stored(page);
  await page.evaluate(() => Reflect.set(window, "__full", true));
  await outline(page).check();
  const retry = page.getByRole("button", { name: "Thử lưu lại" });
  await expect(retry).toBeInViewport();
  await expect(page.getByText(/phần chưa lưu sẽ mất/)).toBeInViewport();
  expect(await stored(page)).toBe(before);
  // Failing again is said, and the button stays under the reader's hands.
  await retry.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Vẫn chưa lưu được/)).toBeVisible();
  await expect(retry).toBeFocused();
  await page.evaluate(() => Reflect.set(window, "__full", false));
  await retry.click();
  await expect(retry).toHaveCount(0);
  await expect(page.getByText("Đã lưu tiến độ.")).toBeVisible();
  await expect(page.locator(".workspace-step h2").first()).toBeFocused();
  expect(JSON.parse((await stored(page)) ?? "{}").checklist["outline.outline"]).toBe(true);
});

test("progress can be removed and a removed bookmark restored", async ({ page }) => {
  await page.goto(blog);
  await page.getByRole("button", { name: `Lưu workflow: ${blogTitle}` }).click();
  await begin(page).click();
  await page.goto(my);
  const current = page.getByRole("region", { name: /Đang thực hiện/ });
  const saved = page.getByRole("region", { name: /Đã lưu/ });
  await expect(saved.getByRole("link", { name: `Tiếp tục workflow: ${blogTitle}` })).toBeVisible();
  const remove = current.getByRole("button", { name: `Xóa tiến độ: ${blogTitle}` });
  const before = await stored(page);
  page.once("dialog", dialog => dialog.dismiss());
  await remove.click();
  expect(await stored(page)).toBe(before);
  page.once("dialog", dialog => dialog.accept());
  await remove.click();
  await expect(current.getByRole("heading", { level: 2 })).toBeFocused();
  expect(await stored(page)).toBeNull();
  await saved.getByRole("button", { name: `Bỏ lưu workflow: ${blogTitle}` }).click();
  await expect(saved.getByRole("heading", { level: 3 })).toHaveCount(0);
  await saved.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(saved.getByRole("heading", { level: 3 }).getByRole("link", { name: blogTitle })).toBeVisible();
});

test("a backup file moves progress to another browser and never replaces work unasked", async ({ browser, page, baseURL }) => {
  await page.goto(blog);
  await page.getByRole("button", { name: `Lưu workflow: ${blogTitle}` }).click();
  await begin(page).click();
  await finish(page);
  const done = await stored(page);
  await page.goto(my);
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải tệp sao lưu" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^watlas-\d{4}-\d\d-\d\d\.json$/);
  const buffer = await readFile(await download.path());
  const upload = { name: "watlas.json", mimeType: "application/json", buffer };

  const other = await (await browser.newContext({ baseURL })).newPage();
  // On a busy device the next frame can come before React has drawn the result.
  await other.addInitScript(() => { window.requestAnimationFrame = callback => { callback(performance.now()); return 0; }; });
  await other.goto(my);
  const input = other.getByLabel("Chọn tệp sao lưu");
  await input.setInputFiles({ ...upload, buffer: Buffer.from("{}") });
  await expect(other.getByText("Tệp không phải bản sao lưu của Watlas.")).toBeVisible();
  await input.setInputFiles(upload);
  await expect(other.getByRole("heading", { name: "Kiểm tra trước khi nhập" })).toBeFocused();
  expect(await stored(other)).toBeNull();
  await other.getByRole("button", { name: "Nhập", exact: true }).click();
  await expect(other.getByRole("region", { name: "Đã hoàn thành (1)" }).getByRole("heading", { level: 3 })).toBeVisible();
  await expect(other.getByRole("region", { name: "Đã lưu (1)" })).toBeVisible();
  expect(await stored(other)).toBe(done);

  // Different progress already here: kept unless replacing is confirmed.
  await other.goto(work);
  await other.getByRole("button", { name: "Đặt lại", exact: true }).click();
  await answer(other, true);
  await expect(outline(other)).toBeVisible();
  const mine = await stored(other);
  await other.goto(my);
  await input.setInputFiles(upload);
  const replace = other.getByRole("button", { name: "Nhập và thay bản hiện có" });
  other.once("dialog", dialog => dialog.dismiss());
  await replace.click();
  expect(await stored(other)).toBe(mine);
  other.once("dialog", dialog => dialog.accept());
  await replace.click();
  await expect(other.getByRole("heading", { name: "Dữ liệu của bạn" })).toBeFocused();
  expect(await stored(other)).toBe(done);
  await other.context().close();
});

for (const keep of [true, false]) {
  test(`unsaved work beside newer progress is settled by the reader (${keep ? "this tab" : "stored copy"})`, async ({ context }) => {
    const [first, second] = [await context.newPage(), await context.newPage()];
    await limitStorage(first);
    await first.goto(blog);
    await begin(first).click();
    await first.evaluate(() => Reflect.set(window, "__full", true));
    await outline(first).check();
    await second.goto(work);
    await finish(second);
    const theirs = await stored(second);
    await first.evaluate(() => Reflect.set(window, "__full", false));
    // Told at once, without pressing a retry that cannot work.
    await expect(first.getByText(/Hãy chọn bản muốn giữ/)).toBeVisible();
    await expect(first.getByRole("button", { name: "Thử lưu lại" })).toHaveCount(0);
    const choose = first.getByRole("button", { name: keep ? "Giữ bản ở tab này" : "Dùng bản đã lưu" });
    await choose.click();
    await answer(first, false);
    expect(await stored(first)).toBe(theirs);
    await choose.click();
    await answer(first, true);
    await expect(choose).toHaveCount(0);
    await expect(heading(first, keep ? "Lập dàn ý" : "Hoàn thành workflow")).toBeFocused();
    const now = JSON.parse((await stored(first)) ?? "{}");
    expect(now.status).toBe(keep ? "in-progress" : "completed");
    expect(now.checklist["outline.outline"]).toBe(true);
  });
}

test("progress is called obsolete only if the current library agrees", async ({ page }) => {
  await page.goto(my);
  await page.evaluate(() => {
    localStorage.setItem("watlas:session:v1:retired-workflow", "{}");
  });
  await page.reload();
  const remove = page.getByRole("button", { name: "Xóa tiến độ cũ" });
  const old = () => stored(page, "watlas:session:v1:retired-workflow");
  // An earlier message must not hide the ones below.
  await page.getByRole("button", { name: "Tải tệp sao lưu" }).click();
  await expect(page.getByText(/Đã tạo tệp với 1 tiến độ.*Có 1 tiến độ không khớp/)).toBeVisible();
  // The library has it after all: this page is older than the site.
  await page.route("**/vi/data/execution/retired-workflow.json", route => route.fulfill({ json: {} }));
  page.on("dialog", dialog => { expect(dialog.message()).toContain("retired-workflow"); void dialog.accept(); });
  await remove.click();
  await expect(page.getByText(/chưa xóa gì. Hãy tải lại trang/)).toBeVisible();
  expect(await old()).toBe("{}");
  await page.unroute("**/vi/data/execution/retired-workflow.json");
  await page.route("**/vi/data/execution/retired-workflow.json", route => route.abort());
  await remove.click();
  await expect(page.getByText(/Chưa kiểm tra được thư viện/)).toBeVisible();
  expect(await old()).toBe("{}");
  await page.unroute("**/vi/data/execution/retired-workflow.json");
  await remove.click();
  await expect(page.getByRole("heading", { name: "Dữ liệu của bạn" })).toBeFocused();
  expect(await old()).toBeNull();
});

test("progress deleted in another tab is not described as a stored copy", async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await limitStorage(first);
  await first.goto(blog);
  await begin(first).click();
  await first.evaluate(() => Reflect.set(window, "__full", true));
  await outline(first).check();
  await second.goto(my);
  second.once("dialog", dialog => dialog.accept());
  await second.getByRole("button", { name: `Xóa tiến độ: ${blogTitle}` }).click();
  await expect(first.getByText(/Tiến độ đã bị xóa ở tab khác/)).toBeVisible();
  await expect(first.getByRole("button", { name: "Dùng bản đã lưu" })).toHaveCount(0);
  // Still no room: the choice turns into a retry and focus follows it.
  await first.setViewportSize({ width: 375, height: 667 });
  await first.getByRole("button", { name: "Giữ bản ở tab này" }).evaluate(button => button.scrollIntoView({ block: "center" }));
  // The bar of a phone has left: the answers themselves are in view.
  await expect(first.locator(".workspace-dock")).toBeHidden();
  const top = await first.evaluate(() => scrollY);
  // A plain mouse click: locator.click() would scroll the page itself.
  const keep = await first.getByRole("button", { name: "Giữ bản ở tab này" }).boundingBox();
  if (!keep) throw new Error("No choice");
  await first.mouse.click(keep.x + keep.width / 2, keep.y + keep.height / 2);
  await expect(first.getByRole("button", { name: "Thử lưu lại" })).toBeFocused();
  expect(Math.abs(await first.evaluate(() => scrollY) - top)).toBeLessThan(5);
  await first.evaluate(() => Reflect.set(window, "__full", false));
  await first.getByRole("button", { name: "Thử lưu lại" }).click();
  await expect(first.getByText("Đã lưu tiến độ.")).toBeVisible();
  expect(JSON.parse((await stored(first)) ?? "{}").checklist["outline.outline"]).toBe(true);
});

for (const [width, height] of [[375, 667], [360, 640], [320, 640], [1280, 600]]) {
  test(`the unsaved notice never covers the focused control at ${width}x${height}`, async ({ page }) => {
    await limitStorage(page);
    await page.setViewportSize({ width, height });
    await page.goto("/vi/workflows/prompt-improvement/");
    await begin(page).click();
    await page.evaluate(() => Reflect.set(window, "__full", true));
    const guide = page.locator(".workspace-body");
    await guide.getByRole("checkbox").first().click();
    await expect(page.locator(".workspace-todo .notice")).toBeVisible();
    await guide.getByRole("heading", { level: 2 }).first().focus();
    let checked = 0;
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const seen = await page.evaluate(() => {
        const e = document.activeElement;
        if (!e?.closest(".workspace-body") || e.closest(".workspace-todo .notice")) return null;
        const r = e.getBoundingClientRect();
        // At least one of a grid of points belongs to the control.
        return { name: e.textContent, visible: [.1, .5, .9].some(x => [.1, .5, .9].some(y => {
          const hit = document.elementFromPoint(r.x + r.width * x, r.y + r.height * y);
          return hit !== null && (e.contains(hit) || hit.contains(e) && !hit.matches(".workspace-todo .notice, .workspace-dock"));
        })) };
      });
      if (!seen) continue;
      checked++;
      expect(seen.visible, `${seen.name}`).toBe(true);
    }
    expect(checked).toBeGreaterThan(2);
  });
}
