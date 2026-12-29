// The six flows of INTERACTION_SPEC.md and the cases of the independent reviews (7 to 12) with local Chrome, from the repository root after build.mjs:
//   node docs/design/mockups/flows.mjs [--as=name] [--only=3] [--shots=folder]
// Desktop (1440) and phone (390), Vietnamese and English. Prints one line for each run; exit code 1 when something is wrong.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const flag = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split("=")[1], only = flag("only"), shots = flag("shots"), name = flag("as");
const page = new URL(`app${name ? `.${name}` : ""}.html`, import.meta.url).href, ID = "debug-reproduction"; if (shots) mkdirSync(shots, { recursive: true });
const TEXT = {
  vi: { explore: "Khám phá", find: "loi phan mem", start: "Bắt đầu workflow", complete: "Hoàn thành bước này", finished: "Hoàn thành workflow", branch: "Chọn nhánh", resume: "Tiếp tục từ đây", mine: "Workflow của tôi", other: "English", map: "Sơ đồ quy trình", openMap: "Xem sơ đồ", keep: "Giữ bản ở tab này", pick: "Chọn bản muốn giữ" },
  en: { explore: "Explore", find: "bug", start: "Start workflow", complete: "Complete this step", finished: "Workflow complete", branch: "Choose a branch", resume: "Continue from here", mine: "My workflows", other: "Tiếng Việt", map: "Workflow map", openMap: "Show the map", keep: "Keep the copy in this tab", pick: "copy" },
};
const assert = (ok, text) => { if (!ok) throw new Error(text); };

async function steps({ p, l, phone }) {
  const t = TEXT[l], seen = s => p.locator(s).filter({ visible: true }), button = n => p.getByRole("button", { name: n, exact: true }).filter({ visible: true }).first();
  const at = async part => p.waitForFunction(x => decodeURIComponent(location.hash).includes(x), part, { timeout: 3000 }).catch(() => { throw new Error(`address does not hold "${part}": ${p.url().split("#")[1]}`); });
  const focused = () => p.evaluate(() => { const e = document.activeElement; return `${e?.tagName}:${e?.textContent?.trim().slice(0, 60)}`; }), title = () => seen(".workspace-step h2").innerText();
  const steady = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const wide = async where => { const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(over <= 0, `${where}: page scrolls sideways by ${over} px`); };
  const open = async route => { await p.goto(`${page}?theme=light#/${l}/${route}`); await p.reload(); await p.evaluate(() => document.fonts.ready); };
  /** Does the current step: locked first, then ticked, then done. */
  const work = async () => {
    const before = await title(), choices = seen(".workspace-choices button");
    if (await choices.count()) { await choices.first().click(); await steady(); assert(await title() !== before, `the branch of "${before}" did not open the next step`); return "decision"; }
    const boxes = seen(".workspace-todo input:enabled"), n = await boxes.count(), done = seen(".workspace-todo .workspace-do");
    if (n) { assert(await done.getAttribute("aria-disabled") === "true", `"${before}" is not locked`); await done.click({ force: true }); assert(await title() === before, `the locked button of "${before}" went on`); }
    for (let i = 0; i < n; i++) await boxes.nth(i).check();
    assert(await done.getAttribute("aria-disabled") !== "true", `"${before}" stays locked with every item ticked`);
    await done.click(); await steady(); assert(await title() !== before, `"${before}" did not go on`); assert((await focused()).startsWith("H2:"), `focus after "${before}" is on ${await focused()}`); return "step";
  };
  const begin = async () => { await open(`workflows/${ID}`); await button(t.start).click(); await at("/work"); await seen(".workspace-step h2").waitFor(); };
  return { t, seen, button, at, focused, title, steady, wide, open, work, begin, phone, l, p };
}
const flows = {
  "1 home, explore, detail, start": async s => {
    await s.open(""); await s.wide("home");
    if (s.phone) { await s.p.locator(".menu-button").click(); await s.p.locator("#menu").getByRole("link", { name: s.t.explore, exact: true }).click(); } else await s.p.locator(".nav").getByRole("link", { name: s.t.explore, exact: true }).click();
    await s.at("/explore"); await s.wide("explore"); const first = s.seen("main a[href*='/workflows/']").first(), box = await first.boundingBox(); assert(box && box.y < (s.phone ? 844 : 900), `the first workflow starts at ${Math.round(box?.y ?? -1)} px, below the first screen`);
    await first.click(); await s.at("/workflows/"); await s.wide("detail"); assert(await s.p.evaluate(() => scrollY) === 0, "the detail page does not start at its top");
    await s.button(s.t.start).click(); await s.at("/work"); await s.wide("workspace"); assert(await s.seen(".workspace-step h2").count() === 1, "no step on screen");
  },
  "2 search, result, detail, back": async s => {
    await s.open("about"); if (s.phone) await s.p.locator(".search-open").click(); else await s.p.keyboard.press("/");
    const field = s.p.getByRole("combobox").filter({ visible: true }).first(); assert((await s.focused()).startsWith("INPUT"), "focus is not in the search field"); await field.pressSequentially(s.t.find);
    const options = s.p.getByRole("option"); await options.first().waitFor(); const count = await options.count(); assert(count > 0, "no results");
    if (count > 1) { await s.p.keyboard.press("ArrowDown"); assert(await options.nth(1).getAttribute("aria-selected") === "true", "the arrow does not select the second result"); await s.p.keyboard.press("Home"); }
    const wanted = await options.first().getAttribute("href"); await s.p.keyboard.press("Enter"); await s.at(wanted.slice(1)); assert(!await s.p.locator("dialog[open]").count(), "search stays open");
    await s.p.goBack(); await s.p.locator("dialog[open]").waitFor(); assert(await field.inputValue() === s.t.find, "Back does not bring the query back"); await s.p.keyboard.press("Escape"); await s.steady(); assert(!await s.p.locator("dialog[open]").count(), "Escape does not close search"); await s.at("/about");
    await s.p.locator(".search-open").click(); await s.p.keyboard.press("Escape"); assert(await s.p.evaluate(() => document.activeElement?.matches(".search-open")), "focus does not return to the search button");
  },
  "3 start, decision, checkpoint, complete": async s => {
    await s.begin(); let decisions = 0; for (let i = 0; i < 14 && await s.title() !== s.t.finished; i++) decisions += await s.work() === "decision";
    assert(await s.title() === s.t.finished, "the workflow does not end"); assert(decisions === 1, `${decisions} decisions`); await s.wide("completed"); await s.p.reload(); await s.seen(".workspace-step h2").waitFor(); assert(await s.title() === s.t.finished, "completion is lost after reload");
  },
  "4 my workflows, resume": async s => {
    await s.begin(); await s.work(); const step = await s.title(); if (s.phone) { await s.p.evaluate(() => scrollTo(0, 0)); await s.p.locator(".menu-button").click(); await s.p.locator("#menu").getByRole("link", { name: s.t.mine, exact: true }).click(); } else await s.p.locator(".prefs").getByRole("link", { name: s.t.mine, exact: true }).click();
    await s.at("/my-workflows"); await s.wide("my workflows"); await s.p.getByRole("link", { name: s.t.resume }).first().click(); await s.at("/work"); assert(await s.title() === step, `resumed at "${await s.title()}", not at "${step}"`);
  },
  "5 switch the language and go on": async s => {
    await s.begin(); await s.work(); const boxes = s.seen(".workspace-todo input:enabled"), ticked = await boxes.count() > 0; if (ticked) await boxes.first().check(); const done = await s.seen(".progress-line i[data-state=done]").count(), before = await s.title();
    await s.p.locator(".language").click(); await s.at(`/${s.l === "vi" ? "en" : "vi"}/workflows/${ID}/work`); await s.steady(); assert(await s.title() !== before, "the step is not translated"); if (ticked) assert(await s.seen(".workspace-todo input").first().isChecked(), "the tick is lost"); assert(await s.seen(".progress-line i[data-state=done]").count() === done, "progress differs"); await s.work();
  },
  "6 phone menu, explore, guided workspace": async s => {
    if (!s.phone) return "phone only";
    await s.open(""); const menu = s.p.locator(".menu-button"); await menu.click(); assert(await menu.getAttribute("aria-expanded") === "true", "menu does not open"); await s.p.keyboard.press("Tab"); await s.p.keyboard.press("Escape"); assert(await s.p.evaluate(() => document.activeElement?.matches(".menu-button")), "Escape does not return to the menu button");
    await menu.click(); await s.p.locator("#menu .menu-fields a").nth(1).click(); await s.at("/explore/development"); assert(!await s.p.locator("#menu").isVisible(), "menu stays open"); await s.seen("main a[href*='/workflows/']").first().click(); await s.at("/workflows/");
    await s.begin(); const dock = s.seen(".workspace-dock button"); assert(await dock.count() === 1, "no button at the bottom"); await dock.click(); await s.p.waitForTimeout(150); assert(await s.seen(".workspace-todo input, .workspace-choices button, .workspace-todo .workspace-do").first().evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), "the button at the bottom does not lead to the checklist");
    await s.p.evaluate(() => scrollTo(0, 0)); await s.p.getByRole("button", { name: s.t.openMap }).first().click(); const dialog = s.p.locator("dialog[open]"); await dialog.waitFor(); assert(await dialog.evaluate(d => d.scrollWidth <= innerWidth), "the map is wider than the phone"); const small = await dialog.locator("button").evaluateAll(b => b.filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).length); assert(!small, `${small} buttons of the map are lower than 44 px`);
    await s.p.keyboard.press("Escape"); await s.work();
  },
  "7 reader demo, continue": async s => {
    await s.open("?demo=reader"); const resume = s.seen(".home-resume"), text = await resume.innerText(); await resume.locator("a.button").click(); await s.at("/work"); await s.at("demo="); const step = await s.title(); assert(text.includes(step), `Home names another step than "${step}": ${text.replace(/\s+/g, " ")}`);
    await s.open("my-workflows?demo=filled"); const lead = await s.seen(".my-lead").innerText(); await s.p.getByRole("link", { name: s.t.resume }).first().click(); await s.at("/work"); const mine = await s.title(); assert(lead.includes(mine), `My workflows names another step than "${mine}"`);
  },
  "8 conflict of two tabs": async s => {
    await s.open(`workflows/${ID}/work?demo=conflict`); const keep = s.p.getByRole("button", { name: s.t.keep, exact: true }).filter({ visible: true }).last();
    if (s.phone) { const dock = s.seen(".workspace-dock button"); if (await dock.count()) { assert((await dock.innerText()).includes(s.t.pick), `the button at the bottom says "${await dock.innerText()}"`); await dock.click(); await s.p.waitForTimeout(150); } }
    assert(await keep.evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), "the two answers are not on screen"); await keep.click(); const dialog = s.p.locator("dialog[open]"); await dialog.waitFor(); assert(await s.p.evaluate(() => document.activeElement?.hasAttribute("data-first")), "focus does not start on the safe answer"); await dialog.locator(".button.main").click(); await s.steady(); assert(!await keep.count(), "the conflict stays");
  },
  "9 Home without collisions": async s => {
    await s.open(""); for (const w of s.phone ? [320, 360, 390, 430, 768] : Array.from({ length: 30 }, (_, i) => Math.min(1920, 768 + i * 40))) { await s.p.setViewportSize({ width: w, height: 900 }); for (let f = 0; f < 3; f++) { await s.p.locator(".home-pick button").nth(f).click(); await s.steady();
      const hit = await s.p.evaluate(() => { const box = document.querySelector(".home-plate"), rects = []; const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.data.trim() || e.closest(".said, svg") || !e.checkVisibility()) continue; const r = document.createRange(); r.selectNodeContents(n); const c = e.closest("a, h2"), b = c?.matches(".button") ? c.getBoundingClientRect() : r.getBoundingClientRect(); if (b.width) rects.push({ e: c ?? e, b, t: n.data.trim().slice(0, 30) }); } for (const e of box.querySelectorAll(".step-sign")) if (e.checkVisibility()) { const b = e.getBoundingClientRect(); rects.push({ e, b: { left: b.left + 7, right: b.right - 7, top: b.top + 7, bottom: b.bottom - 7 }, t: "a step" }); }
        // Words: none is split over two lines, and none lies on a line of the route.
        const words = [], texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); for (let n; (n = texts.nextNode());) { const e = n.parentElement; if (e.closest(".said, svg") || !e.checkVisibility()) continue; for (const m of n.data.matchAll(/[^\s\u00a0]+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const parts = [...r.getClientRects()].filter(x => x.width > .5); if (new Set(parts.map(x => Math.round(x.top))).size > 1) return `"${m[0]}" in "${n.data}" is split`; if (e.closest(".home-way") && parts[0]) words.push({ t: n.data, r: parts[0] }); } }
        const grounds = [...box.querySelectorAll(".home-way :is(i, b, span)")].filter(e => getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)").flatMap(e => [...e.getClientRects()]);
        for (const line of box.querySelectorAll(".home-way > svg > path, .home-way > svg > g:not(.shade) > path")) { if (!line.checkVisibility()) continue; const m = line.getScreenCTM(), long = line.getTotalLength(); for (let k = 0; k <= 500; k++) { const q = line.getPointAtLength(long * k / 500).matrixTransform(m); if (grounds.some(b => q.x > b.left && q.x < b.right && q.y > b.top && q.y < b.bottom)) return "the ground of a name hides a line"; const on = words.find(w => q.x > w.r.left && q.x < w.r.right && q.y > w.r.top + 3 && q.y < w.r.bottom - 3); if (on) return `"${on.t}" lies on a line`; } }
        for (let i = 0; i < rects.length; i++) for (let k = i + 1; k < rects.length; k++) { const a = rects[i], c = rects[k]; if (a.e === c.e) continue; const x = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left), y = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top); if (x > 2 && y > 4) return `"${a.t}" and "${c.t}" by ${Math.round(x)} x ${Math.round(y)} px`; } });
      assert(!hit, `${w} px, field ${f + 1}: ${hit}`); await s.wide(`home at ${w}`); } }
  },
  "10 keyboard only, 1 to 4 ways": async s => {
    const ids = s.l === "vi" ? ["technical-blog", ID, "slow-sql-query", "article-performance-review"] : ["technical-blog", ID], key = k => s.p.keyboard.press(k);
    const to = async (sel, what) => { for (let i = 0; i < 90; i++) { if (await s.p.evaluate(q => !!document.activeElement?.matches(q), sel)) return; await key("Tab"); } throw new Error(`Tab does not reach ${what}`); };
    for (const id of ids) { await s.open(`workflows/${id}`); await to(".workflow-act .button.main", "the start button"); await key("Enter"); await s.at("/work"); await s.seen(".workspace-step h2").waitFor(); if ((await s.focused()).startsWith("H2") === false) await s.steady();
      for (let n = 0; n < 16 && await s.title() !== s.t.finished; n++) { const before = await s.title(); if (await s.seen(".workspace-choices button").count()) { await to(".workspace-choices button", `the branches of "${before}"`); await key("Tab"); await key("Shift+Tab"); await key("Enter"); }
        else { const boxes = await s.seen(".workspace-todo input:enabled").count(); for (let i = 0; i < boxes; i++) { await to(".workspace-todo input:enabled:not(:checked)", `item ${i + 1} of "${before}"`); await key("Space"); } await to(".workspace-todo .workspace-do", `the button of "${before}"`); await key("Enter"); }
        await s.steady(); assert(await s.title() !== before, `${id}: "${before}" does not go on`); assert((await s.focused()).startsWith("H2:"), `${id}: focus after "${before}" is on ${await s.focused()}`); }
      assert(await s.title() === s.t.finished, `${id} does not end`); }
  },
  "11 Back closes the search": async s => {
    const opened = () => s.p.locator("dialog.search[open]").count(), settle = async n => { for (let i = 0; i < 20 && await opened() !== n; i++) await s.p.waitForTimeout(50); assert(await opened() === n, n ? "search is not open" : "search covers the page"); }, press = () => s.p.locator(".search-open").click();
    await s.open("about"); await s.p.evaluate(to => { location.hash = to; }, `/${s.l}/guides`); await s.at("/guides"); await press(); await settle(1); await s.p.keyboard.type(s.t.find); await s.p.goBack(); await settle(0); await s.at("/guides");
    await s.p.goForward(); await settle(1); await s.p.goBack(); await settle(0); await s.p.goBack(); await s.at("/about"); await settle(0); await s.p.goForward(); await s.at("/guides"); await settle(0);
    await press(); await settle(1); await s.p.keyboard.press("Escape"); await settle(0); await s.p.goBack(); await s.at("/about"); await settle(0);
    await press(); await settle(1); await s.p.keyboard.type(s.t.find); await s.p.getByRole("option").first().click(); await s.at("/workflows/"); await settle(0); await s.p.goBack(); await settle(1); await s.p.goBack(); await settle(0); await s.at("/about");
    await s.open("explore?demo=reader"); await press(); await settle(1); await s.p.keyboard.press("Escape"); await settle(0); await s.at("demo=reader");
  },
  "12 Back returns to the step before": async s => {
    await s.begin(); await s.work(); const own = await s.title(), saved = () => s.p.evaluate(id => localStorage.getItem(`mockup:watlas:session:v1:${id}`), ID), before = await saved(), seen = [own]; assert(before, "no progress is saved");
    const pick = async n => { if (s.phone) await s.p.getByRole("button", { name: s.t.openMap }).first().click(); const b = s.seen(s.phone ? "dialog[open] .wm button" : ".workspace-map .wm button").nth(n); await b.click(); await s.steady(); seen.push(await s.title()); };
    await pick(1); await pick(3); await pick(5); assert(new Set(seen).size === 4, `picked steps: ${seen.join(", ")}`);
    for (const want of [seen[2], seen[1], own]) { await s.p.goBack(); await s.p.waitForFunction(x => document.querySelector(".workspace-step h2")?.textContent === x, want, { timeout: 3000 }).catch(async () => { throw new Error(`Back shows "${await s.title()}", not "${want}"`); }); await s.steady(); assert((await s.focused()).startsWith("H2:"), `focus after Back is on ${await s.focused()}`); assert(await saved() === before, "Back changed the progress"); }
    if (s.phone) { await s.p.getByRole("button", { name: s.t.openMap }).first().click(); await s.p.locator("dialog[open]").waitFor(); await s.p.goBack(); await s.p.waitForTimeout(150); assert(!await s.p.locator("dialog[open]").count() && await s.title() === own, "Back does not close the map alone"); await s.p.getByRole("button", { name: s.t.openMap }).first().click(); await s.p.keyboard.press("Escape"); await s.p.waitForTimeout(150); assert(await s.p.evaluate(() => document.activeElement?.matches(".workspace-strip")), "focus does not return to the strip"); await pick(1); await s.p.goBack(); await s.p.waitForTimeout(150); }
    await s.p.goForward(); await s.steady(); await s.p.goBack(); await s.steady(); assert(await s.title() === own, "Forward and Back do not return to the current step"); await s.p.goBack(); await s.p.waitForFunction(id => location.hash.endsWith(`/workflows/${id}`), ID, { timeout: 3000 });
  },
};
const browser = await chromium.launch({ channel: "chrome" }); let bad = 0;
const jobs = Object.entries(flows).filter(([n]) => !only || n.split(" ")[0] === only).flatMap(([n, f]) => ["vi", "en"].flatMap(l => [false, true].map(phone => ({ n, f, l, phone }))));
await Promise.all(Array.from({ length: 3 }, async () => { for (let j; (j = jobs.shift());) {
  const context = await browser.newContext({ viewport: j.phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: j.phone, reducedMotion: "reduce" }), p = await context.newPage(), errors = [], where = `${j.n} | ${j.l} ${j.phone ? 390 : 1440}`; p.setDefaultTimeout(12000);
  p.on("pageerror", e => errors.push(e.message)); p.on("console", m => m.type() === "error" && errors.push(m.text()));
  try { const note = await j.f(await steps({ p, ...j })); assert(!errors.length, `script errors: ${errors.join("; ")}`); console.log(`ok    ${where}${note ? ` (${note})` : ""}`); }
  catch (e) { bad++; console.log(`WRONG ${where}: ${e.message.split("\n").slice(0, 3).join(" ")}${errors.length ? ` [${errors.join("; ")}]` : ""}`); if (shots) await p.screenshot({ path: `${shots}/${where.replace(/[^a-z0-9]+/g, "-")}.png` }); }
  await context.close();
} }));
await browser.close(); process.exit(bad ? 1 : 0);
