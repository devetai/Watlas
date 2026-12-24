import { expect, test } from "@playwright/test";

test("preview SEO metadata blocks indexing without inventing a production origin", async ({ page, request }) => {
  for (const path of ["/", "/vi/explore/ai/", "/vi/workflows/rag-design/", "/vi/my-workflows/"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex,nofollow");
    await expect(page).toHaveTitle(/Watlas/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S+/);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "vi_VN");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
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
