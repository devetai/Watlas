// Screenshots of the prototypes: node docs/design/art-direction/prototypes/shared/capture.mjs <output folder> [a|b|c|d ...]
// Uses the installed Chrome without a window. Reports problems that a picture can hide.
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync } from "node:fs";
const [out, ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const base = new URL("../", import.meta.url), folders = { a: "a-editorial", b: "b-technical", c: "c-cartography", d: "d-combined" };
const browser = await chromium.launch({ channel: "chrome" });
const jobs = Object.keys(folders).filter(k => !only.length || only.includes(k)).flatMap(k => ["home", "explore", "workspace", "board"].flatMap(page =>
  existsSync(new URL(`${folders[k]}/${page}.html`, base)) ? [[1440, 900, "light"], [1440, 900, "dark"], [390, 844, "light"], [390, 844, "dark"], [320, 640, "light"]].map(v => [k, page, ...v]) : []));
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = jobs.shift());) {
  const [k, page, width, height, theme] = job, name = `${k}-${page}-${width}-${theme}`;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" }), tab = await context.newPage(), errors = [];
  tab.on("pageerror", e => errors.push(e.message)); tab.on("requestfailed", r => errors.push("missing " + r.url()));
  await tab.goto(new URL(`${folders[k]}/${page}.html?theme=${theme}`, base).href); await tab.evaluate(() => document.fonts.ready); await tab.waitForTimeout(150);
  await tab.screenshot({ path: `${out}/${name}.png` }); if (width !== 320) await tab.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
  const found = await tab.evaluate(() => {
    const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = v => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
    const lum = v => v.slice(0, 3).reduce((t, x, i) => t + ((x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i], 0);
    const back = e => { for (; e; e = e.parentElement) { const v = rgb(getComputedStyle(e).backgroundColor); if (v[3] === 255) return v; } return [255, 255, 255, 255]; };
    const low = new Set(), small = new Set();
    for (const e of document.querySelectorAll("body *")) {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 2 || r.height < 2 || s.visibility === "hidden") continue;
      if (e.matches("a,button,summary,select,input:not([type=checkbox])") && r.height < 24) small.add(`${e.className || e.tagName}:${Math.round(r.height)}`);
      if (e.closest("svg") || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.matches("[aria-disabled=true],:disabled")) continue;
      const a = lum(rgb(s.color)), b = lum(back(e)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), size = parseFloat(s.fontSize);
      if (ratio < (size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5)) low.add(`${e.className || e.tagName} ${ratio.toFixed(2)} "${e.textContent.trim().slice(0, 24)}"`);
    }
    return { overflow: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length, low: [...low].slice(0, 6), small: [...small].slice(0, 6) };
  });
  if (errors.length || found.overflow > 0 || found.h1 !== 1 || found.low.length || found.small.length) console.log(name, JSON.stringify({ errors, ...found }));
  await context.close();
} }));
await browser.close(); console.log("done");
