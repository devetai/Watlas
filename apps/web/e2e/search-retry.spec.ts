import { expect, test } from "@playwright/test";

test("a malformed stored search hit can be retried with a fresh index", async ({ page }) => {
  let requests = 0;
  await page.route("**/vi/search-index.json", async route => {
    requests++;
    if (requests !== 1) return route.continue();
    const response = await route.fetch();
    const index = await response.json() as { storedFields: Record<string, Record<string, unknown>> };
    // Preserve a loadable MiniSearch document/postings set but make all hits
    // invalid, specifically exercising the failure after index deserialization.
    for (const fields of Object.values(index.storedFields)) delete fields.href;
    return route.fulfill({ response, json: index });
  });

  await page.goto("/");
  await page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" }).fill("kiem thu");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" });
  await expect(results.getByRole("alert")).toBeVisible();
  expect(requests).toBe(1);

  await results.getByRole("button", { name: "Thử lại" }).click();
  await expect(results.getByRole("link", { name: /Phát triển tính năng với AI Coding Agent/ })).toBeVisible();
  expect(requests).toBe(2);
});
