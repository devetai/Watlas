import { expect, test, type Page } from "@playwright/test";
import { packCatalog, parseCatalog } from "@watlas/search/catalog";
import { conditions, expectTheme, exploreCount, firstPage, homeSearch, homeSubmit, inDomain, library, mainNavigation, metadata, pageCount, pageSize, rowLinks, rows, titleOf, withTopic, violations } from "./library";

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
  const search = homeSearch(page);
  await expect(search).toBeVisible();
  expect(requests).toHaveLength(0);
  await search.fill("kiem thu");
  await homeSubmit(page).click();
  await expect(page.getByRole("region", { name: "Kết quả tìm kiếm" })).toBeVisible();
  const results = page.getByRole("region", { name: "Kết quả tìm kiếm" }).getByRole("link", { name: /Phát triển tính năng với AI Coding Agent/ });
  await expect(results.first()).toBeVisible();
  await expectSearchData(page, requests);
  const loaded = requests.length;
  await search.fill("kiểm thử");
  await homeSubmit(page).click();
  await expect(results.first()).toBeVisible();
  expect(requests).toHaveLength(loaded);
  await search.fill("zxqnone987654");
  await homeSubmit(page).click();
  await expect(page.getByRole("region", { name: "Kết quả tìm kiếm" })).toBeVisible();
  await expect(page.getByText(/Không tìm thấy/)).toBeVisible();
  await expect(results).toHaveCount(0);
});

test("Explore keyword and domain filters intersect and preserve URL across reload and history", async ({ page }) => {
  await page.goto(explore);
  await expect(rows(page)).toHaveCount(firstPage(total));
  const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
  await page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link", { name: /^Development/ }).click();
  await page.getByRole("combobox", { name: "Mục đích" }).selectOption("implement");
  await page.getByRole("combobox", { name: "Công cụ" }).selectOption("ai-coding-agent");
  await keyword.fill("kiem thu");
  await expect(page).toHaveURL("/vi/explore/development/?q=kiem+thu&intent=implement&tool=ai-coding-agent");
  await expect(rows(page)).toHaveCount(1);
  await expect(rowLinks(page).first()).toHaveAttribute("href", ai);
  await page.reload();
  await expect(keyword).toHaveValue("kiem thu");
  await expect(conditions(page)).toHaveText(["Từ khóa: “kiem thu”", "Mục đích: Triển khai", "Công cụ: AI Coding Agent"]);
  await expect(page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).locator("[aria-current]")).toContainText("Development");
  await expect(rows(page)).toHaveCount(1);
  await keyword.fill("technical blog");
  await expect(rows(page)).toHaveCount(0);
  await page.goBack();
  await expect(keyword).toHaveValue("kiem thu");
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(rows(page)).toHaveCount(firstPage(total));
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
    await page.getByRole("banner").getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/vi/explore/development/");
  await expect(rows(page)).toHaveCount(firstPage(inDevelopment));
  await expect(page.getByRole("rowheader").locator(`a[href="${ai}"]`)).toBeVisible();
  await page.goto("/vi/explore/content-creation/");
  await expect(rows(page)).toHaveCount(firstPage(inDomain("content-creation").length));
  await expect(page.getByRole("rowheader").locator(`a[href="${blog}"]`)).toBeVisible();
  await page.close();
});

test("all discovery routes fit 320px and theme stays available", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  for (const path of ["/", explore, "/vi/explore/development/", "/vi/collections/", "/vi/guides/", "/vi/my-workflows/", "/vi/about/"]) {
    await page.goto(path);
    await expectTheme(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`Explore has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [explore, "/en/explore/ai/", `${explore}?q=api&difficulty=intermediate`, `${explore}?difficulty=advanced&duration=up-to-30&topic=rag`]) {
        await page.goto(path);
        await expect(page.getByRole("search").getByRole("searchbox")).toBeEnabled();
        await expect(page.locator(".discovery-results")).not.toHaveAttribute("aria-busy", "true");
        if (width === 390) await page.getByRole("button", { name: /^(Bộ lọc|Filters)/ }).click();
        expect(await violations(page), `${path} ${width}`).toEqual([]);
      }
    }
  });
}

test("Explore holds text at 200% on a phone", async ({ page }) => {
  for (const [path, width] of [[explore, 320], ["/en/explore/", 320], ["/vi/explore/content-creation/", 390], [`${explore}?difficulty=advanced&q=api`, 390]] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(path);
    await expect(page.getByRole("rowheader").first()).toBeVisible();
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
  }
});

test("global search returns collection and guide, recovers from index failure", async ({ page }) => {
  let blocked = true;
  await page.route("**/vi/data/search/core.json", route => blocked ? route.fulfill({ status: 503, body: "unavailable" }) : route.continue());
  await page.goto("/");
  const search = homeSearch(page);
  const submit = homeSubmit(page);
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
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Khám phá Development");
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
  await expect(rows(page)).toHaveCount(1);
  await expect(rowLinks(page)).toHaveAttribute("href", ai);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === "kiem thu" && url.searchParams.get("tool") === "ai-coding-agent");
  await page.reload();
  for (const [name, value] of fields) await expect(page.getByRole("combobox", { name })).toHaveValue(value);
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("advanced");
  await expect(rows(page)).toHaveCount(0);
  await expect(page.getByText(/Không có workflow phù hợp/)).toBeVisible();
});

test("mobile Explore shows results before optional facets and keeps applied constraints visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(explore);
  const toggle = page.getByRole("button", { name: /^Bộ lọc/ });
  const difficulty = page.getByRole("combobox", { name: "Độ khó" });
  await expect(page.getByRole("searchbox", { name: "Từ khóa" })).toBeEnabled();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(difficulty).toBeHidden();
  await expect(exploreCount(page)).toBeInViewport();
  await expect(rowLinks(page).first()).toBeInViewport();
  expect((await toggle.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await difficulty.selectOption("intermediate");
  await expect(exploreCount(page)).toHaveText(/^\d+ workflow$/);
  await expect(toggle).toHaveText("Bộ lọc (1)");
  // The way on says what waits there, closes the filters and leads to it.
  await page.getByRole("button", { name: `Xem ${await exploreCount(page).innerText()}`, exact: true }).press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(difficulty).toBeHidden();
  await expect(exploreCount(page)).toBeFocused();
  await expect(conditions(page)).toHaveText("Độ khó: Trung cấp");
  await page.reload();
  await expect(toggle).toHaveText("Bộ lọc (1)");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(conditions(page)).toHaveText("Độ khó: Trung cấp");
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(conditions(page)).toHaveCount(0);
  await expect(rows(page)).toHaveCount(firstPage(total));
});

test("expanded taxonomy routes and URL filters help find new topics", async ({ page }) => {
  await page.goto("/");
  const fields = page.getByRole("region", { name: "Duyệt theo lĩnh vực" });
  await expect(fields.getByRole("heading", { name: "AI", exact: true }).getByRole("link")).toHaveAttribute("href", "/vi/explore/ai/");
  await expect(fields).toContainText(`${inAI} workflow`);
  await expect(fields).toContainText(`${inDevelopment} workflow`);
  await fields.getByRole("heading", { name: "Development", exact: true }).getByRole("link").click();
  await expect(rows(page)).toHaveCount(firstPage(inDevelopment));
  await page.getByRole("combobox", { name: "Chủ đề" }).selectOption("debugging");
  await expect(page).toHaveURL(/topic=debugging/);
  await expect(rows(page)).toHaveCount(withTopic("debugging").length);
  await expect(page.getByRole("rowheader").locator('a[href="/vi/workflows/debug-reproduction/"]')).toBeVisible();
  await page.reload();
  await expect(conditions(page)).toContainText("Chủ đề: Debug và tái hiện lỗi");
  await expect(rows(page)).toHaveCount(withTopic("debugging").length);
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
  const next = pagination.getByRole("link", { name: "Trang sau" });
  const previous = pagination.getByRole("link", { name: "Trang trước" });
  const at = (number: number, of: number) => expect(pagination.locator("[aria-current=page]")).toHaveAccessibleName(`Trang ${number}/${of}`);
  const filter = async (value: string) => {
    if (await page.getByRole("combobox", { name: "Độ khó" }).isHidden()) await page.getByRole("button", { name: /^Bộ lọc/ }).click();
    await page.getByRole("combobox", { name: "Độ khó" }).selectOption(value);
  };
  await expect(exploreCount(page)).toHaveText(`${total} workflow`);
  await expect(page.getByRole("rowheader").locator('a[href*="synthetic"]')).toHaveCount(0);
  await filter("advanced");
  await at(1, 2);
  await expect(page).toHaveURL(/\/vi\/explore\/\?difficulty=advanced$/);
  await expect(exploreCount(page)).toHaveText("50 workflow");
  await expect(rows(page)).toHaveCount(30);
  await expect(previous).toHaveCount(0);
  await next.click();
  await expect(page).toHaveURL(/difficulty=advanced&page=2$/);
  await expect(rows(page)).toHaveCount(20);
  await expect(rowLinks(page).first()).toHaveAttribute("href", "/vi/workflows/synthetic-62/");
  await expect(exploreCount(page)).toBeFocused();
  await expect(next).toHaveCount(0);
  expect((await previous.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.reload();
  await at(2, 2);
  await page.goBack();
  await at(1, 2);
  await page.goForward();
  await at(2, 2);

  // Changing a filter starts again on page one; history returns to page two,
  // and further back to the untouched static list.
  await filter("beginner");
  await expect(page).toHaveURL(/\?difficulty=beginner$/);
  await at(1, 2);
  await page.goBack();
  await at(2, 2);
  await expect(conditions(page)).toContainText("Độ khó: Nâng cao");
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await expect(exploreCount(page)).toHaveText(`${total} workflow`);
  await expect(rows(page)).toHaveCount(firstPage(total));
  await expect(page.getByRole("rowheader").locator('a[href*="synthetic"]')).toHaveCount(0);

  await page.goto(`${explore}?difficulty=advanced&page=999`);
  await at(2, 2);
  await expect(rows(page)).toHaveCount(20);
  await page.goto(`${explore}?difficulty=advanced&page=0`);
  await at(1, 2);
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
  const at = (number: number) => expect(pagination.locator("[aria-current=page]")).toHaveAccessibleName(`Trang ${number}/${pages}`);
  await at(1);
  await expect(exploreCount(page)).toHaveText(`${matching} workflow`);
  const heading = await page.getByRole("heading", { level: 1 }).innerText();
  const title = await page.title();
  await pagination.getByRole("link", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/\/vi\/explore\/\?domain=ai&page=2$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  await expect(page).toHaveTitle(title);
  await page.reload();
  await at(2);
  await page.goto(`${explore}?domain=ai&page=${pages}`);
  await at(pages);
  await expect(rows(page)).toHaveCount(matching - (pages - 1) * pageSize);
});

test("static browsing needs no data, pages the library and rejects unknown pages", async ({ page, browser, baseURL }) => {
  const requests = watchData(page);
  for (const query of ["", "?page=2", "?page=0", "?page=abc"]) {
    await page.goto(explore + query);
    await expect(page.getByRole("searchbox", { name: "Từ khóa" })).toBeEnabled();
    // A page link from Phase 11 moves to the static page, if the library has it.
    const moved = query === "?page=2" && pageCount(total) > 1;
    await expect(page).toHaveURL(url => url.pathname + url.search === (moved ? `${explore}page/2/` : explore + query));
    await expect(rows(page)).toHaveCount(moved ? firstPage(total - pageSize) : firstPage(total));
    await expect(exploreCount(page)).toHaveText(`${total} workflow`);
  }
  await page.goto("/vi/explore/development/");
  await expect(exploreCount(page)).toHaveText(`${inDevelopment} workflow`);
  expect(requests).toEqual([]);
  await page.getByRole("searchbox", { name: "Từ khóa" }).focus();
  await expect.poll(() => requests).toEqual(["/vi/data/catalog.json"]);
  await page.getByRole("searchbox", { name: "Từ khóa" }).fill("kiem thu");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=kiem\+thu$/);
  await expect(page.getByRole("rowheader").locator(`a[href="${ai}"]`)).toBeVisible();
  await expectSearchData(page, requests);

  expect((await page.goto("/vi/explore/page/99/"))?.status()).toBe(404);
  expect((await page.goto(`${explore}page/${pageCount(total) + 1}/`))?.status()).toBe(404);
  const fallback = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await fallback.goto(explore);
  await expect(rows(fallback)).toHaveCount(firstPage(total));
  await expect(fallback.getByRole("navigation", { name: "Trang kết quả" })).toHaveCount(pageCount(total) > 1 ? 1 : 0);
  if (pageCount(total) > 1) {
    const last = pageCount(total);
    await fallback.goto(`${explore}page/${last}/`);
    await expect(rows(fallback)).toHaveCount(total - (last - 1) * pageSize);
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
  const region = page.getByRole("region", { name: "Workflow phù hợp" });
  const alert = region.getByRole("alert");
  const retry = page.getByRole("button", { name: "Thử lại" });
  await expect(region.getByText("Đang tải kết quả…").first()).toBeVisible();
  await expect(region).toHaveAttribute("aria-busy", "true");
  await expect(exploreCount(page)).toHaveText("Workflow phù hợp");
  await expect(rows(page)).toHaveCount(0);
  release();
  await expect(alert).toContainText("xóa bộ lọc để tiếp tục duyệt");
  // No number stands where nothing could be counted.
  await expect(exploreCount(page)).toHaveText("Workflow phù hợp");
  await expect(rows(page)).toHaveCount(0);
  await retry.click();
  await expect(exploreCount(page)).toBeFocused();
  await expect.poll(() => requests).toBe(2);
  await expect(alert).toBeVisible();
  // Keyboard activation fires no pointer intent and focus stays outside the
  // form, so exactly one further request belongs to this retry.
  await retry.press("Enter");
  await expect(exploreCount(page)).toHaveText(/^[1-9]\d* workflow$/);
  await expect(rowLinks(page).first()).toBeVisible();
  expect(requests).toBe(3);

  await page.unroute("**/vi/data/catalog.json");
  await page.route("**/vi/data/catalog.json", route => route.fulfill({ status: 503, body: "unavailable" }));
  await page.reload();
  await expect(alert).toBeVisible();
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(alert).toHaveCount(0);
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await expect(rows(page)).toHaveCount(firstPage(total));
});

test("Explore island receives no workflow entries", async ({ page }) => {
  for (const [path, domain] of [[explore, ""], ["/vi/explore/ai/", "ai"]] as const) {
    await page.goto(path);
    const island = page.locator('astro-island[component-url*="Explore"]');
    const props = JSON.parse((await island.getAttribute("props")) ?? "{}");
    expect(props).toEqual({ locale: [0, "vi"], initialDomain: [0, domain], page: [0, 1], counts: [1, [total, inAI, inDevelopment, inDomain("content-creation").length].map(size => [0, size])] });
  }
});

test("a filtered page restored from the back/forward cache keeps focus on the visited entry", async ({ page }) => {
  await page.goto("/vi/explore/?difficulty=intermediate");
  // The static list is replaced once the filter applies.
  await expect(conditions(page)).toHaveText("Độ khó: Trung cấp");
  await expect(exploreCount(page)).toHaveText(/^\d+ workflow$/);
  const entry = rowLinks(page).nth(2);
  await entry.focus();
  await expect(entry).toBeFocused();
  // Chromium disables the cache while automated; send the event it would send.
  await page.evaluate(async () => {
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await expect(entry).toBeFocused();
});

test("words are searched while they are typed, as one step of the history", async ({ page }) => {
  await page.goto(explore);
  const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
  await expect(keyword).toBeEnabled();
  const before = await page.evaluate(() => history.length);
  await keyword.pressSequentially("kiem", { delay: 20 });
  await expect(page).toHaveURL(/\?q=kiem$/);
  await keyword.pressSequentially(" thu", { delay: 20 });
  await expect(page).toHaveURL(/\?q=kiem\+thu$/);
  await expect(conditions(page)).toHaveText("Từ khóa: “kiem thu”");
  await expect(keyword).toBeFocused();
  expect(await page.evaluate(() => history.length)).toBe(before + 1);
  await page.goBack();
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await expect(keyword).toHaveValue("");
  await expect(exploreCount(page)).toHaveText(`${total} workflow`);
});

test("a word under composition is not searched before it is complete", async ({ page }) => {
  await page.goto(explore);
  const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
  await expect(keyword).toBeEnabled();
  await keyword.focus();
  const session = await page.context().newCDPSession(page);
  await session.send("Input.imeSetComposition", { text: "kieem", selectionStart: 5, selectionEnd: 5 });
  await page.waitForTimeout(600);
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await session.send("Input.imeSetComposition", { text: "kiểm", selectionStart: 4, selectionEnd: 4 });
  await session.send("Input.insertText", { text: "kiểm" });
  await expect(page).toHaveURL(url => url.searchParams.get("q") === "kiểm");
});

test("a second page keeps the words until Enter, and then leaves its address", async ({ page }) => {
  await page.goto(`${explore}page/2/`);
  const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
  await keyword.fill("kiem thu");
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/page\/2\/$/);
  await expect(keyword).toBeFocused();
  await keyword.press("Enter");
  await expect(page).toHaveURL(/\/vi\/explore\/\?q=kiem\+thu$/);
  await expect(conditions(page)).toHaveText("Từ khóa: “kiem thu”");
});

test("columns sort the whole library, keep the focus and stand in the address", async ({ page }) => {
  await page.goto(explore);
  const head = page.getByRole("columnheader", { name: "Thời lượng" });
  const press = head.getByRole("button");
  const minutes = library.map(workflow => workflow.estimatedMinutes).sort((a, b) => a - b);
  const shown = async () => (await rows(page).locator('[data-col="minutes"]').allInnerTexts()).map(text => Number.parseInt(text, 10));
  await press.focus();
  await page.keyboard.press("Enter");
  await expect(head).toHaveAttribute("aria-sort", "ascending");
  await expect(press).toBeFocused();
  await expect(page).toHaveURL(/\?sort=minutes$/);
  expect(await shown()).toEqual(minutes.slice(0, pageSize));
  await page.keyboard.press("Enter");
  await expect(head).toHaveAttribute("aria-sort", "descending");
  expect(await shown()).toEqual(minutes.toReversed().slice(0, pageSize));
  // Page and filter keep the order, and a filter starts again on page one.
  await page.getByRole("navigation", { name: "Trang kết quả" }).getByRole("link", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/\?sort=-minutes&page=2$/);
  expect(await shown()).toEqual(minutes.toReversed().slice(pageSize, pageSize * 2));
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("advanced");
  await expect(page).toHaveURL(/\?difficulty=advanced&sort=-minutes$/);
  await page.reload();
  await expect(head).toHaveAttribute("aria-sort", "descending");
  await page.getByRole("button", { name: "Bỏ lọc Độ khó: Nâng cao" }).click();
  await press.click();
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await expect(rowLinks(page).first()).toHaveText(library[0]?.title ?? "");
  // The third press brings the built table back, whose heads are new. The focus stays on the column.
  await page.reload();
  await press.focus();
  for (const order of ["ascending", "descending", null]) {
    await page.keyboard.press("Enter");
    if (order) await expect(head).toHaveAttribute("aria-sort", order);
    else await expect(head).not.toHaveAttribute("aria-sort");
    await expect(press).toBeFocused();
  }
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
});

const news = (page: Page) => page.getByRole("region", { name: "Workflow phù hợp" }).getByRole("status").first();

test("another order and a filter with the same number are said", async ({ page }) => {
  await page.goto(explore);
  await expect(page.getByRole("combobox", { name: "Độ khó" })).toBeEnabled();
  await expect(news(page)).toHaveText("");
  await page.getByRole("columnheader", { name: "Thời lượng" }).getByRole("button").click();
  await expect(news(page)).toHaveText(`${total} workflow, Thời lượng, tăng dần`);
  await page.getByRole("columnheader", { name: "Thời lượng" }).getByRole("button").click();
  await expect(news(page)).toHaveText(`${total} workflow, Thời lượng, giảm dần`);
  await page.getByRole("columnheader", { name: "Thời lượng" }).getByRole("button").click();
  await expect(news(page)).toHaveText(`${total} workflow`);
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("advanced");
  await expect(news(page)).toHaveText(/^\d+ workflow, Độ khó: Nâng cao$/);
});

test("clearing the filters empties the search field", async ({ page }) => {
  await page.goto(`${explore}?q=api&difficulty=intermediate`);
  const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
  await expect(keyword).toHaveValue("api");
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
  await expect(keyword).toHaveValue("");
});

test.describe("words that are not searched yet", () => {
  // The pause after a letter never ends here.
  test.beforeEach(async ({ page }) => { await page.clock.install(); });
  const write = async (page: Page, path: string) => {
    await page.goto(path);
    const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
    await expect(keyword).toBeEnabled();
    // The list is drawn by timers as well: it has to stand before they stop.
    await expect(page.getByRole("link", { name: "Trang sau" })).toBeVisible();
    await page.clock.pauseAt(new Date(Date.now() + 3_600_000));
    await keyword.fill("api");
    expect(new URL(page.url()).searchParams.get("q")).toBeNull();
  };

  test("go along with a filter", async ({ page }) => {
    await write(page, explore);
    await page.getByRole("combobox", { name: "Độ khó" }).selectOption("intermediate");
    await expect(page).toHaveURL(/\?q=api&difficulty=intermediate$/);
  });
  test("go along to another field", async ({ page }) => {
    await write(page, explore);
    await page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link", { name: /^Development/ }).click();
    await expect(page).toHaveURL(/\/vi\/explore\/development\/\?q=api$/);
  });
  for (const [list, path] of [["built", explore], ["filtered", `${explore}?difficulty=intermediate`]] as const) {
    test(`come before another page of the ${list} list`, async ({ page }) => {
      await write(page, path);
      const next = page.getByRole("navigation", { name: "Trang kết quả" }).getByRole("link", { name: "Trang sau" });
      await expect(next).toBeVisible();
      await next.click();
      await expect(page).toHaveURL(url => url.pathname === explore && url.searchParams.get("q") === "api" && !url.searchParams.has("page"));
      await expect(page.getByRole("region", { name: "Workflow phù hợp" }).getByRole("heading", { level: 2 })).toBeFocused();
    });
  }
});

test("a page restored by the browser shows what its address says", async ({ page }) => {
  await page.goto(`${explore}?difficulty=advanced`);
  await expect(conditions(page)).toHaveText("Độ khó: Nâng cao");
  const keyword = page.getByRole("searchbox", { name: "Từ khóa" });
  // Words that led away from the page before they were searched.
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 3_600_000));
  await keyword.fill("api");
  await page.evaluate(() => { window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })); });
  await expect(keyword).toHaveValue("");
  await expect(conditions(page)).toHaveText("Độ khó: Nâng cao");
});

test("Escape closes the filters of a phone and returns to their button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(explore);
  const button = page.getByRole("button", { name: "Bộ lọc", exact: true });
  await button.click();
  const level = page.getByRole("combobox", { name: "Độ khó" });
  // Escape in an open list closes only that list.
  await level.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("option", { name: "Nâng cao" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(level).toBeVisible();
  await expect(level).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(level).toBeHidden();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();
});

test("a narrow list sorts with a list of choices", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(explore);
  await expect(page.getByRole("columnheader")).toHaveCount(0);
  const order = page.getByRole("combobox", { name: "Sắp xếp" });
  // Its words stay in one line on the smallest phone.
  await page.setViewportSize({ width: 320, height: 844 });
  expect((await order.boundingBox())?.height).toBeLessThan(46);
  await order.selectOption({ label: "Workflow, giảm dần" });
  await expect(page).toHaveURL(/\?sort=-title$/);
  const last = library.map(({ title }) => title).sort((a, b) => b.localeCompare(a, "vi"))[0] ?? "";
  await expect(rowLinks(page).first()).toHaveText(last);
});

test("the fields count what their link shows under the filters", async ({ page }) => {
  await page.goto(`${explore}?difficulty=advanced`);
  const link = page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link", { name: /^AI/ });
  await expect(link).toHaveAttribute("href", "/vi/explore/ai/?difficulty=advanced");
  await expect(link).toHaveText(/\d$/);
  const count = (await link.innerText()).match(/\d+$/)?.[0];
  expect(Number(count)).toBeLessThan(inAI);
  await link.click();
  await expect(exploreCount(page)).toHaveText(`${count} workflow`);
  // Another field drops the topic: a number there would be larger than the one of all fields.
  await page.goto(`${explore}?topic=rag&difficulty=advanced`);
  const fields = page.getByRole("navigation", { name: "Duyệt theo lĩnh vực" }).getByRole("link");
  const all = withTopic("rag").filter(({ id }) => metadata.workflows[id]?.difficulty === "advanced").length;
  await expect(fields).toHaveText([`Tất cả${all}`, /AI\d+$/, /Development$/, /Content Creation$/]);
  await expect(fields.nth(2)).toHaveAttribute("href", "/vi/explore/development/?difficulty=advanced");
});

test("when nothing fits, the page names the condition that is in the way", async ({ page }) => {
  await page.goto(`${explore}?difficulty=advanced&duration=up-to-30&topic=rag`);
  await expect(page.getByText("Không có workflow phù hợp với bộ lọc.")).toBeVisible();
  const way = page.getByRole("button", { name: "Thời lượng: Tối đa 30 phút", exact: true });
  const promised = (await way.locator("..").innerText()).match(/(\d+) workflow nếu bỏ:\s*Thời lượng/)?.[1];
  await way.click();
  await expect(exploreCount(page)).toHaveText(`${promised} workflow`);
  await expect(exploreCount(page)).toBeFocused();
  await expect(rows(page)).toHaveCount(Number(promised));
});

test("the condition whose loss brings most comes first", async ({ page }) => {
  // The order of the filters is another one: topic, difficulty, duration.
  const fits = { topic: (id: string) => withTopic("ai-data-work").some(workflow => workflow.id === id), difficulty: (id: string) => metadata.workflows[id]?.difficulty === "beginner", duration: (id: string) => (library.find(workflow => workflow.id === id)?.estimatedMinutes ?? 0) > 60 };
  const without = (name: keyof typeof fits) => library.filter(({ id }) => Object.entries(fits).every(([other, fit]) => other === name || fit(id))).length;
  const counts = (["topic", "difficulty", "duration"] as const).map(without).filter(count => count > 0);
  const best = counts.toSorted((a, b) => b - a);
  expect(counts).not.toEqual(best);
  await page.goto(`${explore}?difficulty=beginner&duration=over-60&topic=ai-data-work`);
  const said = await page.getByText("workflow nếu bỏ:").first().innerText();
  expect([...said.matchAll(/(\d+) workflow nếu bỏ/g)].map(match => Number(match[1]))).toEqual(best);
});

test("workflows are saved in the built list and under a filter, in step with other tabs", async ({ page, context }) => {
  const requests = watchData(page);
  await page.goto(explore);
  const save = (at: Page) => at.getByRole("button", { name: `Lưu: ${titleOf("ai-assisted-development")}`, exact: true });
  await expect(rows(page).getByRole("button")).toHaveCount(firstPage(total));
  await save(page).click();
  await expect(save(page)).toHaveAttribute("aria-pressed", "true");
  expect(requests).toEqual([]);
  const other = await context.newPage();
  await other.goto(`${explore}?q=ai+coding+agent`);
  await expect(save(other)).toHaveAttribute("aria-pressed", "true");
  await save(other).click();
  await expect(save(page)).toHaveAttribute("aria-pressed", "false");
  await page.evaluate(() => localStorage.setItem("watlas:bookmarks:v1", "{broken"));
  await page.reload();
  await expect(save(page)).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByRole("link", { name: "Quản lý danh sách đã lưu" })).toHaveAttribute("href", "/vi/my-workflows/");
});

test("a field introduces itself with facts of the library until a filter asks for results", async ({ page }) => {
  await page.goto("/vi/explore/ai/");
  const minutes = inDomain("ai").map(workflow => workflow.estimatedMinutes);
  await expect(page.getByText(`${inAI} workflow, mỗi workflow từ ${Math.min(...minutes)} phút đến ${Math.max(...minutes)} phút.`)).toBeVisible();
  const topics = page.getByRole("navigation", { name: "Chủ đề" }).getByRole("link");
  const topic = topics.first();
  const count = (await topic.locator("small").innerText()).replace(/\D/g, "");
  await expect(page.getByRole("region", { name: "Nên xem trước" }).getByRole("link")).not.toHaveCount(0);
  await expect(page.getByRole("region", { name: "Bộ sưu tập về lĩnh vực này" })).toBeVisible();
  await topic.click();
  await expect(page).toHaveURL(/\/vi\/explore\/ai\/\?topic=/);
  await expect(exploreCount(page)).toHaveText(`${count} workflow`);
  await expect(exploreCount(page)).toBeInViewport();
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("advanced");
  await expect(topics).toHaveCount(0);
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(page).toHaveURL(/\/vi\/explore\/$/);
});
