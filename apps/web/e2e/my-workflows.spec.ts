import { expect, test, type Page } from "@playwright/test";
import { start, transition, nodeOf, type Session } from "@watlas/workflow-core";
import { active, answer, lead, region } from "./desk";
import { library, titleOf, violations } from "./library";

const my = "/vi/my-workflows/";
const key = (id: string) => `watlas:session:v1:${id}`;
const bookmarks = "watlas:bookmarks:v1";
const list = (ids: string[]) => JSON.stringify({ storageVersion: 1, workflowIds: ids });
const saved = (page: Page) => region(page, "Đã lưu");

/** A real session: the engine makes every step of it. */
function walk(id: string, steps: number): Session {
  const workflow = library.find(item => item.id === id);
  if (!workflow) throw new Error(`Unknown workflow: ${id}`);
  let session = start(workflow);
  for (let step = 0; step < steps && session.status !== "completed"; step++) {
    const node = nodeOf(workflow, session.activeNodeId);
    if (node.type === "decision") {
      session = transition(workflow, session, { type: "choose", nodeId: node.id, optionId: node.options?.[0]?.id ?? "" });
      continue;
    }
    for (const item of node.checklist ?? []) session = transition(workflow, session, { type: "toggle", nodeId: node.id, itemId: item.id, checked: true });
    if (node.type === "checkpoint") session = transition(workflow, session, { type: "confirm", nodeId: node.id, checked: true });
    session = transition(workflow, session, { type: "complete", nodeId: node.id });
  }
  return session;
}
type Store = Record<string, string>;
const progress = (steps: Record<string, number>): Store => Object.fromEntries(Object.entries(steps).map(([id, count]) => [key(id), JSON.stringify(walk(id, count))]));
const visited = (ids: string[]): Store => ({ "watlas:recent:v1": JSON.stringify({ storageVersion: 1, workflowIds: ids }) });
/** Puts entries in the storage before the first script of the page, once. */
const fill = (page: Page, store: Store) => page.addInitScript(entries => {
  if (sessionStorage.getItem("filled")) return;
  sessionStorage.setItem("filled", "1");
  for (const [name, value] of Object.entries(entries)) localStorage.setItem(name, value);
}, store);

const mixed: Store = {
  ...progress({ "debug-reproduction": 2, "prompt-improvement": 2, "technical-blog": 99 }),
  ...visited(["debug-reproduction", "prompt-improvement"]),
  [bookmarks]: list(["slow-sql-query", "debug-reproduction", "technical-blog"]),
};
const states: Record<string, Store> = {
  empty: {},
  mixed,
  damaged: { ...mixed, [key("rag-design")]: '{"storageVersion":1,', [key("old-workflow")]: "{}", [bookmarks]: "[1,2" },
};

for (const colorScheme of ["light", "dark"] as const) for (const [state, store] of Object.entries(states)) {
  test(`axe finds nothing and nothing overflows: ${state}, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await fill(page, store);
    for (const [path, width] of [[my, 1440], [my, 390], ["/en/my-workflows/", 320], [my, 768]] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await expect(page.locator(".desk-reading")).toHaveCount(0);
      if (state !== "empty") await expect(page.locator(".desk-route svg").first()).toBeAttached();
      expect(await violations(page), `${path} ${width}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} ${width}`).toBe(width);
    }
  });
}

test("the workflow of the last visit stands first, with the step where the reader is", async ({ page }) => {
  await fill(page, { ...mixed, ...visited(["prompt-improvement", "debug-reproduction"]) });
  await page.goto(my);
  const session = walk("prompt-improvement", 2);
  const step = library.find(({ id }) => id === "prompt-improvement")?.nodes.find(({ id }) => id === session.activeNodeId)?.label ?? "?";
  await expect(lead(page).getByRole("heading", { level: 2 })).toHaveText(titleOf("prompt-improvement"));
  await expect(lead(page)).toContainText(`Đang ở bước ${step}`);
  await expect(lead(page)).toContainText("Chọn một nhánh để đi tiếp");
  // It is not told twice.
  await expect(region(page, "Đang thực hiện").getByRole("heading", { level: 3 })).toHaveText([titleOf("debug-reproduction")]);
  await lead(page).getByRole("link", { name: /^Tiếp tục từ đây/ }).click();
  await expect(page.locator(".workspace-step h2").first()).toHaveText(step);
});

test("names of steps have the language of the page, or that of the workflow", async ({ page }) => {
  await fill(page, { ...progress({ "technical-blog": 1, "article-performance-review": 1 }), ...visited(["technical-blog"]) });
  await page.goto("/en/my-workflows/");
  await expect(lead(page)).toContainText("You are at");
  await expect(lead(page).locator("em")).not.toHaveAttribute("lang", /./);
  await expect(lead(page).locator("em")).not.toHaveText(library.find(({ id }) => id === "technical-blog")?.nodes[2]?.label ?? "");
  await expect(region(page, "In progress").locator("em")).toHaveAttribute("lang", "vi");
});

test("names that are missing or do not fit the graph leave the count and the way back", async ({ page }) => {
  await fill(page, mixed);
  await page.route("**/vi/data/execution/debug-reproduction.json", async route => {
    const body = await (await route.fetch()).json();
    await route.fulfill({ json: { ...body, names: { vi: ["Một"] } } });
  });
  await page.goto(my);
  await expect(lead(page)).toContainText("2/5 bước");
  await expect(lead(page)).not.toContainText("Đang ở bước");
  await expect(lead(page).getByRole("link", { name: /^Tiếp tục từ đây/ })).toBeVisible();
});

test("drawings that do not load leave the page usable", async ({ page }) => {
  await fill(page, mixed);
  await page.route(/drawings\.[^/]+\.js$/, route => route.abort());
  await page.goto(my);
  await expect(lead(page)).toContainText("2/5 bước");
  await expect(active(page)).toHaveCount(2);
  await expect(page.locator(".desk-route svg")).toHaveCount(0);
});

test("a page whose main script does not load says so and touches nothing", async ({ page }) => {
  await fill(page, mixed);
  // The loader asks a second time under an address of its own.
  await page.route(/MyWorkflows\.[^/]+\.js/, route => route.abort());
  await page.goto(my);
  await expect(page.locator("#load-error")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Khám phá workflow" })).toBeVisible();
  expect(await page.evaluate(name => localStorage.getItem(name), bookmarks)).toBe(mixed[bookmarks]);
});

test("progress that changed in another tab after the question is not deleted", async ({ page, context }) => {
  await fill(page, mixed);
  await page.goto(my);
  await lead(page).getByRole("button", { name: /^Xóa tiến độ/ }).click();
  const other = await context.newPage();
  await other.goto("/vi/about/");
  const newer = JSON.stringify(walk("debug-reproduction", 99));
  await other.evaluate(([name, value]) => localStorage.setItem(name, value), [key("debug-reproduction"), newer] as const);
  await answer(page, true);
  await expect(page.locator(".toasts")).toContainText("nên chưa xóa gì");
  expect(await page.evaluate(name => localStorage.getItem(name), key("debug-reproduction"))).toBe(newer);
});

test("the focus stays in the page when another tab removes what the question was about", async ({ page, context }) => {
  await fill(page, mixed);
  await page.goto(my);
  await lead(page).getByRole("button", { name: /^Xóa tiến độ/ }).click();
  const other = await context.newPage();
  await other.goto("/vi/about/");
  await other.evaluate(name => localStorage.removeItem(name), key("debug-reproduction"));
  await expect(page.locator(".desk-first h2")).toHaveText(titleOf("prompt-improvement"));
  await answer(page, false);
  await expect(lead(page)).toBeFocused();
  await other.evaluate(name => localStorage.removeItem(name), key("prompt-improvement"));
  await expect(page.getByRole("heading", { name: "Đang thực hiện", exact: true })).toBeFocused();
});

test("a deletion that fails is told where the reader is", async ({ page }) => {
  await fill(page, mixed);
  await page.addInitScript(() => { Storage.prototype.removeItem = () => { throw new Error("blocked"); }; });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(my);
  await region(page, "Đã hoàn thành").getByRole("button", { name: /^Xóa tiến độ/ }).click();
  await answer(page, true);
  await expect(page.locator(".toasts").getByText("Không thể xóa tiến độ")).toBeInViewport();
  await expect(region(page, "Đã hoàn thành").getByRole("listitem")).toHaveCount(1);
});

test("data that does not load the first time is announced", async ({ page }) => {
  await fill(page, mixed);
  await page.route("**/vi/data/execution/*.json", route => route.abort());
  await page.goto(my);
  await expect(page.getByRole("status").filter({ hasText: "Chưa tải được dữ liệu workflow" })).toHaveCount(1);
});

test("removing a bookmark keeps the progress, and can be taken back by keyboard", async ({ page }) => {
  await fill(page, mixed);
  await page.goto(my);
  const title = titleOf("debug-reproduction");
  await expect(saved(page).getByRole("link", { name: new RegExp(`^Tiếp tục workflow: ${title}`) })).toHaveText("2/5 bước");
  await saved(page).getByRole("button", { name: `Bỏ lưu workflow: ${title}` }).press("Enter");
  await expect(saved(page).getByRole("heading", { level: 2 })).toBeFocused();
  await expect(saved(page).getByRole("listitem")).toHaveCount(2);
  await expect(lead(page)).toContainText("2/5 bước");
  expect(await page.evaluate(name => localStorage.getItem(name), key("debug-reproduction"))).toBe(mixed[key("debug-reproduction")]);
  await page.getByRole("button", { name: "Hoàn tác" }).press("Enter");
  await expect(saved(page).getByRole("listitem")).toHaveCount(3);
});

test("deleting progress asks first and keeps the bookmark", async ({ page }) => {
  await fill(page, mixed);
  await page.goto(my);
  const title = titleOf("technical-blog");
  const remove = region(page, "Đã hoàn thành").getByRole("button", { name: `Xóa tiến độ: ${title}` });
  await remove.click();
  expect(await answer(page, false)).toContain(title);
  await expect(remove).toBeFocused();
  await remove.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  expect(await page.evaluate(name => localStorage.getItem(name), key("technical-blog"))).not.toBeNull();
  await remove.click();
  await answer(page, true);
  await expect(region(page, "Đã hoàn thành").getByRole("heading", { level: 2 })).toBeFocused();
  await expect(saved(page).getByRole("listitem")).toHaveCount(3);
  await expect(page.locator(".toasts")).toContainText(title);
});

test("one damaged entry does not hide the others", async ({ page }) => {
  await fill(page, { ...mixed, [key("rag-design")]: "{broken" });
  await page.goto(my);
  await expect(region(page, "Tiến độ cần kiểm tra").getByRole("listitem")).toHaveCount(1);
  await expect(active(page)).toHaveCount(2);
  await expect(saved(page).getByRole("listitem")).toHaveCount(3);
  expect(await page.evaluate(name => localStorage.getItem(name), key("rag-design"))).toBe("{broken");
});

for (const count of [30, library.length]) test(`a personal library of ${count} is drawn in parts`, async ({ page }) => {
  const ids = library.slice(0, count).map(({ id }) => id);
  const half = Math.floor(count / 2);
  await fill(page, { ...progress(Object.fromEntries(ids.map((id, index) => [id, index < half ? 1 : 99]))), [bookmarks]: list(ids) });
  let open = 0;
  let most = 0;
  page.on("request", request => { if (request.url().includes("/execution/")) most = Math.max(most, ++open); });
  page.on("requestfinished", request => { if (request.url().includes("/execution/")) open--; });
  await page.goto(my);
  await expect(page.getByText("Đang tải tiến độ…")).toHaveCount(0);
  // Never the whole library at once, neither from the network nor on the page.
  expect(most).toBeLessThanOrEqual(6);
  expect(await page.evaluate(() => document.querySelectorAll("*").length)).toBeLessThan(1500);
  await expect(saved(page).getByRole("listitem")).toHaveCount(12);
  await saved(page).getByRole("button", { name: /^Xem thêm/ }).press("Enter");
  const shown = Math.min(count, 32);
  await expect(saved(page).getByRole("listitem")).toHaveCount(shown);
  await expect(saved(page).getByRole("listitem").nth(12).getByRole("link").first()).toBeFocused();
  // Deleting one entry does not fold the list again.
  await saved(page).getByRole("listitem").nth(20).getByRole("button").click();
  await expect(saved(page).getByRole("listitem")).toHaveCount(Math.min(count - 1, 32));
});

test("text at twice its size stays in the page", async ({ page }) => {
  await fill(page, mixed);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(my);
  await expect(page.locator(".desk-route svg").first()).toBeAttached();
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
