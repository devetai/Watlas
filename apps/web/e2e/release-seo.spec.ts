import { expect, test } from "@playwright/test";
import { createRobots, pageMetadata, readReleaseSettings } from "../src/release-site";

// The build under test follows the committed policy or its override, and so does this test.
const settings = readReleaseSettings(process.env);

test("every kind of page carries the metadata of the release policy", async ({ page, request }) => {
  for (const path of ["/", "/vi/explore/ai/", "/vi/workflows/rag-design/", "/vi/my-workflows/"]) {
    await page.goto(path);
    const { robots, canonical } = pageMetadata(settings, path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", robots);
    await expect(page).toHaveTitle(/Watlas/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S+/);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "vi_VN");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(canonical ? 1 : 0);
    if (canonical) await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    else await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    const image = new URL(await page.locator('meta[property="og:image"]').getAttribute("content") ?? "");
    expect((await request.get(image.pathname)).headers()["content-type"]).toBe("image/png");
  }
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toBe(createRobots(settings));
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect((await sitemap.text()).includes("<loc>")).toBe(settings.publicIndexing);
});

test("unknown routes return a real 404 and offer a path back to browsing", async ({ page }) => {
  const response = await page.goto("/vi/workflows/does-not-exist/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", pageMetadata(settings, "/404/").robots);
  await page.getByRole("link", { name: "Về thư viện workflow" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Biết việc nào làm trước, chỗ nào phải chọn." })).toBeVisible();
});

test("the address of a workflow can be copied, also without clipboard access", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Clipboard permissions are a Chromium feature");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/vi/workflows/rag-design/?utm_source=chat#workflow-overview");
  const address = new URL("/vi/workflows/rag-design/", page.url()).href;
  const copy = page.getByRole("button", { name: "Sao chép liên kết" });
  await copy.click();
  await expect(page.getByText("Đã sao chép", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(address);

  // Copying again is announced again: the status is emptied before it is filled.
  await page.evaluate(() => {
    const [status] = document.querySelectorAll("#workflow-tools output");
    const changes: string[] = [];
    Object.assign(window, { changes });
    new MutationObserver(records => { for (const record of records) for (const node of record.addedNodes) changes.push(node.textContent ?? ""); }).observe(status, { childList: true });
  });
  await copy.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { changes: string[] }).changes)).toEqual(["Đã sao chép"]);

  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));
  await page.setViewportSize({ width: 320, height: 680 });
  await copy.click();
  const field = page.getByRole("textbox", { name: "Địa chỉ trang" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(address);
  // A second try selects the address again.
  await copy.focus();
  await copy.press("Enter");
  await expect(field).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a pillar page explains the collection, links into it and to its neighbours", async ({ page }) => {
  await page.goto("/vi/collections/agent-building/");
  const advice = page.locator(".collection-questions section");
  await expect(advice.first().getByRole("heading", { level: 2 })).toHaveText("Tác vụ của bạn có thật sự cần agent không?");
  await expect(advice.first().getByRole("link")).toHaveAttribute("href", "/vi/workflows/agent-or-fixed-workflow/");
  await expect(page.getByRole("region", { name: "Bộ sưu tập liên quan" }).getByRole("link").first()).toBeVisible();
  await advice.first().getByRole("link").click();
  await page.getByRole("link", { name: "Xây agent có công cụ và giới hạn" }).click();
  await expect(page).toHaveURL(/\/vi\/collections\/agent-building\/$/);
});

test("the copy button is styled on collections and hidden where it cannot work", async ({ page, browser }) => {
  await page.goto("/vi/collections/agent-building/");
  await page.getByRole("button", { name: "Sao chép liên kết" }).click();
  const button = await page.getByRole("button", { name: "Sao chép liên kết" }).boundingBox();
  const said = page.locator(".collection-tools").getByRole("status").first();
  await expect(said).not.toBeEmpty();
  const status = await said.boundingBox();
  if (!button || !status) throw new Error("Missing copy controls");
  expect(status.x - (button.x + button.width)).toBeGreaterThanOrEqual(8);

  const plain = await browser.newContext({ javaScriptEnabled: false });
  const page2 = await plain.newPage();
  for (const path of ["/vi/collections/agent-building/", "/vi/workflows/rag-design/"]) {
    await page2.goto(new URL(path, page.url()).href);
    await expect(page2.getByRole("button", { name: "Sao chép liên kết", includeHidden: true })).toBeHidden();
  }
  await plain.close();
});

test("a saved row on the dashboard does not repeat that it is saved", async ({ page }) => {
  await page.goto("/vi/workflows/rag-design/");
  await page.getByRole("button", { name: "Lưu workflow" }).click();
  await expect(page.locator("#workflow-saved")).toHaveText("Đã lưu");
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
  await page.goto("/vi/my-workflows/");
  await expect(page.getByRole("button", { name: /^Bỏ lưu workflow/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Đã lưu" }).getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("listitem").getByText("Đã lưu", { exact: true })).toHaveCount(0);
});
