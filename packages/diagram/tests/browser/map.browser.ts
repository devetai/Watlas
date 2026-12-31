/** What only a browser can show: real touches, wheel, keys, colors that the system forces, large text. */
import { type CDPSession, expect, type Page, test } from "@playwright/test";
import type { Drawing } from "./lab";

const ID = "article-performance-review";
const PHONE = { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true };

test.beforeEach(async ({ page }) => {
  await page.goto(new URL("./dist/index.html", import.meta.url).href);
});

/** `steps`: how far one way was followed, from 1; `all`: finished. */
async function draw(page: Page, id: string, options: Drawing & { steps?: number | "all" } = {}) {
  await page.evaluate(
    ([name, { steps, ...rest }]) => {
      const session = steps === "all" ? window.lab.sessions(name).at(-1) : steps ? window.lab.follow(name, steps, [1]) : null;
      window.lab.clear();
      window.lab.draw(name, { session, ...rest });
    },
    [id, options] as const,
  );
  await settle(page);
}
const settle = (page: Page) => page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 30)))));
const button = (page: Page, name: string) => page.locator(".wm-tools").getByRole("button", { name, exact: true });

/** What a person can see of the map now. */
const seen = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector(".wm-canvas") as HTMLElement;
    const map = canvas.firstElementChild as HTMLElement;
    const frame = canvas.getBoundingClientRect();
    const rows = [...map.children].map(row => row.getBoundingClientRect());
    const whole = (r: DOMRect) => r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1;
    const active = document.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
    return {
      scale: new DOMMatrix(getComputedStyle(map).transform).a,
      left: canvas.scrollLeft,
      top: canvas.scrollTop,
      end: canvas.scrollHeight - canvas.clientHeight,
      first: (rows[0]?.top ?? 0) >= frame.top - 1,
      last: (rows.at(-1)?.bottom ?? 0) <= frame.bottom + 1,
      every: rows.every(r => r.top >= frame.top - 1 && r.bottom <= frame.bottom + 1 && r.left >= frame.left - 1 && r.right <= frame.right + 1),
      viewed: !!active && active.top >= frame.top - 1 && active.bottom <= frame.bottom + 1,
      tools: whole(frame) && [...document.querySelectorAll(".wm-tools button")].every(tool => whole(tool.getBoundingClientRect())),
      page: scrollY + (document.querySelector("dialog")?.scrollTop ?? 0),
      sideways: document.documentElement.scrollWidth - innerWidth,
    };
  });

type Finger = { x: number; y: number; id?: number };
const send = (cdp: CDPSession, type: "touchStart" | "touchMove" | "touchEnd", touchPoints: Finger[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });

/** A finger that moves slowly enough to be a drag and stops before it lifts. */
async function swipe(page: Page, x: number, y: number, dx: number, dy: number) {
  const cdp = await page.context().newCDPSession(page);
  await send(cdp, "touchStart", [{ x, y }]);
  for (let i = 1; i <= 12; i++) {
    await send(cdp, "touchMove", [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }]);
    await page.waitForTimeout(12);
  }
  await page.waitForTimeout(60);
  await send(cdp, "touchEnd", []);
  await page.waitForTimeout(200);
  await cdp.detach();
}
/** Sent without waiting in between, so that a slow computer does not make two single taps of it. */
async function doubleTap(page: Page, x: number, y: number) {
  const cdp = await page.context().newCDPSession(page);
  await Promise.all([send(cdp, "touchStart", [{ x, y }]), send(cdp, "touchEnd", []), send(cdp, "touchStart", [{ x, y }]), send(cdp, "touchEnd", [])]);
  await page.waitForTimeout(250);
  await cdp.detach();
}
async function pinch(page: Page, x: number, y: number, from: number, to: number) {
  const cdp = await page.context().newCDPSession(page);
  const at = (half: number): Finger[] => [{ x: x - half, y, id: 0 }, { x: x + half, y, id: 1 }];
  await send(cdp, "touchStart", at(from).slice(0, 1));
  await send(cdp, "touchStart", at(from));
  for (let i = 1; i <= 8; i++) await send(cdp, "touchMove", at(from + ((to - from) * i) / 8));
  await send(cdp, "touchEnd", []);
  await page.waitForTimeout(150);
  await cdp.detach();
}
const place = async (page: Page) => (await page.locator(".wm-canvas").boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };

test("a press opens a step once, a drag opens nothing", async ({ page }) => {
  await draw(page, ID);
  await page.locator("[data-id]").nth(3).click();
  expect(await page.evaluate(() => window.lab.calls)).toEqual([await page.locator("[data-id]").nth(3).getAttribute("data-id")]);
  for (let i = 0; i < 5; i++) await button(page, "Phóng to").click();
  await page.evaluate(() => { window.lab.calls.length = 0; });
  const before = await seen(page);
  const box = await place(page);
  await page.mouse.move(box.x + 300, box.y + 300);
  await page.mouse.down();
  await page.mouse.move(box.x + 240, box.y + 220, { steps: 6 });
  await page.mouse.up();
  const after = await seen(page);
  expect([after.left - before.left, after.top - before.top]).toEqual([60, 80]);
  expect(await page.evaluate(() => window.lab.calls)).toEqual([]);
});

test("zooms with buttons, double press and the wheel", async ({ page }) => {
  await draw(page, ID);
  expect((await seen(page)).scale).toBe(1);
  await button(page, "Phóng to").click();
  expect((await seen(page)).scale).toBeCloseTo(1.2);
  for (let i = 0; i < 9; i++) await button(page, "Phóng to").click();
  expect((await seen(page)).scale).toBe(2);
  await button(page, "Vừa khung").click();
  expect(await seen(page)).toMatchObject({ every: true });
  for (let i = 0; i < 40; i++) await button(page, "Thu nhỏ").click();
  expect((await seen(page)).scale).toBeCloseTo(0.004);
  await draw(page, ID);
  const box = await place(page);
  await page.mouse.dblclick(box.x + 6, box.y + 60);
  expect((await seen(page)).scale).toBe(2);
  await button(page, "Vừa khung").click();
  const fitted = (await seen(page)).scale;
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -200);
  await page.keyboard.up("Control");
  await settle(page);
  expect((await seen(page)).scale).toBeGreaterThan(fitted * 1.2);
});

for (const [height, text] of [[720, 100], [768, 100], [900, 200]] as const) {
  test(`every row can be reached with the wheel at ${height} px and ${text}% text`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height });
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}%`; }, text);
    const lost: string[] = [];
    const cut: string[] = [];
    for (const id of await page.evaluate(() => window.lab.ids.vi)) {
      await draw(page, id, { steps: "all" });
      const begun = await seen(page);
      if (!begun.tools || !begun.viewed) lost.push(`${id} opens badly`);
      const box = await place(page);
      await page.mouse.move(box.x + 200, box.y + box.height / 2);
      await page.mouse.wheel(0, -9000);
      await page.waitForTimeout(40);
      if (!(await seen(page)).first) lost.push(`${id} top`);
      await page.mouse.wheel(0, 9000);
      await page.waitForTimeout(40);
      if (!(await seen(page)).last) lost.push(`${id} end`);
      const narrow = await page.evaluate(() => [...document.querySelectorAll(".wm li *:not(.said)")].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).length);
      if (narrow) cut.push(id);
    }
    expect(lost).toEqual([]);
    expect(cut).toEqual([]);
  });
}

test("a map that goes on shows it at its edge", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 520 });
  await draw(page, ID);
  const edge = () => page.locator(".wm-canvas").evaluate(async canvas => ({ scrolls: canvas.scrollHeight > canvas.clientHeight + 1, layers: getComputedStyle(canvas).backgroundAttachment }));
  expect(await edge()).toEqual({ scrolls: true, layers: "local, local, scroll, scroll" });
});

test("a step in sight opens without moving map or page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 520 });
  await draw(page, ID, { steps: 5 });
  await page.evaluate(() => { document.body.style.minHeight = "3000px"; window.scrollTo(0, 12); });
  const before = await seen(page);
  const ids = await page.evaluate(() => {
    const canvas = (document.querySelector(".wm-canvas") as HTMLElement).getBoundingClientRect();
    return [...document.querySelectorAll<HTMLElement>("[data-id]")].filter(step => step.getBoundingClientRect().top >= canvas.top && step.getBoundingClientRect().bottom <= canvas.bottom).map(step => step.dataset.id ?? "");
  });
  expect(ids.length).toBeGreaterThan(2);
  for (const id of ids) {
    await page.locator(`[data-id="${id}"]`).click();
    await page.evaluate(([name, view]) => window.lab.draw(name, { session: window.lab.follow(name, 5, [1]), view }), [ID, id] as const);
    await settle(page);
    expect(await seen(page)).toMatchObject({ top: before.top, page: before.page, viewed: true });
  }
  // A step that is out of sight is brought in, by the canvas alone.
  await page.evaluate(name => window.lab.draw(name, { session: window.lab.follow(name, 5, [1]), view: "end" }), ID);
  await settle(page);
  const after = await seen(page);
  expect(after).toMatchObject({ page: before.page, viewed: true });
  expect(after.top).toBeGreaterThan(before.top);
});

test("a new width keeps the scale of the reader and the step on screen", async ({ page }) => {
  await draw(page, ID, { steps: 7 });
  for (let i = 0; i < 2; i++) await button(page, "Phóng to").click();
  const { scale } = await seen(page);
  for (const width of [420, 340, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    await settle(page);
    expect(await seen(page)).toMatchObject({ scale, viewed: true });
  }
  // Hidden with its view and shown again: a first view, as the browser forgets where a hidden part was scrolled to.
  const show = (display: string) => page.locator("#root").evaluate((root, value) => { root.style.display = value; }, display);
  await show("none");
  await settle(page);
  await show("");
  await settle(page);
  expect(await seen(page)).toMatchObject({ scale: 1, viewed: true });
});

test("the open legend takes its room from the map", async ({ page }) => {
  for (const dialog of [false, true]) {
    await draw(page, ID, { steps: 7, dialog });
    await page.locator("summary").click();
    await settle(page);
    const legend = await page.locator(".wm-key").boundingBox();
    expect((legend?.y ?? 0) + (legend?.height ?? 999)).toBeLessThanOrEqual(720);
    expect(await seen(page)).toMatchObject({ tools: true });
    expect((await place(page)).height).toBeGreaterThan(300);
  }
});

test("the page goes on when the map is at its end", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 520 });
  await draw(page, ID);
  await page.evaluate(() => { document.body.style.minHeight = "3000px"; });
  const box = await place(page);
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(200);
  const first = await seen(page);
  expect([first.top > 0, first.page]).toEqual([true, 0]);
  for (let i = 0; i < 14; i++) {
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(70);
  }
  expect((await seen(page)).page).toBeGreaterThan(0);
});

for (const [width, enlarged, id] of [[1280, false, ID], [1280, true, ID], [1280, false, "any-30-2"], [390, true, ID]] as const) {
  test(`keys: ${id} at ${width} px${enlarged ? ", enlarged" : ""}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await draw(page, id, { overview: width < 900 });
    if (enlarged) for (let i = 0; i < 4; i++) await button(page, "Phóng to").click();
    const names = await page.locator("[data-id]").evaluateAll(steps => steps.map(step => step.getAttribute("data-id")));
    await button(page, "Vừa khung").focus();
    if (enlarged) await expect.poll(async () => (await seen(page)).scale).toBeGreaterThan(1.5);
    for (const name of names) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const step = document.activeElement as HTMLElement;
        const [a, b] = [step.getBoundingClientRect(), (document.querySelector(".wm-canvas") as HTMLElement).getBoundingClientRect()];
        const style = getComputedStyle(step);
        return {
          id: step.dataset.id,
          ring: style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) >= 2,
          visible: a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.left >= b.left - 1 && a.left < b.right - 40,
        };
      });
      expect(focus).toEqual({ id: name, ring: true, visible: true });
    }
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await page.evaluate(() => window.lab.calls)).toEqual([names.at(-1), names.at(-1)]);
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.closest(".wm-canvas") === null)).toBe(true);
  });
}

test("no page scrolls sideways and words stay readable", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    for (const text of [100, 200]) {
      for (const id of [ID, "local-model-trial", "any-100-3"]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(size => { document.documentElement.style.fontSize = `${size}%`; }, text);
        await draw(page, id, { overview: width < 900 });
        const smallest = await page.locator(".wm :is(small, em, .wm-name)").evaluateAll(words => Math.min(...words.map(word => Number.parseFloat(getComputedStyle(word).fontSize))));
        const { scale, sideways } = await seen(page);
        expect(sideways, `${id} ${width} ${text}`).toBeLessThanOrEqual(0);
        expect(smallest * scale, `${id} ${width} ${text}`).toBeGreaterThanOrEqual(11.99);
      }
    }
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`contrast and marks, ${theme}`, async ({ page }) => {
    await page.evaluate(name => { document.documentElement.dataset.theme = name; }, theme);
    for (const steps of [0, 4, 7, "all"] as const) {
      await draw(page, ID, { steps, view: "start" });
      const faults = await page.evaluate(() => {
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
        const rgb = (color: string) => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data];
        };
        const light = (color: number[]) =>
          color.slice(0, 3).reduce((sum, value, i) => sum + (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4) * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
        const ground = (element: Element | null): number[] => {
          const color = element ? rgb(getComputedStyle(element).backgroundColor) : [255, 255, 255, 255];
          return color[3] === 255 || !element ? color : ground(element.parentElement);
        };
        const ratio = (color: string, element: Element) => {
          const [a, b] = [light(rgb(color)), light(ground(element))];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        };
        const words = [...document.querySelectorAll(".wm-box :is(span, small, em, li, button)")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent?.trim()));
        const lines = [...document.querySelectorAll(".wm .wm-way, .wm .node")];
        return [
          ...words.filter(e => ratio(getComputedStyle(e).color, e) < 4.5).map(e => e.textContent),
          ...lines.filter(e => ratio(getComputedStyle(e).stroke, e) < 3).map(e => e.getAttribute("data-state")),
        ];
      });
      expect(faults).toEqual([]);
    }
    await draw(page, ID, { steps: 7 });
    const styles = await page.evaluate(() => {
      const line = (state: string) => {
        const element = document.querySelector(`.wm-way[data-state=${state}]`);
        const style = element && getComputedStyle(element);
        return style && [Number.parseFloat(style.strokeWidth), style.strokeDasharray];
      };
      return { done: line("done"), next: line("next"), alternative: line("alternative"), unavailable: line("unavailable"), halo: document.querySelectorAll(".wm .halo").length };
    });
    expect(styles).toEqual({ done: [6, "none"], next: [3, "none"], alternative: [1.5, "6px, 4px"], unavailable: [1.25, "1.5px, 4px"], halo: 1 });
  });
}

/** Root size, and the least height and width of everything that can be pressed. */
const targets = (page: Page) =>
  page.evaluate(() => {
    const boxes = [...document.querySelectorAll(".wm-box :is(button, summary)")].map(target => target.getBoundingClientRect());
    return { root: getComputedStyle(document.documentElement).fontSize, least: Math.min(...boxes.flatMap(box => [box.height, box.width])) };
  });

test("targets have 37.5 px for a mouse on a wide screen", async ({ page }) => {
  await draw(page, ID, { steps: 7 });
  const { root, least } = await targets(page);
  expect(root).toBe("15px");
  expect(least).toBeCloseTo(37.5, 1);
  await page.setViewportSize({ width: 900, height: 720 });
  expect((await targets(page)).least).toBeGreaterThanOrEqual(43.9);
});

for (const [name, viewport] of [["phone", PHONE.viewport], ["wide tablet", { width: 1280, height: 800 }]] as const) {
  test.describe(name, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });
    test("targets have 44 px for a finger", async ({ page }) => {
      for (const dialog of [false, true]) {
        await draw(page, ID, { steps: 7, dialog });
        const { root, least } = await targets(page);
        expect(root).toBe("16px");
        expect(least).toBeGreaterThanOrEqual(43.9);
      }
    });
  });
}

test.describe("forced colors", () => {
  test.use({ contextOptions: { forcedColors: "active", reducedMotion: "reduce" } });
  test("state, place and the step on screen stay visible", async ({ page }) => {
    await draw(page, ID, { steps: 7, view: "start" });
    const look = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      const system = (name: string) => {
        probe.style.color = name;
        return getComputedStyle(probe).color;
      };
      const style = (selector: string) => getComputedStyle(document.querySelector(selector) as Element);
      return {
        shown: style('.wm [aria-pressed="true"]').outlineStyle,
        others: style('.wm [aria-pressed="false"]').outlineStyle,
        done: style(".wm-way[data-state=done]").stroke === system("CanvasText"),
        gone: style(".wm-way[data-state=alternative]").stroke === system("GrayText"),
        dashed: style(".wm-way[data-state=alternative]").strokeDasharray !== "none",
        filled: style(".wm .node[data-state=done]").fill === system("CanvasText"),
        here: style(".wm .node[data-state=active]").stroke === system("Highlight"),
        frame: style(".wm-canvas").borderTopStyle,
        moving: document.getAnimations().length,
      };
    });
    expect(look).toEqual({ shown: "solid", others: "none", done: true, gone: true, dashed: true, filled: true, here: true, frame: "solid", moving: 0 });
  });
});

test.describe("dialog on a phone", () => {
  test.use(PHONE);
  for (const [name, steps] of [["started", 1], ["under way", 6], ["finished", "all"]] as const) {
    test(`${name}: moves, enlarges and never holds the reader`, async ({ page }) => {
      await draw(page, ID, { steps, dialog: true });
      const opened = await seen(page);
      expect(opened).toMatchObject({ scale: 1, tools: true, viewed: true });
      const box = await place(page);
      const [low, high] = [box.y + box.height * 0.75, box.y + 40];
      const far = box.height * 0.6;
      for (let i = 0; i < 6; i++) await swipe(page, 200, low, 0, -far);
      expect(await seen(page)).toMatchObject({ last: true });
      for (let i = 0; i < 8; i++) await swipe(page, 200, high, 0, far);
      expect(await seen(page)).toMatchObject({ first: true, tools: true });

      await swipe(page, 200, low, 0, -120);
      await doubleTap(page, box.x + 6, box.y + 200);
      const large = await seen(page);
      expect(large).toMatchObject({ scale: 2, tools: true });
      // Chrome keeps a steep movement on one axis, as on every page: so first sideways, then down.
      await swipe(page, 330, low, -200, 0);
      await swipe(page, 200, low, 0, -200);
      const moved = await seen(page);
      expect(moved.left).toBeGreaterThan(large.left + 100);
      expect(moved.top).toBeGreaterThan(large.top + 100);
      for (let i = 0; i < 12; i++) await swipe(page, 200, high, 0, far);
      expect(await seen(page)).toMatchObject({ top: 0, tools: true });

      await button(page, "Vừa khung").tap();
      await settle(page);
      const fitted = await seen(page);
      expect(fitted).toMatchObject({ every: true, tools: true });
      await pinch(page, 195, box.y + 200, 40, 100);
      expect((await seen(page)).scale).toBeGreaterThan(fitted.scale * 1.5);
      expect(await page.evaluate(() => visualViewport?.scale)).toBe(1);
      for (let i = 0; i < 12; i++) await button(page, "Thu nhỏ").tap();
      expect(await seen(page)).toMatchObject({ every: true });
      expect((await seen(page)).scale).toBeCloseTo(fitted.scale, 2);
    });
  }
});
