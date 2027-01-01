// Draws the preview images for shared links from the design tokens. Run by hand after a brand
// change, then look at the result and commit it: the bytes depend on the browser, so the build
// never runs this. Usage: node scripts/content/social-images.mjs
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";

const root = new URL("../../", import.meta.url);
const target = new URL("apps/web/public/social/", root);
const design = new URL("packages/design-system/src/", root);
const tokens = await readFile(new URL("tokens/tokens.css", design), "utf8");
// The fonts of the site, inside the page: a page without an address cannot load files.
const fonts = (await Promise.all([["Newsreader", "newsreader-latin", 400], ["Newsreader", "newsreader-vietnamese", 400, "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+0323,U+1EA0-1EF9"],
  ["Be Vietnam Pro", "be-vietnam-pro-400-latin", 400], ["Be Vietnam Pro", "be-vietnam-pro-400-vietnamese", 400, "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+0323,U+1EA0-1EF9"]]
  .map(async ([family, file, weight, range]) => `@font-face{font-family:"${family}";font-weight:${weight === 400 && family === "Newsreader" ? "400 600" : weight};src:url(data:font/woff2;base64,${(await readFile(new URL(`foundations/fonts/${file}.woff2`, design))).toString("base64")})${range ? `;unicode-range:${range}` : ""}}`))).join("");
const mark = /<path d="[^"]+" \/>/.exec(await readFile(new URL("components/brand-mark.tsx", design), "utf8"))?.[0];
if (!mark) throw new Error("The mark of brand-mark.tsx looks different");
const images = {
  watlas: ["Thư viện workflow", "Từng bước, điểm quyết định và checklist cho developer và tech creator", "--ink"],
  ai: ["Workflow AI", "Chọn mô hình, viết prompt, xây agent và RAG, rồi kiểm chứng kết quả", "--ai"],
  development: ["Workflow Development", "Thiết kế, gỡ lỗi, kiểm thử, phát hành và vận hành phần mềm", "--development"],
  "content-creation": ["Workflow Content Creation", "Nghiên cứu, viết, biên tập và chia sẻ kiến thức kỹ thuật", "--content-creation"]
};
// A way that divides and meets again, with the signs of the site: start, step, choice, here, checkpoint, end.
const way = (y, d) => `M520 130C600 130 620 ${y} 700 ${y}S800 130 880 130${d ?? ""}`;
const shade = Array.from({ length: 9 }, (_, i) => `<path class="thin" d="${way(62 + i * 17)}"/>`).join("");
const route = `<svg viewBox="0 0 1200 230">${shade}<path class="done" d="M70 130H520C600 130 620 46 700 46"/><path d="M700 46C780 46 800 130 880 130H1130${way(214)}"/>
  <g class="full"><circle cx="70" cy="130" r="13"/><rect x="208" y="118" width="24" height="24" rx="7"/><rect x="358" y="118" width="24" height="24" rx="7"/><path d="M520 111l19 19-19 19-19-19z"/></g>
  <g class="open"><rect x="688" y="202" width="24" height="24" rx="7"/><path d="M880 111l18 31h-36z"/><rect x="988" y="118" width="24" height="24" rx="7"/><circle cx="1130" cy="130" r="15"/></g><circle class="full" cx="1130" cy="130" r="6"/>
  <g class="here"><circle class="halo" cx="700" cy="46" r="26"/><rect x="687" y="33" width="26" height="26" rx="7"/></g></svg>`;
const page = ([title, text, color]) => `<!doctype html><html lang="vi" data-theme="light"><style>${fonts}${tokens}
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; background: var(--band); --route: var(${color}); }
  header { height: 104px; padding: 0 70px; display: flex; align-items: center; gap: 15px; color: #fff; font: 600 50px/1 var(--serif); letter-spacing: -.03em; }
  header svg { width: 46px; fill: currentColor; }
  main { height: 526px; padding-top: 58px; background: var(--ground); border-radius: 44px 44px 0 0; color: var(--ink); overflow: hidden; }
  h1 { padding: 0 70px; font: 400 84px/1.1 var(--serif); letter-spacing: -.025em; }
  p { padding: 0 70px; margin-top: 20px; font: 400 33px/1.42 var(--sans); color: var(--muted); max-width: 1010px; text-wrap: balance; }
  main svg { display: block; margin-top: 14px; }
  path, .open * { fill: none; stroke: var(--route); stroke-width: 5; } .thin { stroke-width: 1.5; opacity: .5; } .done { stroke-width: 11; }
  .full, .full * { fill: var(--route); stroke: none; } .open * { fill: var(--ground); }
  .here * { fill: var(--here); } .here .halo { fill: var(--ground); stroke: var(--here); stroke-width: 4; }
</style><header><svg viewBox="3 1 18 22">${mark.replace("<path", '<path style="fill:currentColor;stroke:none"')}</svg>watlas</header>
<main><h1>${title}</h1><p>${text}</p>${route}</main></html>`;

// A palette makes a flat drawing less than half as large, without a difference that the eye sees; the site has a limit for its size. Astro brings sharp along.
const sharp = createRequire(createRequire(new URL("apps/web/package.json", root)).resolve("astro/package.json"))("sharp");
const pack = png => sharp(png).png({ palette: true, colours: 256, dither: 0, effort: 10, compressionLevel: 9 }).toBuffer();

await mkdir(target, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  chromiumSandbox: process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER !== "1"
});
try {
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [name, content] of Object.entries(images)) {
    await tab.setContent(page(content));
    await tab.evaluate(() => document.fonts.ready);
    await writeFile(new URL(`${name}.png`, target), await pack(await tab.screenshot()));
  }
} finally { await browser.close(); }
