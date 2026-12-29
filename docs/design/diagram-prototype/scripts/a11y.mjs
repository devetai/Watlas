// Press, zoom, pan, keyboard, names, contrast, forced colors, 200% text, five widths.  
//   node docs/design/diagram-prototype/scripts/a11y.mjs [--site=<folder of size.mjs>/C]
// With --site also in the real page: the column beside a step, and the dialog on a phone with real touches. Without it that part is not run.
// Own code. axe is checked by axe-map.mjs, because it is not installed in the repository.
import { spawn } from "node:child_process";
import { join, resolve } from "node:path";
import { browser, few, lab, labPage, report } from "./lab.mjs";
const t = report("a11y"), chrome = await browser(), page = await labPage(chrome), id = "article-performance-review";
const settle = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30)))));
const draw = async (p, name, options = {}) => { await p.evaluate(([n, o]) => { window.lab.clear(); window.lab.calls.length = 0; window.lab.draw("C", n, o); }, [name, options]); await settle(p); };
const state = p => p.evaluate(() => { const c = document.querySelector(".diagram-canvas"), m = c.firstElementChild, v = new DOMMatrix(getComputedStyle(m).transform); return { zoom: v.a, x: c.scrollLeft, y: c.scrollTop, page: scrollY, endX: c.scrollWidth - c.clientWidth, endY: c.scrollHeight - c.clientHeight, side: document.documentElement.scrollWidth - innerWidth, width: c.clientWidth, height: c.clientHeight, tall: m.offsetHeight }; });
const inside = (p, sel) => p.evaluate(s => { const e = document.querySelector(s), a = e.getBoundingClientRect(), c = document.querySelector(".diagram-canvas").getBoundingClientRect(); return a.top >= c.top - 1 && a.bottom <= c.bottom + 1 && a.left >= c.left - 1 && a.left < c.right - 40 && a.top >= -1 && a.bottom <= innerHeight + 1; }, sel);
/** Rows that are fully inside the canvas, and whether buttons and canvas are on the screen. */
const visible = p => p.evaluate(() => { const c = document.querySelector(".diagram-canvas"), b = c.getBoundingClientRect(), on = r => r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1, rows = [...document.querySelectorAll(".watlas-map li")].map(l => l.getBoundingClientRect()); return { rows: rows.length, in: rows.filter(r => r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.left >= b.left - 1 && r.right <= b.right + 1).length, last: rows.at(-1).bottom <= b.bottom + 1, first: rows[0].top >= b.top - 1, buttons: [...document.querySelectorAll(".diagram-controls button")].every(e => on(e.getBoundingClientRect())), canvas: on(b) }; });
/** A finger that moves slowly enough to be a drag and stops before it lifts. */
const finger = async (p, x, y, dx, dy) => { const cdp = await p.context().newCDPSession(p), send = (type, ...touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints }); await send("touchStart", { x, y }); for (let i = 1; i <= 12; i++) { await send("touchMove", { x: x + dx * i / 12, y: y + dy * i / 12 }); await p.waitForTimeout(12); } await p.waitForTimeout(60); await send("touchEnd"); await p.waitForTimeout(200); await cdp.detach(); };
/** Sent without waiting in between, so that a slow computer does not make two single taps of it. */
const twice = async (p, x, y) => { const cdp = await p.context().newCDPSession(p), send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints }); await Promise.all([send("touchStart", [{ x, y }]), send("touchEnd", []), send("touchStart", [{ x, y }]), send("touchEnd", [])]); await p.waitForTimeout(250); await cdp.detach(); };
const pinch = async (p, x, y, from, to) => { const cdp = await p.context().newCDPSession(p), at = d => [{ x: x - d, y, id: 0 }, { x: x + d, y, id: 1 }], send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints }); await send("touchStart", [{ x: x - from, y, id: 0 }]); await send("touchStart", at(from)); for (let i = 1; i <= 8; i++) await send("touchMove", at(from + (to - from) * i / 8)); await send("touchEnd", []); await p.waitForTimeout(150); await cdp.detach(); };
const button = (p, name) => p.locator(".diagram-controls").getByRole("button", { name, exact: true });

// 4. Press
await draw(page, id);
await page.locator('[data-id]').nth(3).click();
let calls = await page.evaluate(() => [...window.lab.calls]);
t.check(calls.length === 1 && calls[0] === await page.locator("[data-id]").nth(3).getAttribute("data-id"), `one press, calls ${calls}`);

// 5. Zoom and pan
let s = await state(page); t.check(s.zoom === 1 && (await visible(page)).in === 12, `first view ${JSON.stringify(s)}`);
await button(page, "Phóng to").click(); let z = await state(page); t.check(Math.abs(z.zoom - 1.2) < .001, "in");
for (let i = 0; i < 9; i++) await button(page, "Phóng to").click(); z = await state(page); t.check(z.zoom === 2, `most ${z.zoom}`);
await page.evaluate(() => { window.lab.calls.length = 0; });
let box = await page.locator(".diagram-canvas").boundingBox(); await page.mouse.move(box.x + 300, box.y + 300); await page.mouse.down(); await page.mouse.move(box.x + 200, box.y + 180, { steps: 6 }); await page.mouse.up();
let d = await state(page); t.check(d.x - z.x === 100 && d.y - z.y === 120, `drag moved ${d.x - z.x}, ${d.y - z.y}`);
t.check((await page.evaluate(() => window.lab.calls.length)) === 0, "a drag that begins on a step opens it");
await button(page, "Vừa khung").click(); s = await state(page); t.check(s.zoom === 1 && (await visible(page)).in === 12 && !s.x && !s.y, `fit ${JSON.stringify(s)}`);
for (let i = 0; i < 40; i++) await button(page, "Thu nhỏ").click(); s = await state(page); t.check(s.zoom <= .0041, `least ${s.zoom}`);
await button(page, "Vừa khung").click(); await page.mouse.dblclick(box.x + 60, box.y + 40); s = await state(page); t.check(s.zoom === 2, "two presses beside a name enlarge");
await button(page, "Vừa khung").click(); await page.mouse.move(box.x + 300, box.y + 200); await page.keyboard.down("Control"); await page.mouse.wheel(0, -200); await page.keyboard.up("Control"); await settle(page); s = await state(page); t.check(s.zoom > 1.2, `wheel with Ctrl: ${s.zoom}`);
await button(page, "Vừa khung").click(); await page.mouse.move(box.x + 300, box.y + 200); await page.evaluate(() => { document.body.style.minHeight = "3000px"; }); const before = await state(page); await page.mouse.wheel(0, 200); await page.waitForTimeout(200); s = await state(page); t.check(s.page > before.page && s.zoom === before.zoom, "wheel scrolls the page over a map that fits");
await page.evaluate(() => scrollTo(0, 0)); await page.setViewportSize({ width: 1280, height: 520 }); await draw(page, id); await page.mouse.move(300, 300); await page.mouse.wheel(0, 100); await page.waitForTimeout(200); const own = await state(page);
for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(80); } s = await state(page); t.check(own.y > 0 && own.page === 0 && s.y >= s.endY - 1 && s.page > 0, `a taller map scrolls first, then the page: ${own.y}/${own.page}, then ${s.y} of ${s.endY}/${s.page}`);
await button(page, "Vừa khung").click(); await settle(page); t.check((await visible(page)).in === 12, "fit shows every row of a taller map"); await page.setViewportSize({ width: 1280, height: 900 }); await page.evaluate(() => { scrollTo(0, 0); document.body.style.minHeight = ""; });
// A long map: the step on screen is brought into view and the page stays.
await page.evaluate(() => { document.getElementById("root").style.marginTop = "0"; }); await draw(page, "any-60-2");
const last = await page.locator("[data-id]").last().getAttribute("data-id");
await page.evaluate(v => window.lab.draw("C", "any-60-2", { view: v }), last); await settle(page); s = await state(page); t.check(await inside(page, `[data-id="${last}"]`) && s.page === 0, "step on screen is in view");

// The column beside a step: every row of every finished workflow can be reached, the buttons stay in view.
const { follow, everySession } = lab();
for (const [height, text] of few ? [[720, 100]] : [[720, 100], [768, 100], [900, 200]]) {
  await page.setViewportSize({ width: 446, height }); await page.evaluate(x => { document.documentElement.style.fontSize = `${x}%`; }, text); const ids = await page.evaluate(() => window.lab.ids.vi); let lost = [], scrolled = 0;
  for (const name of few ? ids.filter((_, i) => i % 9 === 0) : ids) { await page.evaluate(n => { window.lab.clear(); window.lab.draw("C", n, { session: window.lab.sessions(n).at(-1) }); }, name); await settle(page); const end = await visible(page); await page.mouse.move(200, height / 2); s = await state(page); if (s.endY > 0) scrolled++; await page.mouse.wheel(0, -5000); await page.waitForTimeout(40); const top = await visible(page); await page.mouse.wheel(0, 5000); await page.waitForTimeout(40); const low = await visible(page); if (!top.first || !low.last || !end.last || !end.buttons || !end.canvas) lost.push(name); }
  t.check(!lost.length, `finished, ${height}px, ${text}%: rows out of reach in ${lost.length}: ${lost.slice(0, 3)}`); t.note(`finished workflows, 446 × ${height}, ${text}%: ${scrolled} scroll in the canvas`);
}
await page.evaluate(() => { document.documentElement.style.fontSize = ""; }); await page.setViewportSize({ width: 1280, height: 900 });

// Phone, with real touches: names at full size, the finger moves map and page, zooming out ends in the whole map.
const phone = await labPage(chrome, { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
await draw(phone, id, { overview: true }); await phone.evaluate(() => { document.body.style.minHeight = "2000px"; }); s = await state(phone); let v = await visible(phone); t.check(s.zoom === 1 && v.buttons && v.canvas && s.endY > 0, `phone: first view ${JSON.stringify({ ...s, ...v })}`);
box = await phone.locator(".diagram-canvas").boundingBox(); await finger(phone, 200, box.y + 300, 0, -150); s = await state(phone); t.check(s.y > 100 && s.page === 0, `phone: finger moves the map ${s.y}`);
await twice(phone, box.x + 20, box.y + 160); await settle(phone); const big = await state(phone); t.check(big.zoom === 2, `phone: two taps ${big.zoom}`);
await finger(phone, 300, box.y + 300, -160, -160); s = await state(phone); v = await visible(phone); t.check(s.x > big.x + 80 && s.y > big.y + 80 && v.buttons, `phone: finger moves the large map in both directions, ${s.x - big.x}, ${s.y - big.y}`);
for (let i = 0; i < 12; i++) await finger(phone, 200, box.y + 60, 0, 330); s = await state(phone); t.check(s.y === 0, `phone: the top can be reached again ${s.y}`);
for (let i = 0; i < 14; i++) await finger(phone, 200, box.y + 380, 0, -330); s = await state(phone); t.check(s.y >= s.endY - 1 && s.page > 100, `phone: at the end the page goes on, map ${s.y} of ${s.endY}, page ${s.page}`); await phone.evaluate(() => scrollTo(0, 0));
for (let i = 0; i < 9; i++) await button(phone, "Thu nhỏ").tap(); s = await state(phone); v = await visible(phone); t.check(v.in === v.rows && s.zoom < 1 && s.zoom > .3, `phone: zooming out ends in the whole map ${JSON.stringify({ zoom: s.zoom, ...v })}`);
await pinch(phone, 200, box.y + 200, 40, 90); const wide = await state(phone); t.check(wide.zoom > s.zoom * 1.8, `phone: two fingers enlarge ${s.zoom} to ${wide.zoom}`); await pinch(phone, 200, box.y + 200, 90, 50); s = await state(phone); t.check(s.zoom < wide.zoom * .75, `phone: two fingers reduce ${wide.zoom} to ${s.zoom}`);

// 6. Widths and 200% text
for (const width of few ? [320, 1440] : [320, 390, 768, 1440, 1920]) for (const text of [100, 200]) for (const [name, options] of [[id, {}], ["local-model-trial", {}], ["any-100-3", {}]]) {
  await page.setViewportSize({ width, height: 900 }); await page.evaluate(x => { document.documentElement.style.fontSize = `${x}%`; }, text); await draw(page, name, { ...options, overview: width < 900 });
  const small = await page.evaluate(() => { const zoom = new DOMMatrix(getComputedStyle(document.querySelector(".watlas-map ol")).transform).a; return Math.min(...[...document.querySelectorAll(".watlas-map li :is(span, small, em)")].filter(e => e.textContent).map(e => parseFloat(getComputedStyle(e).fontSize))) * zoom; });
  s = await state(page); t.check(s.side <= 0, `${name} ${width}px ${text}%: page scrolls sideways by ${s.side}`); t.check(small >= 11.99, `${name} ${width}px ${text}%: smallest words ${small.toFixed(1)} px`);
  const cut = await page.evaluate(() => [...document.querySelectorAll(".watlas-map li *:not(.map-said)")].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).length); t.check(!cut, `${name} ${width}px ${text}%: ${cut} names cut`);
}
await page.evaluate(() => { document.documentElement.style.fontSize = ""; });

// 7. Keyboard, on a map that is taller than its canvas and enlarged
for (const [width, zoomed, name] of [[1280, false, id], [1280, true, id], [1280, false, "any-30-2"], [390, true, id]]) {
  await page.setViewportSize({ width, height: 900 }); await draw(page, name, { overview: width < 900 }); if (zoomed) for (let i = 0; i < 4; i++) await button(page, "Phóng to").click();
  const names = await page.locator("[data-id]").evaluateAll(l => l.map(e => e.dataset.id)); await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); getSelection().removeAllRanges(); document.body.tabIndex = -1; document.body.focus(); });
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab"); let hidden = 0, faint = 0; const visited = [];
  for (let i = 0; i < names.length; i++) { await page.keyboard.press("Tab"); const f = await page.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e); return { id: e.dataset.id, ring: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 2 }; }); visited.push(f.id); if (!f.ring) faint++; if (!f.id || !await inside(page, `[data-id="${f.id}"]`)) hidden++; }
  t.check(visited.join() === names.join(), `${name}: Tab order`); t.check(!hidden && !faint, `${name} ${width} ${zoomed}: focus hidden ${hidden}, without ring ${faint}`);
  await page.evaluate(() => { window.lab.calls.length = 0; }); await page.keyboard.press("Enter"); await page.keyboard.press("Space"); t.check((await page.evaluate(() => window.lab.calls.length)) === 2, "Enter and Space");
  await page.keyboard.press("Tab"); t.check(await page.evaluate(() => document.activeElement.closest(".watlas-map") === null), "Tab leaves the map");
}

// The step on screen has a mark that is no color of words, and lines differ by width.
await page.setViewportSize({ width: 1280, height: 900 }); await page.evaluate(n => { window.lab.clear(); window.lab.draw("C", n, { session: window.lab.follow(n, 5, [1]), view: "start" }); }, id); await settle(page);
const marks = await page.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)), w = s => { const e = document.querySelector(`.map-lines .${s}`); return e && parseFloat(getComputedStyle(e).strokeWidth); }, shown = c('[aria-pressed="true"]'), other = c('[aria-pressed="false"]'); return { ring: shown.boxShadow !== "none" && shown.boxShadow !== other.boxShadow || shown.outlineStyle !== "none" && other.outlineStyle === "none", edge: shown.boxShadow, walked: w("walked"), available: w("available"), dead: [...document.querySelectorAll(".map-lines .inactive")].map(e => getComputedStyle(e).strokeDasharray), halo: document.querySelectorAll(".map-halo").length, words: [...document.querySelectorAll(".watlas-map li small")].every(e => e.getBoundingClientRect().width > 8 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) }; });
t.check(marks.ring && /px 2px inset|inset/.test(marks.edge), `mark of the shown step ${JSON.stringify(marks)}`); t.check(marks.halo === 1 && marks.words, "sign of the active step, words of states");
await page.evaluate(n => { window.lab.draw("C", n, { session: window.lab.follow(n, 7, [1]) }); }, id); await settle(page);
const widths = await page.evaluate(() => Object.fromEntries(["walked", "chosen", "inactive"].map(s => { const e = getComputedStyle(document.querySelector(`.map-lines .${s}`)); return [s, [parseFloat(e.strokeWidth), e.strokeDasharray]]; })));
t.check(widths.walked[0] > widths.chosen[0] && widths.chosen[0] > (marks.available ?? 1.5) && widths.inactive[1] !== "none" && widths.walked[1] === "none", `lines by width and dash ${JSON.stringify(widths)}`);

// 8. Names and contrast, light and dark
await page.setViewportSize({ width: 1280, height: 900 });
for (const theme of ["light", "dark"]) for (const steps of [0, 4, 7, 20]) {
  await page.evaluate(x => { document.documentElement.dataset.theme = x; }, theme); await page.evaluate(([n, k]) => { window.lab.clear(); window.lab.draw("C", n, { session: window.lab.follow(n, k, [1]) }); }, [id, steps]); await settle(page);
  const low = await page.evaluate(() => {
    const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), rgb = v => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; }, lum = v => v.slice(0, 3).reduce((s, x, i) => s + ((x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i], 0);
    const back = e => { for (; e; e = e.parentElement) { const v = rgb(getComputedStyle(e).backgroundColor); if (v[3] === 255) return v; } return [255, 255, 255, 255]; }, ratio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(b)]; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const out = []; let least = [99, 99];
    for (const e of document.querySelectorAll(".watlas-map :is(span, small, em, button)")) { if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue; const r = ratio(getComputedStyle(e).color, back(e)); least[0] = Math.min(least[0], r); if (r < 4.5) out.push(`${e.textContent.slice(0, 20)} ${r.toFixed(2)}`); }
    for (const e of document.querySelectorAll(".map-lines path, .map-sign g")) { const r = ratio(getComputedStyle(e).stroke, back(e)); least[1] = Math.min(least[1], r); if (r < 3) out.push(`${e.tagName} ${r.toFixed(2)}`); }
    return { out, least };
  });
  t.check(!low.out.length, `${theme} ${steps}: ${low.out.slice(0, 3)}`); if (steps === 7) t.note(`${theme}: least contrast of words ${low.least[0].toFixed(2)}, of signs and lines ${low.least[1].toFixed(2)}`);
}
const tree = await page.locator(".watlas-map").ariaSnapshot(); t.note(`spoken, last lines:\n${tree.split("\n").slice(4, 9).map(l => `    ${l}`).join("\n")}`);
await draw(page, "ai-assisted-development"); const spoken = await page.locator("[data-id]").evaluateAll(l => l.map(e => e.getAttribute("aria-label")));
t.check(spoken.every(l => l.split(", ").length >= 2) && spoken.some(l => l.includes("Nhánh: Phức tạp")), `names: ${spoken.join(" / ")}`);
t.check(await page.locator(".watlas-map svg:not([aria-hidden])").count() === 0, "drawings are hidden from the screen reader");
t.check(await page.evaluate(() => [...document.querySelectorAll(".diagram-controls button")].every(e => e.getBoundingClientRect().height >= 44) && [...document.querySelectorAll("[data-id]")].every(e => e.getBoundingClientRect().height >= 43.9)), "targets of 44 px");

// Forced colors and reduced motion
const forced = await labPage(chrome, { forcedColors: "active", reducedMotion: "reduce" });
await forced.evaluate(n => window.lab.draw("C", n, { session: window.lab.follow(n, 4), view: "start" }), id); await settle(forced);
const look = await forced.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)), probe = document.createElement("i"); document.body.append(probe); const system = n => { probe.style.color = n; return getComputedStyle(probe).color; };
  return { outline: c('[aria-pressed="true"]').outlineStyle, others: c('[aria-pressed="false"]').outlineStyle, line: c(".map-lines path").stroke, sign: c(".completed .map-sign g").fill, link: system("LinkText"), adjust: c(".watlas-map svg").forcedColorAdjust, canvas: system("Canvas"), motion: document.getAnimations().length }; });
t.check(look.outline === "solid" && look.others === "none" && look.line === look.link && look.sign === look.link && look.adjust === "none" && !look.motion, `forced colors ${JSON.stringify(look)}`);
if (process.env.OUT) await forced.screenshot({ path: `${process.env.OUT}/forced.png` });

// The real page.
const site = process.argv.find(x => x.startsWith("--site="))?.slice(7);
if (site) {
  const port = "4386", server = spawn(process.execPath, ["../../scripts/quality/serve-dist.mjs"], { cwd: join(resolve(site), "apps/web"), env: { ...process.env, WATLAS_PREVIEW_PORT: port }, stdio: "ignore" }); await new Promise(r => setTimeout(r, 1200));
  try {
    const { data } = await import("./lab.mjs"), graph = data().vi.find(w => w.id === id), sessions = { started: follow(graph, 1), middle: follow(graph, 6, [2]), finished: everySession(graph).at(-1) };
    const open = async (options, session) => { const context = await chrome.newContext(options), p = await context.newPage(); await p.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, [`watlas:session:v1:${id}`, JSON.stringify(session)]); await p.goto(`http://127.0.0.1:${port}/vi/workflows/${id}/`); await p.locator(".workspace-bar .button").first().waitFor(); return p; };
    for (const [width, height] of [[1280, 720], [1366, 768]]) for (const [name, session] of Object.entries(sessions)) {
      const p = await open({ viewport: { width, height } }, session), where = `site ${width}×${height} ${name}`; await p.locator(".workspace").evaluate(e => e.scrollIntoView()); await p.waitForTimeout(150);
      let a = await visible(p); t.check(await p.locator("[data-id]").count() === 12 && a.buttons && a.canvas, `${where}: ${JSON.stringify(a)}`); const m = await p.locator(".diagram-canvas").boundingBox(); t.check(await inside(p, '[aria-pressed="true"]'), `${where}: step on screen in view`);
      await p.mouse.move(m.x + 200, m.y + 200); await p.mouse.wheel(0, -4000); await p.waitForTimeout(250); await p.locator(".workspace").evaluate(e => e.scrollIntoView()); const top = await visible(p); await p.mouse.move(m.x + 200, m.y + 200);
      const steps = await state(p); if (steps.endY > 0) await p.mouse.wheel(0, steps.endY); await p.waitForTimeout(250); const low = await visible(p); t.check(top.first && low.last, `${where}: every row by wheel, ${JSON.stringify({ top, low, steps })}`); await p.context().close();
    }
    for (const height of [664, 844]) for (const [name, session] of Object.entries(sessions)) {
      const p = await open({ viewport: { width: 390, height }, hasTouch: true, isMobile: true }, session), where = `dialog 390×${height} ${name}`; await p.getByRole("button", { name: "Xem sơ đồ" }).tap(); await p.locator("[data-id]").first().waitFor(); await p.waitForTimeout(250);
      const scroll = () => p.evaluate(() => document.querySelector("dialog").scrollTop); let a = await visible(p), z0 = await state(p); t.check(a.buttons && a.canvas && z0.zoom === 1 && await inside(p, '[aria-pressed="true"]'), `${where}: opens with buttons and step in view ${JSON.stringify(a)}`);
      const m = await p.locator(".diagram-canvas").boundingBox(), y0 = m.y + m.height * .75, up = -m.height * .6;
      for (let i = 0; i < 6; i++) await finger(p, 200, y0, 0, up); a = await visible(p); t.check(a.last && a.buttons, `${where}: the end by finger`);
      for (let i = 0; i < 6; i++) await finger(p, 200, m.y + 40, 0, -up); a = await visible(p); t.check(a.first && a.buttons, `${where}: the top by finger`);
      await finger(p, 200, y0, 0, -225); const before = await state(p); await twice(p, m.x + 14, m.y + 200); await p.waitForTimeout(200); let z = await state(p); a = await visible(p); t.check(z.zoom === 2 && a.buttons && await p.locator("dialog").isVisible(), `${where}: double tap beside a name, ${z.zoom}`);
      // Chrome keeps a steep movement on one axis, as on every page: so first sideways, then down.
      await finger(p, 330, y0, -200, 0); await finger(p, 200, y0, 0, up); const moved = await state(p); t.check(moved.x > z.x + 100 && moved.y > z.y + 100, `${where}: finger moves the large map, ${moved.x - z.x}, ${moved.y - z.y}`);
      for (let i = 0; i < 12; i++) await finger(p, 200, m.y + 40, 0, -up); z = await state(p); t.check(z.y === 0 && await scroll() === 0, `${where}: top of the large map`);
      await button(p, "Vừa khung").tap(); await p.waitForTimeout(150); a = await visible(p); t.check(a.in === a.rows && a.buttons, `${where}: fit shows all ${a.in} of ${a.rows}`);
      await pinch(p, 195, m.y + 200, 40, 100); z = await state(p); t.check(z.zoom > 1.1, `${where}: two fingers ${z.zoom}`); t.check(await p.evaluate(() => visualViewport.scale) === 1, `${where}: the page itself is not enlarged`);
      await p.context().close();
    }
  } finally { server.kill(); }
} else t.note("real page: NOT RUN, give --site=<folder of size.mjs>/C");
t.check(!page.errors.length && !phone.errors.length && !forced.errors.length, `errors ${[...page.errors, ...phone.errors]}`);
await chrome.close(); t.end();
