import { expect, test } from "@playwright/test";
import { inDomain, library, metadata } from "./library";

// Small groups keep each test short and let the browser workers share the library.
const groupSize = 10;
const groups = ["ai", "development", "content-creation"].flatMap(domain => {
  const workflows = inDomain(domain);
  return Array.from({ length: Math.ceil(workflows.length / groupSize) }, (_, i) => ({ domain, number: i + 1, workflows: workflows.slice(i * groupSize, (i + 1) * groupSize) }));
});
test("the groups below cover the whole library", () => {
  expect(groups.flatMap(group => group.workflows.map(workflow => workflow.id)).sort()).toEqual(library.map(workflow => workflow.id).sort());
});
for (const { domain, number, workflows } of groups) {
  test(`${domain} workflows, group ${number}: prerequisites, outputs and start at 320px`, async ({page}) => {
    test.setTimeout(90_000);
    await page.setViewportSize({width:320,height:680});
    const errors: string[] = [];
    page.on("pageerror",e => errors.push(e.message));
    for (const {id} of workflows) {
      await page.goto(`/vi/workflows/${id}/`);
      await expect(page.getByRole("region",{name:"Chuẩn bị"}).locator("li").first()).toBeVisible();
      await expect(page.getByRole("region",{name:"Kết quả đầu ra"}).locator("li").first()).toBeVisible();
      await page.getByRole("button",{name:"Bắt đầu workflow",exact:true}).click();
      await expect(page.locator(".workspace-step h2")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth),id).toBeLessThanOrEqual(320);
    }
    expect(errors).toEqual([]);
  });
}

test("all collections contain their reviewed, unique and reachable workflow links",async ({page}) => {
  test.setTimeout(90_000);
  for (const collection of metadata.collections) {
    await page.goto(`/vi/collections/${collection.id}/`);
    // The head of the page and its questions link to some of them again, so the list is asked alone.
    const links = page.locator(".sheet :is(.path-order, .collection-open) > li").getByRole("heading").getByRole("link");
    await expect(links).toHaveCount(collection.workflowIds.length);
    const hrefs = await links.evaluateAll(links => links.map(link => link.getAttribute("href")));
    expect(hrefs).toEqual(collection.workflowIds.map(id => `/vi/workflows/${id}/`));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      expect(library.some(workflow => href === `/vi/workflows/${workflow.id}/`)).toBe(true);
      expect((await page.request.get(href ?? "")).ok()).toBe(true);
    }
  }
});

test("largest new diagrams fit mobile and expose every node as a keyboard-accessible step",async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  for (const id of ["rag-design","build-in-public-video"]) {
    await page.goto(`/vi/workflows/${id}/`);
    await page.getByRole("button",{name:"Bắt đầu workflow",exact:true}).click();
    const open = page.getByRole("button",{name:"Xem sơ đồ",exact:true});
    await open.click();
    const dialog = page.getByRole("dialog");
    const steps = dialog.getByRole("list",{name:"Sơ đồ các bước và nhánh"}).getByRole("button");
    await expect(steps).toHaveCount(10);
    const canvas = dialog.locator(".wm-canvas");
    await expect.poll(async () => canvas.evaluate(el => {
      const box = el.getBoundingClientRect();
      return [...el.querySelectorAll("[data-id]")].filter(node => {
        const r = node.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left >= box.left - 1 && r.right <= box.right + 1 &&
          r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
      }).length;
    })).toBe(10);
    await steps.first().focus();
    for (let index = 0; index < 10; index++) {
      const node = steps.nth(index);
      if (index > 0) await page.keyboard.press("Tab");
      await expect(node).toBeFocused();
      await expect(node).toBeInViewport({ratio:.9});
    }
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
  }
});
