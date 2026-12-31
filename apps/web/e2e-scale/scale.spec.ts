import { expect, test, type Page } from "@playwright/test";
import { TAXONOMY } from "@watlas/search";
import { start } from "@watlas/workflow-core";
import { active } from "../e2e/desk";
import { baseline, baselineHrefs, definitions, neededShards, quantile, shardCount, workflows } from "./support";

const explore = "/vi/explore/";
const pageSize = 30;
// Loopback only: catches a broken client, not a slow network or device.
const latencyCeilingMs = 1500;
const href = ({ id }: { id: string }) => `/vi/workflows/${id}/`;
const list = (page: Page) => page.getByRole("region", { name: "Workflow phù hợp" });
const links = (page: Page) => list(page).getByRole("rowheader").getByRole("link");
const entries = (page: Page) => links(page).evaluateAll(links => links.map(link => link.getAttribute("href")));
const pagination = (page: Page) => page.getByRole("navigation", { name: "Trang kết quả" });

/** Names of the static data files requested so far, e.g. "search/core". */
function recordData(page: Page) {
  const names: string[] = [];
  page.on("request", request => {
    const name = /\/vi\/data\/(.+)\.json$/.exec(new URL(request.url()).pathname)?.[1];
    if (name) names.push(name);
  });
  return names;
}

test("the lab build is the large sharded one", () => {
  expect(workflows).toHaveLength(300);
  expect(shardCount).toBeGreaterThan(1);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const { path, expected } of [
    { path: explore, expected: workflows },
    ...TAXONOMY.domains.map(({ id }) => ({ path: `${explore}${id}/`, expected: workflows.filter(workflow => workflow.domain === id) })),
  ]) {
    test(`following "Trang sau" from ${path} visits every workflow exactly once`, async ({ page }) => {
      const visited: (string | null)[] = [];
      const pages = Math.ceil(expected.length / pageSize);
      await page.goto(path);
      for (let number = 1; ; number++) {
        await expect(page).toHaveURL(url => url.pathname === (number === 1 ? path : `${path}page/${number}/`));
        const found = await entries(page);
        expect(found.length).toBe(number < pages ? pageSize : expected.length - (pages - 1) * pageSize);
        visited.push(...found);
        if (number === pages) break;
        await pagination(page).getByRole("link", { name: "Trang sau" }).click();
      }
      await expect(pagination(page).getByRole("link", { name: "Trang sau" })).toHaveCount(0);
      // Same order as the catalog implies: nothing missing, nothing repeated.
      expect(visited).toEqual(expected.map(href));
      await pagination(page).getByRole("link", { name: "Trang trước" }).click();
      expect(await entries(page)).toEqual(expected.slice((pages - 2) * pageSize, (pages - 1) * pageSize).map(href));
    });
  }
});

test("Phase 11 ?page=N links and filters on a static page reach the right route", async ({ page }) => {
  const ai = workflows.filter(workflow => workflow.domain === "ai");
  const last = Math.ceil(workflows.length / pageSize);
  for (const [from, to, expected] of [
    [`${explore}?page=2`, `${explore}page/2/`, workflows.slice(pageSize, 2 * pageSize)],
    [`${explore}?page=999`, `${explore}page/${last}/`, workflows.slice((last - 1) * pageSize)],
    [`${explore}ai/?page=2`, `${explore}ai/page/2/`, ai.slice(pageSize, 2 * pageSize)],
    [`${explore}page/3/?domain=ai`, `${explore}?domain=ai`, ai.slice(0, pageSize)],
    [`${explore}ai/page/2/?difficulty=beginner`, `${explore}ai/?difficulty=beginner`,
      ai.filter(workflow => workflow.difficulty === "beginner").slice(0, pageSize)],
  ] as const) {
    await page.goto(from);
    await expect(page, from).toHaveURL(to);
    await expect.poll(() => entries(page), from).toEqual(expected.map(href));
  }
});

test("browsing Explore transfers no catalog or search data", async ({ page }) => {
  const data = recordData(page);
  await page.goto(explore);
  await expect(page.getByRole("searchbox", { name: "Từ khóa" })).toBeEnabled();
  await page.waitForLoadState("networkidle");
  await expect(links(page)).toHaveCount(pageSize);
  expect(data).toEqual([]);
});

const queries = [
  "kiểm thử", "kiem thu", "ĐẶC TẢ", "đánh giá", "prompt", "promt", "automaton", "code review", "AI Coding Agent",
  "viet bai", "cơ sở dữ liệu", "a", "review/code", "labcase", "kiem kiem thu", workflows[299].title, "notexistzzqx", "prompt notexistzzqx",
];

async function openSearch(page: Page) {
  // Time from the submit event to the first frame after the matching results
  // are in the DOM, measured in the page so protocol overhead is excluded.
  await page.addInitScript(() => {
    const lab = window as unknown as { searchLatency?: Promise<number> };
    document.addEventListener("submit", event => {
      const started = performance.now();
      const query = (event.target as HTMLFormElement).querySelector("input")?.value.trim();
      lab.searchLatency = new Promise(resolve => {
        const observer = new MutationObserver(() => {
          const region = document.querySelector('.home-results[aria-busy="false"]');
          if (!region?.querySelector("h2")?.textContent?.includes(`“${query}”`)) return;
          observer.disconnect();
          requestAnimationFrame(() => resolve(performance.now() - started));
        });
        observer.observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
      });
    }, true);
  });
  await page.goto("/");
  const input = page.getByRole("searchbox", { name: `Tìm trong ${workflows.length} workflow` });
  await expect(input).toBeVisible();
  return async (query: string) => {
    await input.fill(query);
    await input.press("Enter");
    return page.evaluate(() => (window as unknown as { searchLatency: Promise<number> }).searchLatency);
  };
}
async function found(page: Page) {
  const region = page.getByRole("region", { name: "Kết quả tìm kiếm" });
  const all = region.getByRole("button", { name: /^Xem cả/ });
  if (await all.count()) await all.click();
  return region.locator("li h3 a").evaluateAll(links => links.map(link => link.getAttribute("href")));
}

test("global search equals the Phase 11 index and loads only the shards it needs", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  expect(queries.filter(query => baseline(query).length === 0)).toEqual(["notexistzzqx", "prompt notexistzzqx"]);
  const cold: number[] = [];
  for (const query of queries) {
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    const data = recordData(page);
    const search = await openSearch(page);
    expect(data, "no search data before intent").toEqual([]);
    cold.push(await search(query));
    expect(await found(page), query).toEqual(baselineHrefs(query));
    expect([...data].sort(), query).toEqual(["catalog", "search/core", ...neededShards(query)].sort());
    await context.close();
  }

  const page = await browser.newPage({ baseURL });
  const data = recordData(page);
  const search = await openSearch(page);
  for (const query of queries) await search(query);
  const loaded = [...data].sort();
  expect(loaded).toEqual([...new Set(["catalog", "search/core", ...queries.flatMap(neededShards)])].sort());
  const warm: number[] = [];
  for (const query of queries) {
    warm.push(await search(query));
    expect(await found(page), query).toEqual(baselineHrefs(query));
  }
  expect([...data].sort(), "warm searches use memory").toEqual(loaded);
  await page.close();

  console.log(JSON.stringify({ label: "search latency, submit to rendered results, loopback", workflows: workflows.length, queries: queries.length,
    coldMs: { p50: quantile(cold, 0.5), p95: quantile(cold, 0.95) }, warmMs: { p50: quantile(warm, 0.5), p95: quantile(warm, 0.95) } }));
  expect(Math.max(...cold, ...warm)).toBeLessThan(latencyCeilingMs);
});

test("a blocked shard is an error without results, and retry recovers", async ({ page }) => {
  const query = "kiem thu";
  const needed = neededShards(query);
  expect(needed.length).toBeGreaterThan(1);
  let blocked = true;
  await page.route(`**/vi/data/${needed[needed.length - 1]}.json`, route => blocked ? route.abort() : route.continue());
  await page.goto("/");
  const input = page.getByRole("searchbox", { name: `Tìm trong ${workflows.length} workflow` });
  await input.fill(query);
  await input.press("Enter");
  const region = page.getByRole("region", { name: "Kết quả tìm kiếm" });
  await expect(region.getByRole("alert")).toBeVisible();
  await expect(region.locator("ol")).toHaveCount(0);
  await expect(region.getByRole("heading", { level: 2 })).toHaveText("Kết quả tìm kiếm");
  blocked = false;
  await region.getByRole("button", { name: "Thử lại" }).click();
  await expect(region.locator("ol")).toBeVisible();
  expect(await found(page)).toEqual(baselineHrefs(query));
});

test("filters, pagination, reload and history agree at 300 workflows", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const count = (id: string) => workflows.filter(workflow => workflow.difficulty === id).length;
  const [difficulty] = [...TAXONOMY.difficulties].sort((a, b) => count(b.id) - count(a.id));
  const expected = workflows.filter(workflow => workflow.difficulty === difficulty.id).map(href);
  expect(expected.length).toBeGreaterThan(2 * pageSize);
  const pages = Math.ceil(expected.length / pageSize);
  const expectPage = async (number: number) => {
    await expect(pagination(page).locator("[aria-current=page]")).toHaveAccessibleName(`Trang ${number}/${pages}`);
    expect(await entries(page)).toEqual(expected.slice((number - 1) * pageSize, number * pageSize));
  };
  const next = pagination(page).getByRole("link", { name: "Trang sau" });

  await page.goto(explore);
  await page.getByRole("combobox", { name: "Độ khó" }).selectOption(difficulty.id);
  await expect(list(page).getByRole("heading", { level: 2 })).toHaveText(`${expected.length} workflow`);
  await expectPage(1);
  await next.click();
  await expect(page).toHaveURL(new RegExp(`difficulty=${difficulty.id}&page=2$`));
  await expectPage(2);
  await page.reload();
  await expectPage(2);
  await page.goBack();
  await expectPage(1);
  await page.goForward();
  await expectPage(2);
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(page).toHaveURL(new RegExp(`${explore}$`));
  await expect(pagination(page).locator("[aria-current=page]")).toHaveAccessibleName(`Trang 1/${workflows.length / pageSize}`);
  expect(await entries(page)).toEqual(workflows.slice(0, pageSize).map(href));

  // A keyword deep link keeps relevance order.
  const ranked = baseline("kiem thu").filter(result => result.kind === "workflow").map(result => result.href);
  await page.goto(`${explore}?q=kiem+thu`);
  await expect(list(page).getByRole("heading", { level: 2 })).toHaveText(`${ranked.length} workflow`);
  expect(await entries(page)).toEqual(ranked.slice(0, pageSize));
  expect(errors).toEqual([]);
});

test("the dashboard requests execution data only for saved sessions", async ({ page }) => {
  const data = recordData(page);
  await page.goto("/vi/my-workflows/");
  await expect(page.getByRole("heading", { name: "Chưa có gì ở đây" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(data, "a visitor without progress").toEqual([]);

  const chosen = [definitions[0], definitions[150], definitions[299]];
  await page.evaluate(sessions => {
    for (const session of sessions) localStorage.setItem(`watlas:session:v1:${session.workflowId}`, JSON.stringify(session));
  }, chosen.map(start));
  await page.reload();
  await expect(active(page)).toHaveCount(3);
  await page.waitForLoadState("networkidle");
  const links = await active(page).getByRole("link").evaluateAll(items => items.map(item => item.getAttribute("href")));
  expect(links.sort()).toEqual(chosen.map(href).sort());
  // Graphs never in bulk.
  expect(data.filter(name => name.startsWith("execution/")).sort()).toEqual(chosen.map(({ id }) => `execution/${id}`).sort());
  expect(data.filter(name => name.startsWith("search/"))).toEqual([]);
});

test("a reader with 300 workflows under way and saved gets the page in parts", async ({ page }) => {
  await page.addInitScript(sessions => {
    for (const session of sessions) localStorage.setItem(`watlas:session:v1:${session.workflowId}`, JSON.stringify(session));
    localStorage.setItem("watlas:bookmarks:v1", JSON.stringify({ storageVersion: 1, workflowIds: sessions.map(({ workflowId }) => workflowId) }));
  }, definitions.map(start));
  let open = 0;
  let most = 0;
  const graph = (url: string) => url.includes("/data/execution/");
  page.on("request", request => { if (graph(request.url())) most = Math.max(most, ++open); });
  page.on("requestfinished", request => { if (graph(request.url())) open--; });
  await page.goto("/vi/my-workflows/");
  // The first of them can be continued before the others have loaded.
  await expect(page.locator(".desk-first").getByRole("link", { name: /^Tiếp tục từ đây/ })).toBeVisible();
  await expect(page.getByText("Đang tải dữ liệu để đọc tiến độ")).toHaveCount(0, { timeout: 30_000 });
  expect(most).toBeLessThanOrEqual(6);
  await expect(active(page)).toHaveCount(11);
  await expect(page.getByRole("region", { name: "Đã lưu" }).getByRole("listitem")).toHaveCount(12);
  expect(await page.evaluate(() => document.querySelectorAll("*").length)).toBeLessThan(1500);
});
