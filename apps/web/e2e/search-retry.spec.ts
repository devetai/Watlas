import { expect, test, type Page } from "@playwright/test";
import type { CatalogData } from "@watlas/search";

// A loadable JSON file whose entries are unusable: exercises the failure after
// download, which must neither show partial hits nor stay cached.
async function malformCatalog(page: Page) {
  const seen = { requests: 0, malformed: true };
  await page.route("**/vi/data/catalog.json", async route => {
    seen.requests++;
    if (!seen.malformed) return route.continue();
    const response = await route.fetch();
    const catalog = await response.json() as CatalogData;
    const [first, ...rest] = catalog.workflows;
    return route.fulfill({ response, json: { ...catalog, workflows: [{ ...first, title: undefined }, ...rest] } });
  });
  return seen;
}

test("a malformed catalog entry can be retried with fresh search data", async ({ page }) => {
  const seen = await malformCatalog(page);
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" }).fill("kiem thu");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" });
  await expect(results.getByRole("alert")).toBeVisible();
  await expect(results.getByRole("link")).toHaveCount(0);
  // One request, or two when the prefetch on focus had already failed.
  const failures = seen.requests;
  expect(failures).toBeLessThanOrEqual(2);

  seen.malformed = false;
  await results.getByRole("button", { name: "Thử lại" }).click();
  await expect(results.getByRole("link", { name: /Phát triển tính năng với AI Coding Agent/ })).toBeVisible();
  expect(seen.requests).toBe(failures + 1);
});

test("a malformed catalog entry fails an Explore keyword link until retried", async ({ page }) => {
  const seen = await malformCatalog(page);
  await page.goto("/vi/explore/?q=kiem+thu");
  const results = page.getByRole("region", { name: "Workflow phù hợp" });
  await expect(results.getByRole("alert")).toBeVisible();
  await expect(results.getByRole("link")).toHaveCount(0);
  expect(seen.requests).toBe(1);

  seen.malformed = false;
  await results.getByRole("button", { name: "Thử lại" }).click();
  await expect(results.getByRole("link", { name: /Phát triển tính năng với AI Coding Agent/ })).toBeVisible();
  expect(seen.requests).toBe(2);
});
