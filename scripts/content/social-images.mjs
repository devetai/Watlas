// Draws the preview images for shared links from the design tokens. Run by hand after a brand
// change, then look at the result and commit it: the bytes depend on the installed fonts, so the
// build never runs this. Usage: node scripts/content/social-images.mjs
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = new URL("../../", import.meta.url);
const target = new URL("apps/web/public/social/", root);
const tokens = await readFile(new URL("packages/design-system/tokens.css", root), "utf8");
const images = {
  watlas: ["Thư viện workflow", "Từng bước, điểm quyết định và checklist cho developer và tech creator", "--accent"],
  ai: ["Workflow AI", "Chọn mô hình, viết prompt, xây agent và RAG, rồi kiểm chứng kết quả", "--ai"],
  development: ["Workflow Development", "Thiết kế, gỡ lỗi, kiểm thử, phát hành và vận hành phần mềm", "--development"],
  "content-creation": ["Workflow Content Creation", "Nghiên cứu, viết, biên tập và chia sẻ kiến thức kỹ thuật", "--creation"]
};
const page = ([title, text, color]) => `<!doctype html><html lang="vi" data-theme="light"><style>${tokens}
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; padding: 72px 80px; display: flex; flex-direction: column; justify-content: space-between;
    background: var(--paper); color: var(--ink); font-family: var(--body); border-left: 24px solid var(${color}); }
  .brand { display: flex; align-items: center; gap: 24px; font-size: 52px; font-weight: 750; letter-spacing: -.055em; }
  .mark { display: flex; color: var(--accent); transform: translateY(-6px); }
  .mark i { width: 30px; height: 30px; border: solid currentColor; border-width: 0 6px 6px 0; transform: rotate(45deg) skew(12deg, 12deg); }
  h1 { font: 600 88px/1.15 var(--display); letter-spacing: -.03em; max-width: 1000px; }
  p { margin-top: 28px; font-size: 38px; line-height: 1.4; text-wrap: balance; color: var(--muted); max-width: 940px; }
  .steps { display: flex; align-items: center; color: var(${color}); }
  .steps i { width: 26px; height: 26px; border: 5px solid currentColor; border-radius: 50%; }
  .steps i:first-child { background: currentColor; }
  .steps b { width: 120px; height: 5px; background: currentColor; }
</style><div class="brand"><span class="mark"><i></i><i></i></span>watlas</div>
<div><h1>${title}</h1><p>${text}</p></div><div class="steps"><i></i><b></b><i></i><b></b><i></i><b></b><i></i></div></html>`;

await mkdir(target, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  chromiumSandbox: process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER !== "1"
});
try {
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [name, content] of Object.entries(images)) {
    await tab.setContent(page(content));
    await tab.screenshot({ path: fileURLToPath(new URL(`${name}.png`, target)) });
  }
} finally { await browser.close(); }
