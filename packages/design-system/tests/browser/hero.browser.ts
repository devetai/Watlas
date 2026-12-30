import { expect, type Page, test } from "@playwright/test";

const open = async (page: Page, choices: Record<string, string> = {}) => {
  const url = new URL("../../showcase/dist/hero.html", import.meta.url);
  url.search = new URLSearchParams(choices).toString();
  await page.goto(url.href);
  await page.waitForSelector(".hero-route");
  await page.evaluate(() => Promise.all([...document.fonts].map(font => font.load())));
};

/** What a reader would call a fault: words on words, on a sign or on a line, a split word, a line hidden by the ground of a name. */
const faults = (page: Page) =>
  page.evaluate(() => {
    type Box = { left: number; right: number; top: number; bottom: number };
    const found: string[] = [];
    for (const plate of document.querySelectorAll<HTMLElement>(".hero-route")) {
      const say = (text: string) => found.push(`${plate.getAttribute("aria-labelledby")}: ${text}`);
      const boxes: { owner: Element; box: Box; text: string }[] = [];
      const words: { text: string; box: DOMRect }[] = [];
      const range = document.createRange();
      const texts = document.createTreeWalker(plate, NodeFilter.SHOW_TEXT);
      for (let node = texts.nextNode() as Text | null; node; node = texts.nextNode() as Text | null) {
        const element = node.parentElement as Element;
        if (!node.data.trim() || element.closest("svg") || !element.checkVisibility()) continue;
        const control = element.closest("a, h2");
        range.selectNodeContents(node);
        boxes.push({ owner: control ?? element, box: control?.matches(".button") ? control.getBoundingClientRect() : range.getBoundingClientRect(), text: node.data.slice(0, 30) });
        for (const match of node.data.matchAll(/[^\s\u00a0]+/g)) {
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          const parts = [...range.getClientRects()].filter(part => part.width > 0.5);
          if (new Set(parts.map(part => Math.round(part.top))).size > 1) say(`"${match[0]}" is split`);
          if (element.closest(".hero-way") && parts[0]) words.push({ text: node.data, box: parts[0] });
        }
      }
      for (const sign of plate.querySelectorAll(".hero-way .step-sign")) {
        const { left, right, top, bottom } = sign.getBoundingClientRect();
        boxes.push({ owner: sign, box: { left: left + 7, right: right - 7, top: top + 7, bottom: bottom - 7 }, text: "a step" });
      }
      boxes.forEach((a, i) => {
        for (const b of boxes.slice(i + 1)) {
          const across = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
          const down = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
          if (a.owner !== b.owner && across > 2 && down > 4) say(`"${a.text}" and "${b.text}" by ${Math.round(across)} x ${Math.round(down)}`);
        }
      });
      const inside = (x: number, y: number, box: Box, edge = 0) => x > box.left && x < box.right && y > box.top + edge && y < box.bottom - edge;
      const grounds = [...plate.querySelectorAll(".hero-way :is(i, span)")].filter(name => getComputedStyle(name).backgroundColor !== "rgba(0, 0, 0, 0)").flatMap(name => [...name.getClientRects()]);
      const lines = [...plate.querySelectorAll<SVGPathElement>(".hero-way > svg > path:not([opacity])")].filter(line => line.checkVisibility());
      if (lines.length !== 2) say(`${lines.length} lines, not the trunk and the branches`);
      const nodes = [...plate.querySelectorAll(".hero-way .step-sign")].map(sign => sign.getBoundingClientRect()).map(box => [(box.left + box.right) / 2, (box.top + box.bottom) / 2] as const);
      const near = nodes.map(() => 99);
      for (const line of lines) {
        const matrix = line.getScreenCTM() as DOMMatrix;
        const length = line.getTotalLength();
        // A long route beside enlarged text needs more points: they stand 2 px apart at most.
        const points = Math.max(800, Math.ceil((length * matrix.d) / 2));
        for (let k = 0; k <= points; k++) {
          const { x, y } = line.getPointAtLength((length * k) / points).matrixTransform(matrix);
          nodes.forEach(([a, b], i) => {
            near[i] = Math.min(near[i] ?? 99, Math.hypot(a - x, b - y));
          });
          if (grounds.some(box => inside(x, y, box))) say("the ground of a name hides a line");
          const word = words.find(({ box }) => inside(x, y, box, 3));
          if (word) say(`"${word.text}" lies on a line`);
        }
      }
      // Every sign stands on the route.
      near.forEach((distance, i) => {
        if (distance > 3) say(`step ${i + 1} stands ${distance.toFixed(1)} px beside its line`);
      });
    }
    if (document.documentElement.scrollWidth > innerWidth) found.push("the page scrolls sideways");
    return [...new Set(found)];
  });

/**
 * The owner's rule: one line until the choice, and one after the branches have met. Counts the lines that cross each gap between two steps,
 * sideways or down, whichever form is shown.
 */
const crossings = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".hero-route")].map(plate => {
      const steps = [...plate.querySelectorAll<HTMLElement>(".hero-way li")];
      const across = getComputedStyle(plate.querySelector(".hero-across") as Element).display !== "none";
      const middle = (step: HTMLElement) => {
        const box = (step.querySelector(".step-sign") as Element).getBoundingClientRect();
        return across ? (box.left + box.right) / 2 : (box.top + box.bottom) / 2;
      };
      const places = [...new Set(steps.map(step => Math.round(middle(step))))];
      const lines = [...plate.querySelectorAll<SVGPathElement>(".hero-way > svg > path:not([opacity])")].filter(line => line.checkVisibility());
      const parts = lines.flatMap(line => (line.getAttribute("d") ?? "").split("M").slice(1).map(d => {
        const one = line.cloneNode() as SVGPathElement;
        one.setAttribute("d", `M${d}`);
        line.after(one);
        const matrix = one.getScreenCTM() as DOMMatrix;
        const [from, to] = [one.getPointAtLength(0), one.getPointAtLength(one.getTotalLength())].map(point => point.matrixTransform(matrix)).map(point => (across ? point.x : point.y));
        one.remove();
        return { from: from ?? 0, to: to ?? 0 };
      }));
      const choice = middle(steps.find(step => step.dataset.kind === "decision") as HTMLElement);
      const branches = steps.filter(step => step.dataset.lane !== undefined).map(middle);
      const count = (at: number) => parts.filter(part => part.from < at && part.to > at).length;
      const gaps = places.slice(1).map((place, i) => ({ at: ((places[i] ?? 0) + place) / 2, lines: count(((places[i] ?? 0) + place) / 2) }));
      return {
        before: gaps.filter(gap => gap.at < choice).map(gap => gap.lines),
        parted: gaps.some(gap => gap.at > choice && gap.lines > 1),
        after: gaps.filter(gap => gap.at > Math.max(...branches) + 2).slice(1).map(gap => gap.lines),
      };
    }),
  );

const WIDTHS = [320, 360, 390, 430, 600, ...Array.from({ length: 30 }, (_, i) => Math.min(1920, 768 + i * 40))];
for (const lang of ["vi", "en"]) {
  for (const touch of [false, true]) {
    test(`samples at every width, ${lang}, ${touch ? "finger" : "mouse"}`, async ({ browser }) => {
      test.setTimeout(120_000);
      const context = await browser.newContext({ hasTouch: touch, isMobile: touch });
      const page = await context.newPage();
      await open(page, { lang });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        expect.soft(await faults(page), `${width} px`).toEqual([]);
        for (const { before, parted, after } of await crossings(page)) {
          expect.soft(before.every(count => count === 1) && before.length > 0, `${width} px: ${before} lines before the choice`).toBe(true);
          expect.soft(parted, `${width} px: parts at the choice`).toBe(true);
          expect.soft(after.every(count => count === 1), `${width} px: ${after} lines after the branches`).toBe(true);
        }
      }
      await context.close();
    });
  }
}

test("large text gets the upright form", async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(".hero-across").first()).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await expect(page.locator(".hero-across").first()).toBeHidden();
  expect(await faults(page)).toEqual([]);
});

for (const lang of ["vi", "en"]) {
  test(`large text on a phone keeps its words whole, ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, { lang });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    // A word of 15 letters has no room beside the route at this size.
    expect((await faults(page)).filter(fault => !/"[^"]{15,}" is split$/.test(fault))).toEqual([]);
  });
}
