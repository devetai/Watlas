import { expect, test, type Page } from "@playwright/test";
import { homeSearch, homeSubmit, titleOf } from "./library";

// What a reader sees when the network, a script or a release lets them down.
const ai = "ai-assisted-development";
const blog = "technical-blog";
const workflow = `/vi/workflows/${ai}/`;
const sessionKey = (id: string) => `watlas:session:v1:${id}`;
const stored = (page: Page, id: string) => page.evaluate(key => localStorage.getItem(key), sessionKey(id));

async function begin(page: Page, id = ai) {
  await page.goto(`/vi/workflows/${id}/`);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect.poll(() => stored(page, id)).not.toBeNull();
}

async function find(page: Page, text: string) {
  await homeSearch(page).fill(text);
  await homeSubmit(page).click();
  return page.getByRole("region", { name: "Kết quả tìm kiếm" });
}

test("a script that a new release removed is reported, and reloading brings the workflow back", async ({ page }) => {
  await begin(page);
  const saved = await stored(page, ai);
  let missing = true;
  await page.route("**/_astro/Workspace.*.js*", route => missing ? route.fulfill({ status: 404, body: "" }) : route.continue());
  await page.goto(workflow);
  const alert = page.getByRole("alert").filter({ hasText: "Một phần trang chưa tải được" });
  await expect(alert).toBeVisible();
  expect(await stored(page, ai)).toBe(saved);
  missing = false;
  await alert.getByRole("link", { name: "Tải lại trang" }).click();
  await expect(page.locator("#workflow-action").getByRole("link", { name: "Tiếp tục workflow" })).toBeVisible();
  await expect(alert).toBeHidden();
});

test("one lost script request recovers without a message", async ({ page }) => {
  let lost = 0;
  await page.route("**/_astro/Workspace.*.js*", route => lost++ ? route.continue() : route.abort());
  await page.goto(workflow);
  await expect(page.getByRole("button", { name: "Bắt đầu workflow", exact: true })).toBeVisible();
  await expect(page.getByText("Một phần trang chưa tải được")).toBeHidden();
  expect(lost).toBeGreaterThan(1);
});

test("search offers a reload when its script is gone, and keeps the query", async ({ page }) => {
  let missing = true;
  await page.route("**/_astro/partition.*.js*", route => missing ? route.fulfill({ status: 404, body: "" }) : route.continue());
  await page.goto("/");
  const results = await find(page, "viết blog");
  await expect(results.getByRole("alert")).toBeVisible();
  missing = false;
  await results.getByRole("button", { name: "Tải lại trang" }).click();
  await expect(results.getByRole("link", { name: titleOf(blog) })).toBeVisible();
});

test("a search script that never answers becomes an error, not an endless wait", async ({ page }) => {
  await page.clock.install();
  await page.route("**/_astro/partition.*.js*", () => { /* Held open. */ });
  await page.goto("/");
  const results = await find(page, "viết blog");
  await expect(results).toContainText("Đang tải chỉ mục tìm kiếm…");
  await page.clock.fastForward(16_000);
  await expect(results.getByRole("alert")).toBeVisible();
});

test("work continues offline, is saved, and search recovers with the connection", async ({ page, context }) => {
  await begin(page);
  const before = await stored(page, ai);
  await context.setOffline(true);
  for (const item of await page.getByRole("checkbox").all()) await item.check();
  await expect.poll(() => stored(page, ai)).not.toBe(before);
  const offline = await stored(page, ai);
  await context.setOffline(false);
  await page.reload();
  expect(await stored(page, ai)).toBe(offline);
  await expect(page.getByRole("checkbox").first()).toBeChecked();

  await page.goto("/");
  await expect(homeSearch(page)).toBeEnabled();
  await context.setOffline(true);
  const results = await find(page, "viết blog");
  await expect(results.getByRole("alert")).toBeVisible();
  await context.setOffline(false);
  await results.getByRole("button", { name: "Thử lại" }).click();
  await expect(results.getByRole("link", { name: titleOf(blog) })).toBeVisible();
});

test("home points to My workflows when the catalog cannot say what still exists", async ({ page }) => {
  await begin(page);
  await page.route("**/vi/data/catalog.json", route => route.fulfill({ status: 500, body: "" }));
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Tiếp tục workflow đang làm" })).toHaveAttribute("href", "/vi/my-workflows/");
});

test("after a rollback, newer progress and withdrawn workflows are kept and explained", async ({ page }) => {
  await begin(page);
  await page.evaluate(key => {
    const session = JSON.parse(localStorage.getItem(key) ?? "");
    localStorage.setItem(key, JSON.stringify({ ...session, progressVersion: session.progressVersion + 1 }));
    localStorage.setItem("watlas:session:v1:withdrawn", JSON.stringify({ ...session, workflowId: "withdrawn" }));
  }, sessionKey(ai));
  const newer = await stored(page, ai);
  await page.reload();
  await expect(page.getByText("được lưu bằng bản workflow mới hơn")).toBeVisible();
  expect(await stored(page, ai)).toBe(newer);

  await page.goto("/vi/my-workflows/");
  await expect(page.getByText("hiện không có trong thư viện, có thể chỉ là tạm thời")).toBeVisible();
  let question = "";
  page.once("dialog", dialog => { question = dialog.message(); void dialog.dismiss(); });
  await page.getByRole("button", { name: "Xóa tiến độ cũ" }).click();
  expect(question).toContain("Nếu workflow chỉ tạm gỡ");
  expect(await stored(page, "withdrawn")).not.toBeNull();
});

for (const [name, answer, heading] of [
  ["unavailable", "failed", "Chưa tải được dữ liệu workflow"],
  ["incompatible", "newer", "Tiến độ cần kiểm tra"],
] as const) {
  test(`focus on a loading card moves on when its progress turns out ${name}`, async ({ page }) => {
    await begin(page);
    if (answer === "newer") await page.evaluate(key => {
      const session = JSON.parse(localStorage.getItem(key) ?? "");
      localStorage.setItem(key, JSON.stringify({ ...session, progressVersion: session.progressVersion + 1 }));
    }, sessionKey(ai));
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/vi/data/execution/*.json", async route => {
      await gate;
      await (answer === "failed" ? route.fulfill({ status: 500, body: "" }) : route.continue());
    });
    await page.goto("/vi/my-workflows/");
    await page.getByRole("link", { name: /^Tiếp tục workflow/ }).focus();
    release();
    await expect(page.getByRole("heading", { name: heading })).toBeFocused();
  });
}

test("deleting progress is confirmed while other progress still loads", async ({ page }) => {
  for (const id of [ai, blog]) await begin(page, id);
  await page.route("**/vi/data/execution/*.json", () => { /* Held open. */ });
  await page.goto("/vi/my-workflows/");
  page.once("dialog", dialog => void dialog.accept());
  await page.getByRole("button", { name: `Xóa tiến độ: ${titleOf(blog)}` }).click();
  await expect(page.locator(".saved-status")).toContainText("Đã xóa tiến độ");
  expect(await stored(page, blog)).toBeNull();
});

for (const width of [320, 390, 1280]) {
  test(`My workflows at ${width}px keeps its layout while saved progress loads`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const id of [ai, blog, "ai-code-review"]) await begin(page, id);
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/vi/data/execution/*.json", async route => { await gate; await route.continue(); });
    await page.addInitScript(() => {
      const total = { value: 0 };
      Object.assign(window, { shifts: total });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) total.value += (entry as PerformanceEntry & { value: number }).value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("/vi/my-workflows/");
    await expect(page.getByText("Đang tải tiến độ…").first()).toBeVisible();
    await page.waitForTimeout(200);
    release();
    await expect(page.getByRole("region", { name: "Đang thực hiện (3)" })).toBeVisible();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => (window as unknown as { shifts: { value: number } }).shifts.value)).toBeLessThan(0.1);
  });
}
