// Pictures and checks of the mockups with local Chrome, from the repository root after build.mjs:
//   node docs/design/mockups/capture.mjs <folder> [name=route ...] [--w=1440,390] [--t=light,dark] [--zoom] [--full] [--as=name]
//   Write a route without its first slash: home=vi/ explore="vi/explore?domain=ai"
// Without routes it takes every screen of screens.json. Prints only problems, then "done".
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
const args = process.argv.slice(2), flag = k => args.find(a => a.startsWith(`--${k}`)), [out, ...picked] = args.filter(a => !a.startsWith("--"));
const list = (k, d) => flag(k + "=")?.split("=")[1].split(",") ?? d, here = new URL("./", import.meta.url), all = new URL("screens.json", here);
const screens = picked.length ? picked.map(p => { const i = p.indexOf("="); return { name: p.slice(0, i), route: p.slice(i + 1) }; }) : existsSync(all) ? JSON.parse(readFileSync(all, "utf8")) : [];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" }), sizes = { 1440: 900, 768: 1024, 390: 844, 320: 640, 1920: 1080 };
const jobs = screens.flatMap(s => list("w", (s.widths ?? [1440, 390]).map(String)).flatMap(w => list("t", s.themes ?? ["light"]).map(t => ({ ...s, w: +w, t }))));
await Promise.all(Array.from({ length: 4 }, async () => { for (let s; (s = jobs.shift());) {
  const name = `${s.name}-${s.w}-${s.t}`, context = await browser.newContext({ viewport: { width: s.w, height: sizes[s.w] ?? 900 }, reducedMotion: "reduce" }), tab = await context.newPage(), errors = [];
  tab.on("pageerror", e => errors.push(e.message)); tab.on("console", m => m.type() === "error" && errors.push(m.text())); tab.on("dialog", d => d.accept());
  await tab.goto(new URL(`app${flag("as=") ? `.${flag("as=").split("=")[1]}` : ""}.html?theme=${s.t}#/${s.route.replace(/^\//, "")}`, here).href); await tab.evaluate(() => document.fonts.ready);
  if (flag("zoom")) await tab.addStyleTag({ content: "html{font-size:200%}" });
  await tab.waitForTimeout(200); await tab.screenshot({ path: `${out}/${name}.png` }); if (flag("full")) await tab.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
  const found = await tab.evaluate(() => {
    const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = v => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
    const lum = v => v.slice(0, 3).reduce((t, x, i) => t + ((x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i], 0);
    const back = e => { for (; e; e = e.parentElement) { const v = rgb(getComputedStyle(e).backgroundColor); if (v[3] === 255) return v; } return [255, 255, 255, 255]; };
    const low = new Set(), small = new Set(), cut = new Set(), ids = [...document.querySelectorAll("[id]")].map(e => e.id);
    for (const e of document.querySelectorAll("body *")) {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 2 || r.height < 2 || s.visibility === "hidden" || e.closest(".said")) continue;
      if (e.matches("a,button,summary,select,input:not([type=checkbox],[type=radio])") && r.height < 24 && !e.closest("p, li p, .prose")) small.add(`${e.className || e.tagName}:${Math.round(r.height)}`);
      if (e.closest("svg") || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && s.overflowX !== "visible" && s.overflowX !== "auto") cut.add(`${e.className || e.tagName} "${e.textContent.trim().slice(0, 24)}"`);
      if (e.closest("[aria-disabled=true],:disabled")) continue;
      const a = lum(rgb(s.color)), b = lum(back(e)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), size = parseFloat(s.fontSize);
      if (ratio < (size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5)) low.add(`${e.className || e.tagName} ${ratio.toFixed(2)} "${e.textContent.trim().slice(0, 24)}"`);
    }
    const nameless = [...document.querySelectorAll("button, a, input, select")].filter(e => !e.closest("[hidden]") && !(e.ariaLabel || e.textContent.trim() || e.labels?.length || e.getAttribute("aria-labelledby"))).length;
    return { overflow: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length, nameless, twice: ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 4), cut: [...cut].slice(0, 5), low: [...low].slice(0, 5), small: [...small].slice(0, 5) };
  });
  if (errors.length || found.overflow > 0 || found.h1 !== 1 || found.nameless || found.twice.length || found.cut.length || found.low.length || found.small.length) console.log(name, JSON.stringify({ errors, ...found }));
  await context.close();
} }));
await browser.close(); console.log("done");
