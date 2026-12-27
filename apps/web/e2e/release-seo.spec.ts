import { expect, test } from "@playwright/test";

test("preview SEO metadata blocks indexing without inventing a production origin", async ({ page, request }) => {
  for (const path of ["/", "/vi/explore/ai/", "/vi/workflows/rag-design/", "/vi/my-workflows/"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex,nofollow");
    await expect(page).toHaveTitle(/Watlas/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S+/);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "vi_VN");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    const image = new URL(await page.locator('meta[property="og:image"]').getAttribute("content") ?? "");
    expect((await request.get(image.pathname)).headers()["content-type"]).toBe("image/png");
  }
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toBe("User-agent: *\nDisallow: /\n");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).not.toContain("<loc>");
});

test("unknown routes return a real 404 and offer a path back to browsing", async ({ page }) => {
  const response = await page.goto("/vi/workflows/does-not-exist/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex,nofollow");
  await page.getByRole("link", { name: "Về thư viện workflow" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Thư viện workflow" })).toBeVisible();
});

test("the address of a workflow can be copied, also without clipboard access", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Clipboard permissions are a Chromium feature");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/vi/workflows/rag-design/?utm_source=chat#workflow-workspace");
  const address = new URL("/vi/workflows/rag-design/", page.url()).href;
  const copy = page.getByRole("button", { name: "Sao chép liên kết" });
  await copy.click();
  await expect(page.getByText("Đã sao chép", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(address);

  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));
  await page.setViewportSize({ width: 320, height: 680 });
  await copy.click();
  const field = page.getByRole("textbox", { name: "Địa chỉ trang" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(address);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a pillar page explains the collection, links into it and to its neighbours", async ({ page }) => {
  await page.goto("/vi/collections/agent-building/");
  const advice = page.locator(".guide-article section");
  await expect(advice.first().getByRole("heading", { level: 2 })).toHaveText("Tác vụ của bạn có thật sự cần agent không?");
  await expect(advice.first().getByRole("link")).toHaveAttribute("href", "/vi/workflows/agent-or-fixed-workflow/");
  await expect(page.getByRole("region", { name: "Bộ sưu tập liên quan" }).getByRole("link").first()).toBeVisible();
  await advice.first().getByRole("link").click();
  await page.getByRole("link", { name: "Xây agent có công cụ và giới hạn" }).click();
  await expect(page).toHaveURL(/\/vi\/collections\/agent-building\/$/);
});
