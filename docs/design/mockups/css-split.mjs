// Which CSS does each production page need, and how large is it? From the repository root after build.mjs:
//   node docs/design/mockups/css-split.mjs [--as=name] [--share=4] [--dead] [--out=folder]
// Opens every page type in its states at three widths, keeps the rules whose selectors find something, and packs them into the files
// the site would send. States (hover, checked, data-state, aria-*) count as present, so the result is never too small for that reason.
// --share: a rule goes into core.css when at least so many of the 7 page types need it. Fewer: larger pages, less in total.
// --dead lists the rules that no page needs. The board is left out: it does not ship.
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
const here = fileURLToPath(new URL("./", import.meta.url)), root = here + "../../../", flag = k => process.argv.find(a => a.startsWith(`--${k}`))?.split("=")[1] ?? process.argv.includes(`--${k}`), name = flag("as");
const esbuild = createRequire(createRequire(createRequire(root + "apps/web/package.json").resolve("astro")).resolve("vite"))("esbuild");
const LIMIT = { page: 8192, all: 28672 };
const FILES = ["tokens", "base", "ui", "route", "shell", "sets", "home", "explore", "collections", "guides", "map", "workflow", "workspace", "my", "about", "search"];
const W = ["debug-reproduction", "technical-blog", "slow-sql-query", "article-performance-review"], sums = async p => { for (const s of await p.locator("main summary").all()) await s.click().catch(() => {}); };
/** Routes of a page type, with presses that show more parts. */
const PAGES = {
  home: [["vi/"], ["en/"], ["vi/?demo=reader"], ["vi/?q=api"], ["vi/?q=api&demo=loading"], ["vi/?q=api&demo=error"], ["vi/?q=zzzz"]],
  explore: [["vi/explore"], ["en/explore"], ["vi/explore?view=topics"], ["vi/explore?view=topics&topic=debugging"], ["vi/explore/ai"], ["en/explore/ai"], ["vi/explore?domain=ai&q=api&difficulty=intermediate"], ["vi/explore?q=zzzz"], ["vi/explore?demo=loading"], ["vi/explore?demo=error"], ["vi/explore?demo=reader"], ["vi/explore?demo=scale&page=3"], ["vi/explore?q=zzzz&domain=ai"], ["vi/explore/development?view=topics&demo=reader"], ["vi/explore?view=topics&page=2"], ["vi/explore?view=topics&q=api"]],
  collections: [["vi/collections"], ["en/collections"], ["vi/collections?demo=reader"], ["vi/collections/path-new-developer"], ["vi/collections/path-new-developer?demo=reader"], ["vi/collections/ai-for-daily-work"], ["en/collections/developer-quality-toolkit"], ["vi/collections/nope"]],
  guides: [["vi/guides"], ["en/guides"], ["vi/guides/choose-learning-path"], ["vi/guides/using-watlas"], ["en/guides/using-watlas"], ["vi/guides/nope"]],
  workflow: [...W.flatMap(id => [[`vi/workflows/${id}`], [`vi/workflows/${id}/work`]]), ["en/workflows/debug-reproduction"], ["vi/workflows/nope"], ["vi/workflows/lcp-improvement"], ["vi/workflows/ai-assisted-development"], ["vi/workflows/ai-assisted-development/work?demo=new"], ...["progress", "completed", "damaged"].map(d => [`vi/workflows/${W[2]}?demo=${d}`]),
    ...["new", "loading", "damaged", "progress", "decision", "branches", "checkpoint", "completed", "resume", "error", "preview", "changed-choice", "unavailable", "unsaved", "conflict"].flatMap(d => [W[0], W[2]].map(id => [`vi/workflows/${id}/work?demo=${d}`])),
    [`vi/workflows/${W[2]}/work?demo=progress&view=map`], [`vi/workflows/${W[2]}/work?demo=progress`, async p => { const b = p.locator(".workspace-strip"); if (await b.count()) await b.click(); await p.waitForTimeout(80); }], ["vi/workflows/prompt-improvement/work?demo=branches"], ["vi/workflows/ai-code-review/work?demo=checkpoint"]],
  my: [...["filled", "empty", "damaged", "unavailable", "error", "loading"].map(d => [`vi/my-workflows?demo=${d}`, sums]), ["en/my-workflows?demo=filled"], ["vi/my-workflows"]],
  about: [["vi/about"], ["en/about"], ["vi/nope"]],
};
const LATER = [["vi/about?search=ai"], ["vi/about?search="], ["vi/about?search=zzzz"], ["vi/about?search=ai&demo=loading"], ["vi/about?search=ai&demo=error"]];
/** Parts that exist only after a press: search, dialogs, questions, toasts, the theme and phone menus, the large map. They load with their script, not with the page. */
const AFTER = /^(\.masthead )?\.(search(?!-(field|sign|open|word|key\b))|dialog|confirm|toast|dropdown|options|menu(?!-button)|workspace-(large|dialog)|workspace-body\[data-view=map|wm-wide\[data-names=all)/;

// rules: { file, at: "@media …" or "", sel, body }
const rules = [];
for (const file of FILES) { const css = readFileSync(`${here}src/styles/${file}.css`, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); let i = 0;
  const block = (at) => { let start = i; for (; i < css.length;) { if (css[i] === "}") { i++; return; } if (css[i] !== "{") { i++; continue; } const sel = css.slice(start, i).trim(); i++;
    if (/^@(media|container|supports)/.test(sel)) { block(sel); start = i; } else if (sel.startsWith("@")) { let d = 1, from = i; for (; d; i++) d += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0; rules.push({ file, at, sel, body: css.slice(from, i - 1) }); start = i; }
    else { const end = css.indexOf("}", i); rules.push({ file, at, sel, body: css.slice(i, end).trim() }); i = end + 1; start = i; } } };
  block(""); }
const tests = rules.map(r => r.sel.startsWith("@") ? [] : r.sel.split(/,(?![^(]*\))/).map(s => s.trim().replace(/:not\((\[[^\]]*\]|:[\w-]+)+\)/g, "").replace(/::[\w-]+(\([^)]*\))?/g, "").replace(/:(hover|focus-visible|focus-within|focus|active|checked|enabled|disabled|first-child|last-child|nth-child\([^)]*\)|nth-of-type\([^)]*\))/g, "").replace(/(^|[\s>+~(])((\[(data-|aria-)[^\]]*\])+)/g, "$1*").replace(/\[(data-|aria-)[^\]]*\]/g, "").replace(/:(not|has|is|where)\(\s*(>\s*)?\)/g, "").replace(/:is\([,\s]*\)/g, "").replace(/([>+~])\s*$/, "$1 *").trim() || "*"));

const browser = await chromium.launch({ channel: "chrome" }), used = Object.fromEntries([...Object.keys(PAGES), "later"].map(k => [k, new Set()]));
const jobs = [...Object.entries(PAGES), ["later", LATER]].flatMap(([page, routes]) => [1440, 768, 390].map(w => ({ page, routes, w })));
await Promise.all(Array.from({ length: 3 }, async () => { for (let j; (j = jobs.shift());) { const c = await browser.newContext({ viewport: { width: j.w, height: 900 }, reducedMotion: "reduce" }), p = await c.newPage(); p.on("pageerror", e => console.log("script error", j.page, e.message));
  await p.goto(new URL(`app${name ? `.${name}` : ""}.html`, import.meta.url).href);
  for (const [route, act] of j.routes) { await p.evaluate(r => { location.hash = `/${r}`; }, route); await p.waitForTimeout(90); if (act) await act(p);
    const hits = await p.evaluate(({ tests, inside }) => tests.flatMap((list, i) => list.some(s => { try { const found = document.querySelectorAll(s); return inside ? [...found].some(e => e.closest("dialog.search")) : [...found].some(e => !e.closest("dialog.search")); } catch { return true; } }) ? [i] : []), { tests, inside: j.page === "later" });
    for (const i of hits) used[j.page].add(i); await p.keyboard.press("Escape"); } await c.close(); } }));
await browser.close();
rules.forEach((r, i) => { if (r.sel.startsWith("@")) { for (const p of Object.keys(PAGES)) if (r.file === p || ["tokens", "base", "ui"].includes(r.file)) used[p].add(i); } else if (AFTER.test(r.sel)) { for (const p of Object.keys(PAGES)) used[p].delete(i); used.later.add(i); } else if (/^\.my-plan/.test(r.sel)) /* after a backup file is chosen */ used.my.add(i); else if (/^\.(code-said|prose|callout)/.test(r.sel)) /* content blocks differ from step to step */ used.workflow.add(i); });
const pages = Object.keys(PAGES), share = Number(flag("share")) || 4, everywhere = i => used.workflow.has(i) && pages.filter(p => used[p].has(i)).length >= share /* the workflow page has the least room: it gets nothing it does not need */, text = list => { let at = ""; const out = []; for (const i of list) { const r = rules[i]; if (r.at !== at) { if (at) out.push("}"); if (r.at) out.push(`${r.at}{`); at = r.at; } out.push(`${r.sel}{${r.body}}`); } if (at) out.push("}"); return esbuild.transformSync(out.join("\n"), { loader: "css", minify: true, target: "chrome123" }).code; };
const size = css => gzipSync(css, { level: 9 }).length, all = rules.map((_, i) => i), core = all.filter(everywhere), files = { core: text(core) };
for (const p of pages) files[p] = text(all.filter(i => used[p].has(i) && !everywhere(i)));
files.later = text(all.filter(i => used.later.has(i) && !everywhere(i)));
// Fonts: what the site needs when each face is cut to one file (Latin and Vietnamese together), and with the split files of today's packages.
const faces = [["Newsreader", "normal", "200 900", "newsreader"], ["Newsreader", "italic", "200 900", "newsreader-italic"], ["Be Vietnam Pro", "normal", "400", "be-vietnam-400"], ["Be Vietnam Pro", "normal", "600", "be-vietnam-600"], ["IBM Plex Mono", "normal", "400", "plex-mono"]];
const cut = faces.map(([f, s, w, n]) => `@font-face{font-family:"${f}";font-style:${s};font-weight:${w};font-display:swap;src:url(/_astro/${n}.B1a2c3d4.woff2) format("woff2")}`).join(""), split = readFileSync(here + "../art-direction/prototypes/shared/fonts.css", "utf8").split("\n").filter(l => /Newsreader|Be Vietnam Pro|Plex Mono/.test(l) && !/weight:500/.test(l)).join("");
const joined = size(files.core + cut);
console.log(`rules ${rules.length}, in core ${core.length}`); console.log(`one file for everything: ${size(text(all.filter(i => used.later.has(i) || pages.some(p => used[p].has(i)))) + cut)}`); console.log(`fonts: ${joined - size(files.core)} bytes in core with 5 cut files, ${size(files.core + split) - size(files.core)} with 10 split files`);
console.log(`core.css with fonts ${joined}`); let total = joined;
for (const p of pages) { const own = size(files[p]), sum = joined + own; total += own; console.log(`${p.padEnd(12)} own ${String(own).padStart(5)}  page ${String(sum).padStart(5)}  ${sum <= LIMIT.page ? `fits, ${LIMIT.page - sum} left` : `OVER by ${sum - LIMIT.page}`}`); }
total += size(files.later); console.log(`later.css (search, dialogs, toasts, menus, large map) ${size(files.later)}`); console.log(`all files ${total}  ${total <= LIMIT.all ? "fits" : `OVER by ${total - LIMIT.all}`}`);
if (flag("dead")) all.filter(i => ![...pages, "later"].some(p => used[p].has(i))).forEach(i => console.log("DEAD", rules[i].file, rules[i].at.slice(0, 40), rules[i].sel.slice(0, 160)));
if (typeof flag("out") === "string") { mkdirSync(flag("out"), { recursive: true }); for (const f in files) writeFileSync(`${flag("out")}/${f}.css`, f === "core" ? cut + files[f] : files[f]); writeFileSync(`${flag("out")}/where.json`, JSON.stringify(rules.map((r, i) => ({ ...r, pages: pages.filter(p => used[p].has(i)), later: used.later.has(i) })))); }
