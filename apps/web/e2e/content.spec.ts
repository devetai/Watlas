import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Workflow } from "@watlas/contracts";
import type { Collection } from "@watlas/search";

const release = new URL("../../../content-release/", import.meta.url);
const metadata = JSON.parse(readFileSync(new URL("discovery.json", release), "utf8")) as {
  workflows: Record<string, unknown>; collections: Collection[];
};
const entries = Object.keys(metadata.workflows).map(id =>
  JSON.parse(readFileSync(new URL(`${id}/workflow.json`, release), "utf8")) as Workflow
);

for (const domain of ["ai", "development", "content-creation"]) {
  test(`all 10 ${domain} workflows display prerequisites, outputs and start at 320px`, async ({page}) => {
    test.setTimeout(90_000);
    await page.setViewportSize({width:320,height:680});
    const errors: string[] = [];
    page.on("pageerror",e => errors.push(e.message));
    const workflows = entries.filter(entry => entry.domain === domain);
    expect(workflows).toHaveLength(10);
    for (const {id} of workflows) {
      await page.goto(`/vi/workflows/${id}/`);
      await expect(page.getByRole("region",{name:"Chuẩn bị"}).locator("li").first()).toBeVisible();
      await expect(page.getByRole("region",{name:"Kết quả đầu ra"}).locator("li").first()).toBeVisible();
      await page.getByRole("button",{name:"Bắt đầu workflow",exact:true}).click();
      await expect(page.locator(".workspace-guide h2")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth),id).toBeLessThanOrEqual(320);
    }
    expect(errors).toEqual([]);
  });
}

test("all nine collections contain their reviewed, unique and reachable workflow links",async ({page}) => {
  test.setTimeout(90_000);
  expect(metadata.collections).toHaveLength(9);
  for (const collection of metadata.collections) {
    await page.goto(`/vi/collections/${collection.id}/`);
    await expect(page.locator(".entry")).toHaveCount(collection.workflowIds.length);
    const hrefs = await page.locator(".entry").evaluateAll(links => links.map(link => link.getAttribute("href")));
    expect(hrefs).toEqual(collection.workflowIds.map(id => `/vi/workflows/${id}/`));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      expect(entries.some(workflow => href === `/vi/workflows/${workflow.id}/`)).toBe(true);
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
    const canvas = dialog.locator(".diagram-canvas");
    await expect(canvas.locator(".react-flow__node")).toHaveCount(10);
    await expect(dialog.locator(".diagram-steps button")).toHaveCount(10);
    await expect.poll(async () => canvas.evaluate(el => {
      const box = el.getBoundingClientRect();
      return [...el.querySelectorAll(".react-flow__node")].filter(node => {
        const r = node.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left >= box.left - 1 && r.right <= box.right + 1 &&
          r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
      }).length;
    })).toBe(10);
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
  }
});
