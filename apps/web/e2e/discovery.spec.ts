import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { DiscoveryData } from "@watlas/search";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import Explore from "../src/components/Explore";
import { projectExploreWorkflow } from "../src/lib/explore";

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


// Test-only corpus injection into the existing static Explore page. This
// replaces the island's typed props *and* its SSR markup; no fixture workflow
// or new route may enter the production artifact. Astro's hydration protocol
// is checked against actual generated HTML rather than a separate demo app.
async function installLargeExplore(page: Page, count: number) {
  const { discovery } = JSON.parse(readFileSync(new URL("../../../generated/catalog.json", import.meta.url), "utf8")) as { discovery: DiscoveryData };
  const catalog = discovery.workflows;
  const workflows = Array.from({ length: count }, (_, i) => ({
    ...projectExploreWorkflow(catalog[i % catalog.length]),
    id: `synthetic-${i + 1}`,
    title: `Workflow kiểm thử ${i + 1}`,
    difficulty: i % 2 ? "advanced" : "beginner"
  }));
  function serialize(value: unknown): unknown {
    if (Array.isArray(value)) return [1, value.map(serialize)];
    if (value !== null && typeof value === "object") {
      return [0, Object.fromEntries(Object.entries(value).map(([key, item]) => [key, serialize(item)]))];
    }
    return [0, value];
  }
  // Astro's root props object omits the outer tuple.
  const props = JSON.stringify({ workflows: serialize(workflows), initialDomain: [0, ""] })
    .replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const ssr = renderToString(createElement(Explore, { workflows, initialDomain: "" }));
  await page.route(url => url.pathname === explore, async route => {
    const response = await route.fetch();
    const html = await response.text();
    const island = /(<astro-island[^>]*component-url="[^"]*Explore[^"]*"[^>]*>)[\s\S]*?(<!--astro:end--><\/astro-island>)/;
    expect(html).toMatch(island);
    const body = html.replace(island, (_match, opening, closing) =>
      opening.replace(/props="[^"]*"/, () => `props="${props}"`) + ssr + closing
    );
    // Reuse the original CSP; no inline executable script was altered.
    await route.fulfill({ response, body });
  });
  return workflows;
}

test("100-workflow Explore paginates, keeps filters and recovers deep links", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await installLargeExplore(page, 100);
  await page.goto(explore);
  const pagination = page.getByRole("navigation", { name: "Trang kết quả" });
  await expect(pagination).toContainText("Trang 1/4");
  await expect(page.locator(".result-count")).toHaveText("100 workflow");
  await expect(page.locator(".entry")).toHaveCount(30);
  await expect(pagination.getByRole("button", { name: "Trang trước" })).toBeDisabled();
  await pagination.getByRole("button", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/page=2$/);
  await expect(page.locator(".entry").first()).toHaveAttribute("href", "/vi/workflows/synthetic-31/");
  await expect(page.getByRole("heading", { name: "Workflow phù hợp" })).toBeFocused();
  await page.reload();
  await expect(pagination).toContainText("Trang 2/4");
  await page.goBack();
  await expect(pagination).toContainText("Trang 1/4");
  await page.goForward();
  await expect(pagination).toContainText("Trang 2/4");

  await page.locator(".advanced-filters summary").click();
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption("advanced");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(pagination).toContainText("Trang 1/2");
  await expect(page).toHaveURL(/difficulty=advanced$/);
  await expect(page.locator(".result-count")).toHaveText("50 workflow");
  await pagination.getByRole("button", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/difficulty=advanced&page=2$/);
  await expect(page.locator(".entry")).toHaveCount(20);
  await expect(pagination.getByRole("button", { name: "Trang sau" })).toBeDisabled();
  await page.reload();
  await expect(pagination).toContainText("Trang 2/2");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.goto(`${explore}?page=999`);
  await expect(pagination).toContainText("Trang 4/4");
  await expect(page.locator(".entry")).toHaveCount(10);
  await page.goto(`${explore}?page=0`);
  await expect(pagination).toContainText("Trang 1/4");
  expect(errors).toEqual([]);
});

test("300-workflow Explore has bounded hydrated results and all no-script links", async ({ page, browser, baseURL }) => {
  await installLargeExplore(page, 300);
  // A generic deep link with a domain facet must stay on its own SSR route
  // during pagination (no history rewrite to another static pathname).
  await page.goto(`${explore}?domain=ai`);
  const pagination = page.getByRole("navigation", { name: "Trang kết quả" });
  await expect(pagination).toContainText("Trang 1/4");
  const heading = await page.getByRole("heading", { level: 1 }).innerText();
  const title = await page.title();
  await pagination.getByRole("button", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/\/vi\/explore\/\?domain=ai&page=2$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  await expect(page).toHaveTitle(title);
  await page.reload();
  await expect(pagination).toContainText("Trang 2/4");
  await page.goto(`${explore}?page=10`);
  await expect(page.getByRole("navigation", { name: "Trang kết quả" })).toContainText("Trang 10/10");
  await expect(page.locator(".entry")).toHaveCount(30);
  await expect(page.locator(".entry").last()).toHaveAttribute("href", "/vi/workflows/synthetic-300/");
  const fallback = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await installLargeExplore(fallback, 300);
    await fallback.goto(explore);
    await expect(fallback.locator(".entry")).toHaveCount(300);
    await expect(fallback.locator(".entry").last()).toHaveAttribute("href", "/vi/workflows/synthetic-300/");
    await expect(fallback.getByRole("navigation", { name: "Trang kết quả" })).toHaveCount(0);
  } finally {
    await fallback.close();
  }
});

test("Explore island receives no ranking-only or detailed workflow metadata", async ({ page }) => {
  await page.goto(explore);
  const island = page.locator('astro-island[component-url*="Explore"]');
  const props = JSON.parse((await island.getAttribute("props")) ?? "{}");
  expect(props.workflows[1]).toHaveLength(30);
  const fields = props.workflows[1].map((workflow: [number, Record<string, unknown>]) => Object.keys(workflow[1]));
  for (const keys of fields) {
    expect(keys.sort()).toEqual(["difficulty", "domain", "estimatedMinutes", "id", "intents", "secondaryTopics", "summary", "title", "tools", "topic"]);
  }
});
