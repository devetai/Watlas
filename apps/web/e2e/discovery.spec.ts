import { expect, test } from "@playwright/test";

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const explore = "/vi/explore/";

test("global search lazy-loads index, matches VI without accents and navigates", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", req => { if (req.url().endsWith("/vi/search-index.json")) requests.push(req.url()); });
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" });
  await expect(search).toBeVisible();
  expect(requests).toHaveLength(0);
  await search.fill("kiem thu");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Kết quả tìm kiếm" })).toBeVisible();
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" }).getByRole("link", { name: /Phát triển tính năng với AI Coding Agent/ });
  await expect(results.first()).toBeVisible();
  await expect.poll(() => requests.length).toBe(1);
  await search.fill("kiểm thử");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(results.first()).toBeVisible();
  expect(requests).toHaveLength(1);
  await search.fill("zxqnone987654");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Kết quả tìm kiếm" })).toBeVisible();
  await expect(page.getByText(/Không tìm thấy/)).toBeVisible();
  await expect(results).toHaveCount(0);
});

test("Explore keyword and domain filters intersect and preserve URL across reload and history", async ({ page }) => {
  await page.goto(explore);
  await expect(page.locator(".entry")).toHaveCount(30);
  await page.locator(".advanced-filters summary").click();
  const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
  const domain = page.getByRole("combobox", { name: "Lĩnh vực" });
  const apply = page.getByRole("button", { name: "Áp dụng bộ lọc" });
  await domain.selectOption("development");
  await page.getByRole("combobox", { name: "Mục đích" }).selectOption("implement");
  await page.getByRole("combobox", { name: "Công cụ" }).selectOption("ai-coding-agent");
  await keyword.fill("kiem thu");
  await apply.click();
  await expect(page).toHaveURL(/\/vi\/explore\/development\//);
  await expect(page.locator(".entry")).toHaveCount(1);
  await expect(page.locator(".entry").first()).toHaveAttribute("href", ai);
  await page.reload();
  await expect(keyword).toHaveValue("kiem thu");
  await expect(page.locator(".applied-filters")).toContainText("Lĩnh vực: Development");
  await page.locator(".advanced-filters summary").click();
  await expect(domain).toHaveValue("development");
  await expect(page.locator(".entry")).toHaveCount(1);
  await keyword.fill("technical blog");
  await apply.click();
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.goBack();
  await expect(keyword).toHaveValue("kiem thu");
  await expect(page.locator(".entry")).toHaveCount(1);
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(page.locator(".entry")).toHaveCount(30);
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
});

test("discovery remains navigable without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/");
  for (const [label, path] of [
    ["Khám phá", "/vi/explore/"],
    ["Bộ sưu tập", "/vi/collections/"],
    ["Hướng dẫn", "/vi/guides/"],
    ["Giới thiệu", "/vi/about/"],
    ["Workflow của tôi", "/vi/my-workflows/"]
  ]) {
    await page.getByRole("navigation").getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/vi/explore/development/");
  await expect(page.locator(".entry")).toHaveCount(10);
  await expect(page.locator(`.entry[href="${ai}"]`)).toBeVisible();
  await page.goto("/vi/explore/content-creation/");
  await expect(page.locator(".entry")).toHaveCount(10);
  await expect(page.locator(`.entry[href="${blog}"]`)).toBeVisible();
  await page.close();
});

test("all discovery routes fit 320px and theme stays available", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  for (const path of ["/", explore, "/vi/explore/development/", "/vi/collections/", "/vi/guides/", "/vi/my-workflows/", "/vi/about/"]) {
    await page.goto(path);
    await expect(page.getByRole("combobox", { name: "Giao diện" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});

test("global search returns collection and guide, recovers from index failure", async ({ page }) => {
  let blocked = true;
  await page.route("**/vi/search-index.json", route => blocked ? route.fulfill({ status: 503, body: "unavailable" }) : route.continue());
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" });
  const submit = page.getByRole("button", { name: "Tìm kiếm", exact: true });
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" });
  await search.fill("cach su dung watlas");
  await submit.click();
  await expect(results.getByRole("alert")).toContainText("Không tải được");
  blocked = false;
  await results.getByRole("button", { name: "Thử lại" }).click();
  await expect(results.getByRole("link", { name: /Cách sử dụng Watlas/ })).toHaveAttribute("href", "/vi/guides/using-watlas/");
  await search.fill("tech creator toolkit");
  await submit.click();
  await expect(results.getByRole("link", { name: /Tech Creator Toolkit/ })).toHaveAttribute("href", "/vi/collections/tech-creator-toolkit/");
  await results.getByRole("link", { name: /Tech Creator Toolkit/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tech Creator Toolkit");
  await expect(page.getByRole("link", { name: /Technical Blog/ })).toHaveAttribute("href", blog);
});

test("Explore combines all supported facets and path domain overrides conflicting query", async ({ page }) => {
  await page.goto("/vi/explore/development/?domain=ai&topic=technical-writing");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Khám phá Development");
  await page.locator(".advanced-filters summary").click();
  await expect(page.getByRole("combobox", { name: "Lĩnh vực" })).toHaveValue("development");
  await expect(page.getByRole("combobox", { name: "Chủ đề" })).toHaveValue("");
  const fields = [
    ["Chủ đề", "feature-development"],
    ["Độ khó", "intermediate"],
    ["Mục đích", "implement"],
    ["Thời lượng", "30-to-60"],
    ["Công cụ", "ai-coding-agent"],
  ];
  for (const [name, value] of fields) await page.getByRole("combobox", { name }).selectOption(value);
  await page.getByRole("searchbox", { name: "Từ khóa" }).fill("kiem thu");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(page.locator(".entry")).toHaveCount(1);
  await expect(page.locator(".entry")).toHaveAttribute("href", ai);
  await expect.poll(() => new URL(page.url()).searchParams.get("tool")).toBe("ai-coding-agent");
  await page.reload();
  await page.locator(".advanced-filters summary").click();
  for (const [name, value] of fields) await expect(page.getByRole("combobox", { name })).toHaveValue(value);
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("advanced");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(page.locator(".entry")).toHaveCount(0);
  await expect(page.getByText(/Không có workflow phù hợp/)).toBeVisible();
});

test("mobile Explore shows results before optional facets and keeps applied constraints visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(explore);
  const advanced = page.locator(".advanced-filters");
  const summary = advanced.locator("summary");
  await expect(page.getByRole("button", { name: "Áp dụng bộ lọc" })).toBeEnabled();
  await expect(advanced).not.toHaveAttribute("open", "");
  await expect(page.getByRole("heading", { name: "Workflow phù hợp" })).toBeInViewport();
  await expect(page.locator(".entry h3").first()).toBeInViewport();
  expect((await summary.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(advanced).toHaveAttribute("open", "");
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("intermediate");
  const apply = page.getByRole("button", { name: "Áp dụng bộ lọc" });
  await apply.focus();
  await page.keyboard.press("Enter");
  await expect(advanced).not.toHaveAttribute("open", "");
  await expect(apply).toBeFocused();
  await expect(page.locator(".applied-filters")).toContainText("Độ khó: Trung cấp");
  await page.reload();
  await expect(summary).toContainText("1 đã chọn");
  await expect(advanced).not.toHaveAttribute("open", "");
  await expect(page.locator(".applied-filters")).toContainText("Độ khó: Trung cấp");
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(page.locator(".applied-filters")).toHaveCount(0);
  await expect(page.locator(".entry")).toHaveCount(30);
});

test("expanded taxonomy routes and URL filters help find new topics", async ({ page }) => {
  await page.goto("/");
  const domain = page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" });
  await expect(domain.getByRole("link", { name: "AI (10)", exact: true })).toHaveAttribute("href", "/vi/explore/ai/");
  await domain.getByRole("link", { name: "Development (10)", exact: true }).click();
  await expect(page.locator(".entry")).toHaveCount(10);
  await page.locator(".advanced-filters summary").click();
  await page.getByRole("combobox", { name: "Chủ đề" }).selectOption("debugging");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(page).toHaveURL(/topic=debugging/);
  await expect(page.locator(".entry")).toHaveCount(1);
  await expect(page.locator(".entry")).toHaveAttribute("href", "/vi/workflows/debug-reproduction/");
  await page.reload();
  await expect(page.locator(".applied-filters")).toContainText("Chủ đề: Debug và tái hiện lỗi");
  await expect(page.locator(".entry")).toHaveCount(1);
});
