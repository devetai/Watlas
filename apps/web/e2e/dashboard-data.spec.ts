import { expect, test, type Page, type Route } from "@playwright/test";
import { titleOf } from "./library";

const blogTitle = titleOf("technical-blog");

const my = "/vi/my-workflows/";
const ai = "ai-assisted-development";
const blog = "technical-blog";
const sessionKey = (id: string) => `watlas:session:v1:${id}`;
const executionFile = (id: string) => `**/vi/data/execution/${id}.json`;
const region = (page: Page, name: string | RegExp) => page.getByRole("region", { name });
const stored = (page: Page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));

async function startWorkflow(page: Page, id: string) {
  await page.goto(`/vi/workflows/${id}/`);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), sessionKey(id))).not.toBeNull();
}
function dataRequests(page: Page) {
  const paths: string[] = [];
  page.on("request", request => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/vi/data/")) paths.push(pathname);
  });
  return paths;
}

test("requests nothing without a session and exactly one execution file for one session", async ({ page }) => {
  const requests = dataRequests(page);
  await page.goto(my);
  await expect(region(page, "Đang thực hiện (0)")).toContainText("Bạn chưa có workflow đang thực hiện.");
  await expect(region(page, "Đã hoàn thành (0)")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);

  await startWorkflow(page, ai);
  requests.length = 0;
  await page.goto(my);
  await expect(region(page, "Đang thực hiện (1)").getByRole("link", { name: /Tiếp tục workflow/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([`/vi/data/execution/${ai}.json`]);
  await expect(page.locator(".saved-status")).toBeEmpty();
});

const failures: [string, (route: Route) => Promise<void>][] = [
  ["missing", route => route.fulfill({ status: 404, body: "Not found" })],
  ["malformed", route => route.fulfill({ json: { id: ai, nodes: [] } })],
  ["unreachable", route => route.abort()],
];
for (const [name, fail] of failures) {
  test(`${name} execution data is unavailable, not corrupt, and can be retried`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await startWorkflow(page, ai);
    const before = await stored(page);
    let broken = true;
    await page.route(executionFile(ai), route => broken ? fail(route) : route.continue());
    await page.goto(my);
    const unavailable = region(page, "Chưa tải được dữ liệu workflow");
    await expect(unavailable).toContainText("Tiến độ của bạn vẫn được giữ nguyên");
    await expect(unavailable.getByRole("link", { name: /Mở workflow/ })).toHaveAttribute("href", `/vi/workflows/${ai}/#workflow-workspace`);
    await expect(page.locator(".my-workflows > section").first()).toHaveAttribute("aria-labelledby", "my-unavailable");
    await expect(region(page, "Tiến độ cần kiểm tra")).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText(/bị lỗi hoặc không tương thích|Bạn chưa/);
    await expect(page.getByRole("button", { name: /Đặt lại/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Đang thực hiện", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Đã hoàn thành", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    const retry = unavailable.getByRole("button", { name: "Thử lại" });
    expect((await retry.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await retry.click();
    await expect(page.getByRole("status").filter({ hasText: "Vẫn chưa tải được" })).toBeVisible();
    await expect(retry).toBeFocused();
    expect(await stored(page)).toBe(before);

    broken = false;
    await retry.click();
    await expect(region(page, "Đang thực hiện (1)").getByRole("link", { name: /Tiếp tục workflow/ })).toBeVisible();
    await expect(unavailable).toHaveCount(0);
    await expect(region(page, "Đang thực hiện (1)").getByRole("heading", { level: 2 })).toBeFocused();
    expect(await stored(page)).toBe(before);
  });
}

test("a corrupt session with a valid graph still needs attention while another graph is unavailable", async ({ page }) => {
  await startWorkflow(page, ai);
  await page.evaluate(key => localStorage.setItem(key, "{bad-session"), sessionKey(blog));
  const before = await stored(page);
  await page.route(executionFile(ai), route => route.abort());
  await page.goto(my);
  await expect(region(page, "Tiến độ cần kiểm tra").getByRole("link", { name: `Kiểm tra workflow: ${blogTitle}` })).toBeVisible();
  await expect(region(page, "Chưa tải được dữ liệu workflow").getByRole("heading", { level: 3 })).toHaveCount(1);
  expect(await stored(page)).toBe(before);
});

test("retries by itself when the connection returns", async ({ page, context }) => {
  await startWorkflow(page, ai);
  await page.route(executionFile(ai), route => route.abort());
  await page.goto(my);
  const unavailable = region(page, "Chưa tải được dữ liệu workflow");
  await expect(unavailable).toBeVisible();
  await context.setOffline(true);
  await page.unroute(executionFile(ai));
  await context.setOffline(false);
  await expect(region(page, "Đang thực hiện (1)")).toBeVisible();
  await expect(unavailable).toHaveCount(0);
});

test("losing the network keeps shown progress; sessions from another tab are followed", async ({ page, context }) => {
  await startWorkflow(page, ai);
  const requests = dataRequests(page);
  await page.goto(my);
  const current = region(page, /^Đang thực hiện/);
  await expect(current.getByRole("heading", { level: 3 })).toHaveCount(1);

  // The other page's writes reach the dashboard as real storage events.
  const other = await context.newPage();
  await startWorkflow(other, blog);
  await expect(current.getByRole("heading", { level: 3 })).toHaveCount(2);
  expect(requests).toEqual([ai, blog].map(id => `/vi/data/execution/${id}.json`));

  await context.setOffline(true);
  await other.evaluate(key => localStorage.removeItem(key), sessionKey(blog));
  await expect(current.getByRole("heading", { level: 3 })).toHaveCount(1);
  await expect(region(page, "Đang thực hiện (1)").getByRole("link", { name: /Tiếp tục workflow: .*AI Coding Agent/ })).toBeVisible();
  await expect(region(page, "Chưa tải được dữ liệu workflow")).toHaveCount(0);
  expect(requests).toHaveLength(2);
});

test("a slow graph is shown as loading without false counts or empty claims", async ({ page }) => {
  await startWorkflow(page, ai);
  await startWorkflow(page, blog);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(executionFile(ai), async route => { await gate; await route.continue(); });
  try {
    await page.goto(my);
    const status = page.getByRole("status").filter({ hasText: "Đang tải dữ liệu để đọc tiến độ" });
    await expect(status).toBeVisible();
    // The other graph's result is not held back.
    await expect(region(page, "Đang thực hiện").getByRole("link", { name: blogTitle }).first()).toBeVisible();
    await expect(status).toBeVisible();
    await expect(page.getByRole("heading", { name: "Đang thực hiện", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Đã hoàn thành", exact: true })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(/Bạn chưa/);
  } finally {
    release();
  }
  await expect(region(page, "Đang thực hiện (2)")).toBeVisible();
  await expect(region(page, "Đã hoàn thành (0)")).toBeVisible();
  await expect(page.locator(".saved-status")).toBeEmpty();
});

test("saved summaries come from the catalog and are simply absent when it fails", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(id => localStorage.setItem("watlas:bookmarks:v1",
    JSON.stringify({ storageVersion: 1, workflowIds: [id] })), ai);
  const requests = dataRequests(page);
  await page.goto(my);
  const card = region(page, "Đã lưu (1)").locator(".saved-row");
  await expect(card.locator("h3 + p")).not.toBeEmpty();
  expect(requests).toEqual(["/vi/data/catalog.json"]);

  await page.route("**/vi/data/catalog.json", route => route.abort());
  const failed = page.waitForEvent("requestfailed");
  await page.goto(my);
  await failed;
  await expect(card.getByRole("heading", { level: 3 }).getByRole("link")).toBeVisible();
  await expect(card.locator("h3 + p")).toHaveCount(0);
  await expect(page.locator(".my-workflows .saved-warning")).toHaveCount(0);
});

test("a connection that returns during a failing request triggers one more request", async ({ page }) => {
  await startWorkflow(page, ai);
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  let requests = 0;
  await page.route(executionFile(ai), async route => {
    if (++requests > 1) return route.continue();
    await held;
    await route.abort();
  });
  await page.goto(my);
  await expect.poll(() => requests).toBe(1);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  release();
  await expect(region(page, "Đang thực hiện (1)")).toBeVisible();
  expect(requests).toBe(2);
});

test("a first failure is not announced as a repeated one; focus follows a problem that a retry uncovers", async ({ page }) => {
  let broken = true;
  await page.route(executionFile(ai), route => broken ? route.abort() : route.continue());
  await page.goto(my);
  await expect(region(page, "Đang thực hiện (0)")).toBeVisible();
  await page.evaluate(key => {
    window.dispatchEvent(new Event("online"));
    localStorage.setItem(key, "{x");
    window.dispatchEvent(new StorageEvent("storage"));
  }, sessionKey(ai));
  const unavailable = region(page, "Chưa tải được dữ liệu workflow");
  await expect(unavailable).toBeVisible();
  await expect(page.locator(".saved-status")).toBeEmpty();
  broken = false;
  await unavailable.getByRole("button", { name: "Thử lại" }).click();
  await expect(page.getByRole("heading", { name: "Tiến độ cần kiểm tra" })).toBeFocused();
  expect(await page.evaluate(key => localStorage.getItem(key), sessionKey(ai))).toBe("{x");
});
