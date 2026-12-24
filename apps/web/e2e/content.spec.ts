import { expect, test } from "@playwright/test";

const ids = ["prompt-improvement","automation-design","rag-design","ai-coding-agent-setup","ai-assisted-development","ai-code-review","technical-idea-research","technical-blog","build-in-public-video"];

test("all nine reviewed workflows display prerequisites, outputs and a startable workspace at 320px",async ({page}) => {
  await page.setViewportSize({width:320,height:680});
  const errors: string[] = [];
  page.on("pageerror",e => errors.push(e.message));
  for (const id of ids) {
    await page.goto(`/vi/workflows/${id}/`);
    await expect(page.getByRole("region",{name:"Chuẩn bị"}).locator("li").first()).toBeVisible();
    await expect(page.getByRole("region",{name:"Kết quả đầu ra"}).locator("li").first()).toBeVisible();
    await page.getByRole("button",{name:"Bắt đầu workflow",exact:true}).click();
    await expect(page.locator(".workspace-guide h2")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth),id).toBeLessThanOrEqual(320);
  }
  expect(errors).toEqual([]);
});

test("all three collections contain exactly three valid workflow links",async ({page}) => {
  for (const id of ["ai-powered-developer","ai-builder-essentials","tech-creator-toolkit"]) {
    await page.goto(`/vi/collections/${id}/`);
    await expect(page.locator(".entry")).toHaveCount(3);
    const hrefs = await page.locator(".entry").evaluateAll(links => links.map(link => link.getAttribute("href")));
    expect(new Set(hrefs).size).toBe(3);
    for (const href of hrefs) {
      expect(ids.some(workflow => href === `/vi/workflows/${workflow}/`)).toBe(true);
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
