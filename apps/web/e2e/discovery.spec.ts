import { expect, test, type Page } from "@playwright/test";
import { packCatalog, parseCatalog } from "@watlas/search/catalog";
import { firstPage, inDomain, library, pageCount, pageSize, titleOf, withTopic } from "./library";

const blogTitle = titleOf("technical-blog");

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const explore = "/vi/explore/";
const total = library.length;
const inAI = inDomain("ai").length;
const inDevelopment = inDomain("development").length;

const searchData = ["/vi/data/catalog.json", "/vi/data/search/core.json"];

function watchData(page: Page) {
  const requests: string[] = [];
  page.on("request", request => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/vi/data/")) requests.push(pathname);
  });
  return requests;
}

// The catalog and term list, then only the posting shards the query needs.
async function expectSearchData(page: Page, requests: string[]) {
  const { bounds } = await (await page.request.get("/vi/data/search/core.json")).json() as { bounds: string[] };
  expect(new Set(requests).size).toBe(requests.length);
  expect(requests).toEqual(expect.arrayContaining(searchData));
  const shards = requests.filter(path => !searchData.includes(path));
  for (const path of shards) expect(path).toMatch(/^\/vi\/data\/search\/terms-\d+\.json$/);
  expect(shards.length).toBeLessThan(Math.max(1, bounds.length));
}

test("global search lazy-loads index, matches VI without accents and navigates", async ({ page }) => {
  const requests = watchData(page);
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Tìm kiếm toàn bộ Watlas" });
  await expect(search).toBeVisible();
  expect(requests).toHaveLength(0);
  await search.fill("kiem thu");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Kết quả tìm kiếm" })).toBeVisible();
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" }).getByRole("link", { name: /Phát triển tính năng với AI Coding Agent/ });
  await expect(results.first()).toBeVisible();
  await expectSearchData(page, requests);
  const loaded = requests.length;
  await search.fill("kiểm thử");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(results.first()).toBeVisible();
  expect(requests).toHaveLength(loaded);
  await search.fill("zxqnone987654");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Kết quả tìm kiếm" })).toBeVisible();
  await expect(page.getByText(/Không tìm thấy/)).toBeVisible();
  await expect(results).toHaveCount(0);
});

test("Explore keyword and domain filters intersect and preserve URL across reload and history", async ({ page }) => {
  await page.goto(explore);
  await expect(page.locator(".entry")).toHaveCount(firstPage(total));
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
  await expect(page.locator(".entry")).toHaveCount(firstPage(total));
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
  await expect(page.locator(".entry")).toHaveCount(firstPage(inDevelopment));
  await expect(page.locator(`.entry[href="${ai}"]`)).toBeVisible();
  await page.goto("/vi/explore/content-creation/");
  await expect(page.locator(".entry")).toHaveCount(firstPage(inDomain("content-creation").length));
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
  await page.route("**/vi/data/search/core.json", route => blocked ? route.fulfill({ status: 503, body: "unavailable" }) : route.continue());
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
  await expect(results.getByRole("link", { name: /Làm nội dung kỹ thuật từ ý tưởng/ })).toHaveAttribute("href", "/vi/collections/tech-creator-toolkit/");
  await results.getByRole("link", { name: /Làm nội dung kỹ thuật từ ý tưởng/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Làm nội dung kỹ thuật từ ý tưởng");
  await expect(page.getByRole("link", { name: blogTitle })).toHaveAttribute("href", blog);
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
  await expect(page.locator(".entry")).toHaveCount(firstPage(total));
});

test("expanded taxonomy routes and URL filters help find new topics", async ({ page }) => {
  await page.goto("/");
  const domain = page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" });
  await expect(domain.getByRole("link", { name: `AI (${inAI})`, exact: true })).toHaveAttribute("href", "/vi/explore/ai/");
  await domain.getByRole("link", { name: `Development (${inDevelopment})`, exact: true }).click();
  await expect(page.locator(".entry")).toHaveCount(firstPage(inDevelopment));
  await page.locator(".advanced-filters summary").click();
  await page.getByRole("combobox", { name: "Chủ đề" }).selectOption("debugging");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(page).toHaveURL(/topic=debugging/);
  await expect(page.locator(".entry")).toHaveCount(withTopic("debugging").length);
  await expect(page.locator('.entry[href="/vi/workflows/debug-reproduction/"]')).toBeVisible();
  await page.reload();
  await expect(page.locator(".applied-filters")).toContainText("Chủ đề: Debug và tái hiện lỗi");
  await expect(page.locator(".entry")).toHaveCount(withTopic("debugging").length);
});


// Test-only enlarged catalog response. Filtered results come from this file
// alone; large static pages are verified on a real isolated 300-workflow build,
// so no fixture workflow or route may enter the production artifact.
async function enlargeCatalog(page: Page, count: number) {
  await page.route("**/vi/data/catalog.json", async route => {
    const response = await route.fetch();
    const catalog = parseCatalog(await response.json());
    const workflows = Array.from({ length: count }, (_, i) => ({
      ...catalog.workflows[i % catalog.workflows.length],
      id: `synthetic-${i + 1}`,
      title: `Workflow kiểm thử ${i + 1}`,
      difficulty: i % 2 ? "advanced" : "beginner"
    }));
    await route.fulfill({ response, json: packCatalog({ ...catalog, workflows }) });
  });
}

test("filtered Explore paginates 50 of 100 results, keeps history and recovers deep links", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await enlargeCatalog(page, 100);
  await page.goto(explore);
  const pagination = page.getByRole("navigation", { name: "Trang kết quả" });
  const next = pagination.getByRole("button", { name: "Trang sau" });
  const previous = pagination.getByRole("button", { name: "Trang trước" });
  const heading = page.getByRole("heading", { name: "Workflow phù hợp" });
  await expect(page.locator(".result-count")).toHaveText(`${total} workflow`);
  await expect(page.locator('.entry[href*="synthetic"]')).toHaveCount(0);
  await page.locator(".advanced-filters summary").click();
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("advanced");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(pagination).toContainText("Trang 1/2");
  await expect(page).toHaveURL(/\/vi\/explore\/\?difficulty=advanced$/);
  await expect(page.locator(".result-count")).toHaveText("50 workflow");
  await expect(page.locator(".entry")).toHaveCount(30);
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(page).toHaveURL(/difficulty=advanced&page=2$/);
  await expect(page.locator(".entry")).toHaveCount(20);
  await expect(page.locator(".entry").first()).toHaveAttribute("href", "/vi/workflows/synthetic-62/");
  await expect(heading).toBeFocused();
  await expect(next).toBeDisabled();
  expect((await previous.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.reload();
  await expect(pagination).toContainText("Trang 2/2");
  await page.goBack();
  await expect(pagination).toContainText("Trang 1/2");
  await page.goForward();
  await expect(pagination).toContainText("Trang 2/2");

  // Changing a filter starts again on page one; history returns to page two,
  // and further back to the untouched static list.
  await page.locator(".advanced-filters summary").click();
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("beginner");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(page).toHaveURL(/\?difficulty=beginner$/);
  await expect(pagination).toContainText("Trang 1/2");
  await page.goBack();
  await expect(pagination).toContainText("Trang 2/2");
  await expect(page.locator(".applied-filters")).toContainText("Độ khó: Nâng cao");
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await expect(page.locator(".result-count")).toHaveText(`${total} workflow`);
  await expect(page.locator(".entry")).toHaveCount(firstPage(total));
  await expect(page.locator('.entry[href*="synthetic"]')).toHaveCount(0);

  await page.goto(`${explore}?difficulty=advanced&page=999`);
  await expect(pagination).toContainText("Trang 2/2");
  await expect(page.locator(".entry")).toHaveCount(20);
  await page.goto(`${explore}?difficulty=advanced&page=0`);
  await expect(pagination).toContainText("Trang 1/2");
  expect(errors).toEqual([]);
});

test("a generic domain filter pages a third of 300 results without leaving its static route", async ({ page }) => {
  await enlargeCatalog(page, 300);
  // The response repeats the published library in catalog order.
  const domains = library.map(workflow => workflow.domain);
  const matching = Array.from({ length: 300 }, (_, i) => domains[i % domains.length]).filter(domain => domain === "ai").length;
  const pages = pageCount(matching);
  expect(pages).toBeGreaterThan(2);
  // Paging must not rewrite history to another static pathname.
  await page.goto(`${explore}?domain=ai`);
  const pagination = page.getByRole("navigation", { name: "Trang kết quả" });
  await expect(pagination).toContainText(`Trang 1/${pages}`);
  await expect(page.locator(".result-count")).toHaveText(`${matching} workflow`);
  const heading = await page.getByRole("heading", { level: 1 }).innerText();
  const title = await page.title();
  await pagination.getByRole("button", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/\/vi\/explore\/\?domain=ai&page=2$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  await expect(page).toHaveTitle(title);
  await page.reload();
  await expect(pagination).toContainText(`Trang 2/${pages}`);
  await page.goto(`${explore}?domain=ai&page=${pages}`);
  await expect(pagination).toContainText(`Trang ${pages}/${pages}`);
  await expect(page.locator(".entry")).toHaveCount(matching - (pages - 1) * pageSize);
});

test("static browsing needs no data, pages the library and rejects unknown pages", async ({ page, browser, baseURL }) => {
  const requests = watchData(page);
  for (const query of ["", "?page=2", "?page=0", "?page=abc"]) {
    await page.goto(explore + query);
    await expect(page.getByRole("button", { name: "Áp dụng bộ lọc" })).toBeEnabled();
    // A page link from Phase 11 moves to the static page, if the library has it.
    const moved = query === "?page=2" && pageCount(total) > 1;
    await expect(page).toHaveURL(url => url.pathname + url.search === (moved ? `${explore}page/2/` : explore + query));
    await expect(page.locator(".entry")).toHaveCount(moved ? firstPage(total - pageSize) : firstPage(total));
    await expect(page.locator(".result-count")).toHaveText(`${total} workflow`);
  }
  await page.goto("/vi/explore/development/");
  await expect(page.locator(".result-count")).toHaveText(`${inDevelopment} workflow`);
  expect(requests).toEqual([]);
  await page.getByRole("searchbox", { name: "Từ khóa" }).focus();
  await expect.poll(() => requests).toEqual(["/vi/data/catalog.json"]);
  await page.getByRole("searchbox", { name: "Từ khóa" }).fill("kiem thu");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=kiem\+thu$/);
  await expect(page.locator(`.entry[href="${ai}"]`)).toBeVisible();
  await expectSearchData(page, requests);

  expect((await page.goto("/vi/explore/page/99/"))?.status()).toBe(404);
  expect((await page.goto(`${explore}page/${pageCount(total) + 1}/`))?.status()).toBe(404);
  const fallback = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await fallback.goto(explore);
  await expect(fallback.locator(".entry")).toHaveCount(firstPage(total));
  await expect(fallback.getByRole("navigation", { name: "Trang kết quả" })).toHaveCount(pageCount(total) > 1 ? 1 : 0);
  if (pageCount(total) > 1) {
    const last = pageCount(total);
    await fallback.goto(`${explore}page/${last}/`);
    await expect(fallback.locator(".entry")).toHaveCount(total - (last - 1) * pageSize);
  }
  await fallback.close();
});

test("filters show loading, then an error with retry; clearing them returns to static browsing", async ({ page }) => {
  let requests = 0;
  let release = () => {};
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/vi/data/catalog.json", async route => {
    requests++;
    if (requests > 2) return route.continue();
    if (requests === 1) await held;
    return route.fulfill({ status: 503, body: "unavailable" });
  });
  await page.goto(`${explore}?difficulty=advanced`);
  const alert = page.locator(".explore-results").getByRole("alert");
  const retry = page.getByRole("button", { name: "Thử lại" });
  await expect(page.locator(".result-count")).toHaveText("Đang tải kết quả…");
  await expect(page.locator(".explore-results")).toHaveAttribute("aria-busy", "true");
  await expect(page.locator(".entry")).toHaveCount(0);
  release();
  await expect(alert).toContainText("xóa bộ lọc để tiếp tục duyệt");
  await expect(page.locator(".result-count")).toHaveCount(0);
  await expect(page.locator(".entry")).toHaveCount(0);
  await retry.click();
  await expect(page.getByRole("heading", { name: "Workflow phù hợp" })).toBeFocused();
  await expect.poll(() => requests).toBe(2);
  await expect(alert).toBeVisible();
  // Keyboard activation fires no pointer intent and focus stays outside the
  // form, so exactly one further request belongs to this retry.
  await retry.press("Enter");
  await expect(page.locator(".result-count")).toHaveText(/^[1-9]\d* workflow$/);
  await expect(page.locator(".entry").first()).toBeVisible();
  expect(requests).toBe(3);

  await page.unroute("**/vi/data/catalog.json");
  await page.route("**/vi/data/catalog.json", route => route.fulfill({ status: 503, body: "unavailable" }));
  await page.reload();
  await expect(alert).toBeVisible();
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(alert).toHaveCount(0);
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await expect(page.locator(".entry")).toHaveCount(firstPage(total));
});

test("Explore island receives no workflow entries", async ({ page }) => {
  for (const [path, domain, count] of [[explore, "", total], ["/vi/explore/ai/", "ai", inAI]] as const) {
    await page.goto(path);
    const island = page.locator('astro-island[component-url*="Explore"]');
    const props = JSON.parse((await island.getAttribute("props")) ?? "{}");
    expect(props).toEqual({ locale: [0, "vi"], initialDomain: [0, domain], page: [0, 1], total: [0, count] });
  }
});

test("a filtered page restored from the back/forward cache keeps focus on the visited entry", async ({ page }) => {
  await page.goto("/vi/explore/?difficulty=intermediate");
  // The static list is replaced once the filter applies.
  await expect(page.locator(".applied-filters")).toHaveText("Độ khó: Trung cấp");
  await expect(page.locator(".result-count")).toHaveText(/^\d+ workflow$/);
  const entry = page.locator(".entry").nth(2);
  await entry.focus();
  await expect(entry).toBeFocused();
  // Chromium disables the cache while automated; send the event it would send.
  await page.evaluate(async () => {
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await expect(entry).toBeFocused();
});
