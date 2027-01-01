import { expect, test, type Page } from "@playwright/test";
import { violations } from "./library";

// What holds for every screen: one look, no sideways scrolling, calm motion.
const workflow = "/vi/workflows/article-performance-review/";
const screens = ["/", "/?q=prompt", "/vi/explore/", "/vi/explore/ai/", "/vi/collections/", "/vi/collections/path-new-developer/", "/vi/guides/using-watlas/", workflow,
  `${workflow}#workflow-workspace`, "/vi/my-workflows/", "/vi/about/", "/404.html", "/en/", "/en/explore/development/", "/en/workflows/build-in-public-video/", "/en/about/"];
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** The workspace has its columns only after the start. */
async function open(page: Page, path: string) {
  await page.goto(path);
  if (path.endsWith("#workflow-workspace")) await page.locator(".workspace").getByRole("button", { name: "Bắt đầu workflow" }).first().click();
}

// Between the widths where the layout changes too, one below and one at each of them.
const widths = [320, 359, 390, 415, 416, 430, 479, 480, 600, 639, 640, 767, 768, 900, 959, 960, 1024, 1199, 1200, 1280, 1440, 1920, 2560];
for (const path of screens) test(`${path} never scrolls sideways`, async ({ page }) => {
  await open(page, path);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    expect(await sideways(page), `${width}`).toBe(0);
  }
  // Text at twice its size on a phone.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await sideways(page), "text at 200%").toBe(0);
});

test("every screen has the frame, the icon and the letters of the site", async ({ page, request }) => {
  for (const path of screens) {
    await page.goto(path);
    await expect(page.getByRole("banner").locator(".brand svg"), path).toBeVisible();
    await expect(page.getByRole("contentinfo"), path).toBeVisible();
    expect(await page.locator("h1").first().evaluate(title => getComputedStyle(title).fontFamily), path).toMatch(/^Newsreader/);
  }
  const icon = await page.locator("link[rel=icon]").getAttribute("href");
  const answer = await request.get(icon ?? "");
  expect(answer.headers()["content-type"]).toContain("image/svg+xml");
  expect(await answer.text()).toContain("<svg");
});

for (const colorScheme of ["light", "dark"] as const) test(`axe finds nothing on About and the page for a missing address, ${colorScheme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
  for (const path of ["/vi/about/", "/en/about/", "/404.html"]) for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(path);
    expect(await violations(page), `${path} ${width}`).toEqual([]);
  }
});

test("a phone lying down gives the search its whole screen", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Tìm kiếm" }).click();
  const box = await page.getByRole("dialog").boundingBox();
  expect([box?.x, box?.y, box?.width, box?.height].map(value => Math.round(value ?? -1))).toEqual([0, 0, 844, 390]);
});

test("motion is short, and with reduced motion there is none", async ({ page }) => {
  const moving = () => page.evaluate(() => document.getAnimations().map(animation => Number(animation.effect?.getComputedTiming().duration)));
  await page.goto("/vi/explore/");
  // The header answers once its script runs.
  await expect(page.getByRole("banner").getByRole("button", { name: /^Giao diện: / })).toBeVisible();
  await page.getByRole("banner").getByRole("button", { name: "Tìm kiếm" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCSS("animation", /rise/);
  await expect(page.getByRole("dialog")).toHaveCSS("animation-duration", "0.24s");
  for (const duration of await moving()) expect(duration).toBeLessThanOrEqual(240);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${workflow}#workflow-workspace`);
  await page.locator(".workspace").getByRole("button", { name: "Bắt đầu workflow" }).first().click();
  await page.locator(".workspace-body").getByRole("checkbox").first().check();
  expect(await moving()).toEqual([]);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog").getByRole("combobox")).toBeFocused();
  expect(await moving()).toEqual([]);
});

test("a code block shows that it goes on, and can be moved by keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${workflow}#workflow-workspace`);
  await page.locator(".workspace").getByRole("button", { name: "Bắt đầu workflow" }).first().click();
  const code = page.locator(".workspace-body pre").first();
  await expect(code).toHaveAttribute("tabindex", "0");
  await expect(code).toHaveCSS("background-image", /linear-gradient/);
  await code.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => code.evaluate(box => box.scrollLeft)).toBeGreaterThan(0);
});

test("a press moves nothing for a reader who wants no motion", async ({ page }) => {
  const placeOf = (reducedMotion: "reduce" | "no-preference") => page.emulateMedia({ reducedMotion }).then(async () => {
    const button = page.getByRole("main").getByRole("link", { name: "Về thư viện workflow" });
    await button.hover();
    await page.mouse.down();
    const moved = await button.evaluate(link => [getComputedStyle(link).translate, getComputedStyle(link.querySelector(".icon:last-child") ?? link).translate]);
    await page.mouse.move(0, 0);
    await page.mouse.up();
    return moved;
  });
  await page.goto("/404.html");
  expect(await placeOf("reduce")).toEqual(["none", "none"]);
  expect((await placeOf("no-preference"))[0]).toBe("0px 1px");
});

test("closing the search twice at once does not leave the page", async ({ page }) => {
  await page.goto("/vi/guides/");
  await page.goto("/vi/collections/");
  await page.getByRole("banner").getByRole("button", { name: "Tìm kiếm" }).click();
  const close = page.getByRole("dialog").getByRole("button", { name: "Đóng" });
  await close.evaluate((button: HTMLElement) => { button.click(); button.click(); });
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/vi\/collections\/$/);
});

test("My workflows stands still when what is stored has been read, also on a slow phone", async ({ page }) => {
  await page.addInitScript(() => {
    const moved: string[] = [];
    Object.assign(window, { moved });
    new PerformanceObserver(list => {
      for (const { value, sources } of list.getEntries() as unknown as { value: number; sources: { node?: Node }[] }[]) {
        if (value > 0.02) moved.push(`${value.toFixed(3)} ${sources.map(({ node }) => node instanceof Element ? node.className : node?.nodeName).join(", ")}`);
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  // The page is seen before its script arrives.
  await page.route(/MyWorkflows\.[^/]+\.js$/, async route => { await new Promise(done => setTimeout(done, 700)); await route.continue(); });
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/vi/my-workflows/");
    await expect(page.getByRole("heading", { name: "Chưa có gì ở đây" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { moved: string[] }).moved), `${width}`).toEqual([]);
  }
});

test("the search opens again right after it was closed", async ({ page }) => {
  await page.goto("/vi/guides/");
  await page.getByRole("banner").getByRole("button", { name: "Tìm kiếm" }).click();
  await expect(page.getByRole("dialog").getByRole("combobox")).toBeFocused();
  await page.getByRole("dialog").getByRole("button", { name: "Đóng" }).evaluate((button: HTMLElement) => {
    button.click();
    setTimeout(() => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, metaKey: navigator.platform.startsWith("Mac"), bubbles: true, cancelable: true })));
  });
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog").getByRole("combobox")).toBeFocused();
  await expect(page).toHaveURL(/\/vi\/guides\/$/);
});
