import { expect, test, type Page } from "@playwright/test";
import { titleOf } from "./library";

const blogTitle = titleOf("technical-blog");

const ai = "/vi/workflows/ai-assisted-development/";
const blog = "/vi/workflows/technical-blog/";
const workspace = "#workflow-workspace";
const my = "/vi/my-workflows/";
const bookmarkKey = "watlas:bookmarks:v1";
const aiKey = "watlas:session:v1:ai-assisted-development";
const blogKey = "watlas:session:v1:technical-blog";
const read = (page: Page, key: string) => page.evaluate(k => localStorage.getItem(k), key);

test("bookmarks, progress and completion remain separate and persist through dashboard navigation", async ({ page }) => {
  await page.goto(ai);
  const bookmark = page.getByRole("button", { name: /^Lưu workflow: .*AI Coding Agent/ });
  const unsave = page.getByRole("button", { name: /^Bỏ lưu workflow: .*AI Coding Agent/ });
  await expect(unsave).toHaveCount(0);
  await bookmark.click();
  await expect(unsave).toBeVisible();
  await expect(bookmark).toHaveCount(0);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const session = await read(page, aiKey);
  expect(session).toBeTruthy();
  await page.goto(blog);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const guide = page.locator(".workspace-guide");
  await guide.getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
  await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
  await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
  await expect(guide.getByRole("heading", { name: "Hoàn thành workflow" })).toBeVisible();
  await page.goto(my);
  const saved = page.getByRole("region", { name: /Đã lưu/ });
  const current = page.getByRole("region", { name: /Đang thực hiện/ });
  const done = page.getByRole("region", { name: /Đã hoàn thành/ });
  await expect(saved.getByRole("heading", { level: 3 }).getByRole("link", { name: /AI Coding Agent/ })).toHaveAttribute("href", ai);
  await expect(current.getByRole("heading", { level: 3 }).getByRole("link")).toHaveAttribute("href", ai);
  await expect(done.getByRole("heading", { level: 3 }).getByRole("link")).toHaveAttribute("href", blog);
  await expect(current.getByRole("link", { name: /Tiếp tục workflow: .*AI Coding Agent/ })).toHaveAttribute("href", ai + workspace);
  await expect(done.getByRole("link", { name: `Xem lại workflow: ${blogTitle}` })).toHaveAttribute("href", blog + workspace);
  await page.reload();
  await saved.getByRole("button", { name: /^Bỏ lưu workflow: .*AI Coding Agent/ }).click();
  await expect(saved.getByRole("heading", { level: 3 }).getByRole("link", { name: /AI Coding Agent/ })).toHaveCount(0);
  await expect(saved.getByRole("heading")).toBeFocused();
  expect(await read(page, aiKey)).toBe(session);
  expect(JSON.parse((await read(page, bookmarkKey)) ?? "").workflowIds).toEqual([]);
  await current.getByRole("link", { name: /Tiếp tục workflow: .*AI Coding Agent/ }).click();
  await expect(page).toHaveURL(ai + workspace);
  await expect(page.locator(".workspace-guide").getByRole("heading", { name: "Xác định yêu cầu", level: 2 })).toBeInViewport();
  await page.goto(my);
  await done.getByRole("link", { name: `Xem lại workflow: ${blogTitle}` }).click();
  await expect(page).toHaveURL(blog + workspace);
  await expect(guide.getByRole("heading", { name: "Hoàn thành workflow", level: 2 })).toBeInViewport();
});

test("invalid bookmark and progress are preserved, reset only after explicit consent", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(({ bookmarkKey, aiKey }) => {
    localStorage.setItem(bookmarkKey, "{broken");
    localStorage.setItem(aiKey, "{bad-session");
  }, { bookmarkKey, aiKey });
  await page.goto(ai);
  await expect(page.getByRole("button", { name: /Lưu workflow: .*AI Coding Agent/ })).toBeDisabled();
  await page.goto(my);
  await expect(page.getByRole("region", { name: "Tiến độ cần kiểm tra" }).getByRole("link", { name: /Kiểm tra workflow/ })).toHaveAttribute("href", ai + workspace);
  await expect(page.locator(".my-workflows > section").first()).toHaveAttribute("aria-labelledby", "my-attention");
  const reset = page.getByRole("button", { name: "Đặt lại danh sách đã lưu" });
  await expect(reset).toBeVisible();
  page.once("dialog", dialog => dialog.dismiss());
  await reset.click();
  expect(await read(page, bookmarkKey)).toBe("{broken");
  page.once("dialog", dialog => dialog.accept());
  await reset.click();
  await expect(reset).toHaveCount(0);
  expect(JSON.parse((await read(page, bookmarkKey)) ?? "").workflowIds).toEqual([]);
  expect(await read(page, aiKey)).toBe("{bad-session");
  expect(await read(page, blogKey)).toBeNull();
  await page.getByRole("region", { name: "Tiến độ cần kiểm tra" }).getByRole("link", { name: /Kiểm tra workflow/ }).click();
  await expect(page).toHaveURL(ai + workspace);
  await expect(page.getByRole("button", { name: "Đặt lại tiến độ" })).toBeInViewport();
  expect(await read(page, aiKey)).toBe("{bad-session");
});

test("unavailable localStorage is explicit and does not invent progress", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "getItem", { value() { throw new Error("blocked"); } });
  });
  await page.goto(my);
  await expect(page.getByText(/Không thể đọc danh sách đã lưu từ trình duyệt/)).toBeVisible();
  await expect(page.getByText(/Chưa đọc được tiến độ đang thực hiện/)).toBeVisible();
  await expect(page.getByText(/Chưa đọc được tiến độ đã hoàn thành/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Đang thực hiện", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Đã hoàn thành", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Đặt lại danh sách đã lưu" })).toHaveCount(0);
});

test("dashboard has a usable initial action and honest pre-hydration and no-script states", async ({ browser, page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  // Block the client island to observe the server-rendered loading state.
  let finishHydration!: () => void;
  const hydrationGate = new Promise<void>(resolve => { finishHydration = resolve; });
  await page.route(/MyWorkflows\.[^/]+\.js$/, async route => {
    await hydrationGate;
    await route.continue();
  });
  try {
    await page.goto(my, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".saved-loading")).toBeVisible();
    const discover = page.getByRole("main").getByRole("link", { name: "Khám phá workflow" });
    await expect(discover).toBeInViewport();
    await expect(discover).toHaveAttribute("href", "/vi/explore/");
    await expect(page.getByRole("region", { name: /Đang thực hiện/ })).toHaveCount(0);
  } finally {
    finishHydration();
  }
  await expect(page.getByRole("region", { name: /Đang thực hiện/ })).toBeVisible();
  await expect(page.locator(".saved-loading")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const noScript = await context.newPage();
    await noScript.goto(my);
    await expect(noScript.getByText(/Bật JavaScript để đọc danh sách/)).toBeVisible();
    await expect(noScript.locator(".saved-loading")).toBeHidden();
    await noScript.getByRole("main").getByRole("link", { name: "Khám phá workflow" }).click();
    await expect(noScript).toHaveURL(/\/vi\/explore\/$/);
  } finally {
    await context.close();
  }
});

test("dashboard gives known progress a meter but does not guess a branching workflow's total", async ({ page }) => {
  await page.goto(blog);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  const guide = page.locator(".workspace-guide");
  await guide.getByRole("checkbox", { name: /Đã lập dàn ý/ }).check();
  await guide.getByRole("button", { name: "Hoàn thành bước này", exact: true }).click();
  await page.goto(ai);
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await page.goto(my);
  const region = page.getByRole("region", { name: /Đang thực hiện/ });
  const known = region.getByRole("progressbar", { name: blogTitle });
  await expect(known).toHaveAttribute("value", "1");
  await expect(known).toHaveAttribute("max", "2");
  await expect(region.getByText("1/2 bước")).toBeVisible();
  await expect(region.getByRole("progressbar", { name: /AI Coding Agent/ })).toHaveCount(0);
  await expect(region.getByText("0 bước đã xong")).toBeVisible();
});

test("about and guides link readers directly to exploration and the dashboard", async ({ page }) => {
  await page.goto("/vi/about/");
  await page.getByRole("main").getByRole("link", { name: "hướng dẫn sử dụng" }).click();
  await expect(page).toHaveURL(/\/vi\/guides\/$/);
  await page.getByRole("main").getByRole("link", { name: /Cách sử dụng Watlas/ }).click();
  const actions = page.getByRole("navigation", { name: "Tiếp tục trên Watlas" });
  await expect(actions.getByRole("link", { name: "Khám phá workflow" })).toHaveAttribute("href", "/vi/explore/");
  await actions.getByRole("link", { name: "Workflow của tôi" }).click();
  await expect(page).toHaveURL(/\/vi\/my-workflows\/$/);
});
