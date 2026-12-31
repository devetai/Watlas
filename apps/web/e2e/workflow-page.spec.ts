import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { Workflow } from "@watlas/contracts";
import { library, metadata, titleOf } from "./library";

// The first view of a workflow page. What it must say comes from the definition, not from the page.
const detailsOf = (id: string) => {
  const details = metadata.workflows[id];
  if (!details) throw new Error(`Missing workflow: ${id}`);
  return details;
};
const workflowOf = (id: string) => library.find(workflow => workflow.id === id) as Workflow;
type English = { workflows: { definition: Workflow }[] };
const english = (JSON.parse(readFileSync(new URL("../../../generated/catalog.json", import.meta.url), "utf8")) as { translations?: { en?: English } }).translations?.en;

const address = (id: string, locale = "vi") => `/${locale}/workflows/${id}/`;
const overview = (page: Page) => page.locator("#workflow-overview");
const steps = (page: Page) => page.locator(".detail-steps > li");
const working = (workflow: Workflow) => workflow.nodes.filter(({ type }) => type !== "start" && type !== "end");

/** Fewest and most steps on a way, counted here by walking every way. */
function lengths(workflow: Workflow) {
  const walk = (id: string): number[] => {
    const own = working(workflow).some(node => node.id === id) ? 1 : 0;
    const next = workflow.edges.filter(edge => edge.source === id);
    return next.length ? next.flatMap(edge => walk(edge.target)).map(n => n + own) : [own];
  };
  const all = walk(workflow.entryNode);
  return [Math.min(...all), Math.max(...all)] as const;
}
const lengthText = (workflow: Workflow) => {
  const [least, most] = lengths(workflow);
  return least === most ? `${least} bước` : `${least}–${most} bước`;
};
const fact = (page: Page, name: string) => page.locator(".detail-facts > div").filter({ has: page.getByText(name, { exact: true }) }).locator("dd");
async function store(page: Page, id: string, session: unknown) {
  await page.addInitScript(([key, value]) => { if (!localStorage.getItem(key as string)) localStorage.setItem(key as string, value as string); },
    [`watlas:session:v1:${id}`, typeof session === "string" ? session : JSON.stringify(session)]);
}

// No choice, two, three and four branches, an early join, a branch without a step, a workflow without tools.
const samples = [library.find(({ nodes }) => nodes.some(node => node.checklist?.some(item => !item.required)))?.id ?? "technical-blog", "technical-blog", "debug-reproduction", "slow-sql-query", "article-performance-review", "local-model-trial", "ai-assisted-development",
  library.find(({ id }) => metadata.workflows[id]?.tools.length === 0)?.id ?? "technical-blog"];

for (const id of new Set(samples)) {
  test(`${id}: the page says what the definition says, without a script`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 1440, height: 900 } });
    const workflow = workflowOf(id);
    const labels = new Map(workflow.nodes.map(node => [node.id, node.label]));
    await page.goto(address(id));
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(workflow.title);
    await expect(page.locator(".detail-main .lead")).toHaveText(workflow.summary);
    await expect(fact(page, "Độ dài")).toHaveText(lengthText(workflow));
    await expect(fact(page, "Thời lượng")).toHaveText(`${workflow.estimatedMinutes} phút`);
    await expect(fact(page, "Độ khó")).not.toBeEmpty();
    await expect(fact(page, "Công cụ")).toHaveCount(metadata.workflows[id]?.tools.length ? 1 : 0);
    await expect(page.getByRole("region", { name: "Kết quả đầu ra" }).getByRole("listitem")).toHaveText(detailsOf(id).outputs);
    await expect(page.getByRole("region", { name: "Chuẩn bị" }).getByRole("listitem")).toHaveText(detailsOf(id).prerequisites);

    // The drawing has one sign for each node and the name of the question and of every branch.
    const options = workflow.nodes.flatMap(node => node.options ?? []);
    const drawing = page.getByRole("img", { name: `${lengthText(workflow)}, ${options.length ? `một điểm chọn, ${options.length} nhánh` : "không rẽ nhánh"}` });
    await expect(drawing).toBeVisible();
    await expect(drawing.locator("g.node rect, g.node > :is(circle:not(.halo), svg)")).toHaveCount(workflow.nodes.length);
    expect((await drawing.locator("em").allTextContents()).sort()).toEqual(options.map(({ label }) => label).sort());
    await expect(drawing.locator("b")).toHaveText(options.length ? [workflow.nodes.find(node => node.options)?.label ?? ""] : workflow.nodes.map(({ label }) => label));

    // Every step once, before the steps that it leads to.
    const names = await steps(page).locator("h3").allTextContents();
    expect([...names].sort()).toEqual(working(workflow).map(({ label }) => label).sort());
    for (const { source, target } of workflow.edges) {
      const [from, to] = [names.indexOf(labels.get(source) ?? ""), names.indexOf(labels.get(target) ?? "")];
      if (from >= 0 && to >= 0) expect(from, `${source} before ${target}`).toBeLessThan(to);
    }
    // What is required is said once for all items, or at each required one.
    const every = workflow.nodes.flatMap(node => node.checklist ?? []).every(item => item.required);
    await expect(page.getByText("Mọi mục trong các checklist dưới đây đều bắt buộc.")).toHaveCount(every ? 1 : 0);
    for (const node of working(workflow)) {
      const row = steps(page).filter({ has: page.getByRole("heading", { level: 3, name: node.label, exact: true }) });
      if (node.type !== "action") await expect(row.locator("p")).toContainText(node.type === "decision" ? "Quyết định" : "Điểm kiểm tra");
      await expect(row.locator(".detail-options li")).toHaveText((node.options ?? []).map(option =>
        `Nếu ${option.label}: ${labels.get(workflow.edges.find(edge => edge.source === node.id && edge.option === option.id)?.target ?? "")}`));
      await expect(row.locator("ul:not([class]) li")).toHaveText((node.checklist ?? []).map(item => `${item.label}${item.required && !every ? " (bắt buộc)" : ""}`));
      // A step that only one option leads to names its branch.
      const arriving = workflow.edges.filter(edge => edge.target === node.id);
      const option = arriving.length === 1 && options.find(({ id: name }) => arriving[0]?.option === name);
      if (option) await expect(row.locator("p")).toContainText(`Nhánh “${option.label}”`);
      else await expect(row.getByText(/^(?:.* · )?Nhánh “/)).toHaveCount(0);
    }

    // Nothing that needs a script is offered, and the words say so.
    await expect(page.getByText(/^Bật JavaScript để thực hiện workflow/)).toBeVisible();
    await expect(page.locator("#workflow-workspace, #workflow-action, #workflow-tools")).toHaveCount(3);
    for (const part of await page.locator("#workflow-workspace, #workflow-action, #workflow-tools").all()) await expect(part).toBeHidden();
    await page.goto(`${address(id)}#workflow-workspace`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.close();
  });
}

test("the place in a path, the collections and the related workflows stand in their order", async ({ page }) => {
  const path = metadata.collections.find(({ id }) => id === "path-new-developer");
  if (!path) throw new Error("Missing learning path");
  const [first = "", second = ""] = path.workflowIds;
  await page.goto(address(first));
  const places = page.getByRole("region", { name: "Bộ sưu tập" });
  await expect(places).toContainText(`Bước 1/${path.workflowIds.length} trong ${path.title}. Tiếp theo: ${titleOf(second)}`);
  await expect(places.getByRole("link", { name: titleOf(second) })).toHaveAttribute("href", address(second));
  const related = page.getByRole("region", { name: "Workflow liên quan" }).getByRole("heading", { level: 3 }).getByRole("link");
  expect(await related.evaluateAll(links => links.map(link => link.getAttribute("href")))).toEqual(detailsOf(first).relatedIds.map(id => address(id)));
});

test("the fragment decides which of the two views is shown, also on the way back", async ({ page }) => {
  await page.goto(address("technical-blog"));
  await expect(overview(page)).toBeVisible();
  await expect(page.locator("#workflow-workspace")).toBeHidden();
  await page.getByRole("link", { name: "Đọc trước", exact: true }).click();
  await expect(page).toHaveURL(/#workflow-workspace$/);
  await expect(overview(page)).toBeHidden();
  await expect(page.locator("#workflow-workspace")).toBeVisible();
  // Reading ahead begins nothing.
  expect(await page.evaluate(() => localStorage.getItem("watlas:session:v1:technical-blog"))).toBeNull();
  await page.goBack();
  await expect(overview(page)).toBeVisible();
  await expect(page.locator("#workflow-workspace")).toBeHidden();
});

const blog = workflowOf("technical-blog");
const [firstStep] = working(blog);
/** A session as the page itself saves it, taken from a real start. */
async function realSession(page: Page) {
  await page.goto(address(blog.id));
  await page.locator("#workflow-action").getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect.poll(() => page.evaluate(id => localStorage.getItem(`watlas:session:v1:${id}`), blog.id)).not.toBeNull();
  return page.evaluate(id => localStorage.getItem(`watlas:session:v1:${id}`) as string, blog.id);
}

test("one main action for each state, and looking at the page changes no progress", async ({ page }) => {
  const action = page.locator("#workflow-action");
  const main = action.locator(".button.main");
  const session = await realSession(page);
  await page.goto("/");
  await page.goto(address(blog.id));
  await expect(main).toHaveText("Tiếp tục workflow");
  await expect(main).toHaveAttribute("href", "#workflow-workspace");
  await expect(action).toContainText(`Bạn đang ở bước “${firstStep?.label}”. 0/${working(blog).length} bước.`);
  await expect(page.locator("#workflow-drawing [data-state=active]").first()).toBeAttached();
  expect(await page.evaluate(id => localStorage.getItem(`watlas:session:v1:${id}`), blog.id)).toBe(session);
  await main.click();
  await expect(page.locator("#workflow-workspace").getByRole("heading", { name: firstStep?.label ?? "" })).toBeVisible();
  expect(await page.evaluate(id => localStorage.getItem(`watlas:session:v1:${id}`), blog.id)).toBe(session);
});

test("damaged progress is named, kept, and never offered as a new start", async ({ page }) => {
  await store(page, blog.id, "{broken");
  await page.goto(address(blog.id));
  const action = page.locator("#workflow-action");
  await expect(action.locator(".button.main")).toHaveText("Kiểm tra tiến độ");
  await expect(action).toContainText("Tiến độ đã lưu bị lỗi hoặc không tương thích");
  await expect(action.getByText("Bắt đầu workflow")).toHaveCount(0);
  await action.getByRole("link").click();
  expect(await page.evaluate(id => localStorage.getItem(`watlas:session:v1:${id}`), blog.id)).toBe("{broken");
});

test("the workflow is saved and let go with one button that keeps its name", async ({ page }) => {
  await page.goto(address(blog.id));
  const save = overview(page).getByRole("button", { name: `Lưu workflow: ${blog.title}` });
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await expect(overview(page).getByText("Đã lưu", { exact: true })).toBeVisible();
  await page.reload();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem("watlas:bookmarks:v1") ?? "") as { workflowIds: string[] }).workflowIds)).toEqual([]);
});

const longest = [...library].sort((a, b) => b.title.length - a.title.length)[0] as Workflow;
for (const id of ["article-performance-review", "local-model-trial", longest.id]) {
  test(`${id}: nothing runs over the edge on a small screen or with large text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(address(id));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.setViewportSize({ width: 640, height: 900 });
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(640);
  });
}

test("the longest title takes at most three lines on a phone and leaves the action in view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(address(longest.id));
  const title = page.getByRole("heading", { level: 1 });
  const lines = await title.evaluate(element => element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight));
  expect(Math.round(lines)).toBeLessThanOrEqual(3);
  await expect(page.locator("#workflow-action .button.main")).toBeInViewport();
});

if (english) {
  test("the English page says the same in English", async ({ page }) => {
    const workflow = english.workflows.map(entry => entry.definition).find(item => item.nodes.some(node => node.type === "decision")) as Workflow;
    await page.goto(address(workflow.id, "en"));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(workflow.title);
    for (const name of ["Length", "Duration", "Difficulty"]) await expect(fact(page, name)).not.toBeEmpty();
    for (const name of ["What you will have", "Before you start", "Steps in this workflow", "Related workflows"]) await expect(page.getByRole("region", { name })).toBeVisible();
    expect((await steps(page).locator("h3").allTextContents()).sort()).toEqual(working(workflow).map(({ label }) => label).sort());
    const decision = workflow.nodes.find(node => node.type === "decision");
    for (const option of decision?.options ?? []) await expect(page.locator(".detail-steps")).toContainText(`If ${option.label}: `);
  });
}
