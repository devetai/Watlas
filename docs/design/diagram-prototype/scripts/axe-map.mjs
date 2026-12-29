// axe on the map, today's (A) and custom (C). axe is not part of the repository: give the path of an unpacked axe.min.js.
//   node docs/design/diagram-prototype/scripts/axe-map.mjs --axe=<path>/axe.min.js
import { readFileSync } from "node:fs";
import { browser, data, lab, labPage, report } from "./lab.mjs";
const { follow, generated } = lab(), real = data(), graph = (id, locale) => real[locale].find(w => w.id === id) ?? generated().find(w => w.id === id);
const file = process.argv.find(a => a.startsWith("--axe="))?.slice(6); if (!file) throw new Error("--axe=<path>/axe.min.js is needed");
const source = readFileSync(file, "utf8"), t = report("axe on C"), chrome = await browser();
const names = ["technical-blog", "ai-assisted-development", "slow-sql-query", "article-performance-review", "local-model-trial", "any-30-2", "any-100-3"];
const run = page => page.evaluate(async () => { const r = await window.axe.run("#root", { preload: false, resultTypes: ["violations", "incomplete"], rules: { region: { enabled: false } } }); const brief = l => l.map(v => `${v.id} (${v.impact}) ×${v.nodes.length} ${v.nodes[0].target.join(" ").slice(0, 70)}`); return { bad: brief(r.violations), unsure: brief(r.incomplete), rules: r.passes.length }; });
const unsure = new Map(), today = new Map(); let rules = 0, runs = 0;
for (const [width, colorScheme] of [[1280, "light"], [1280, "dark"], [390, "light"], [390, "dark"]]) {
  const page = await labPage(chrome, { viewport: { width, height: 900 }, colorScheme, reducedMotion: "reduce" }, { today: true });
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, colorScheme); await page.evaluate(source);
  for (const name of names) for (const locale of ["vi", "en"]) for (const steps of [0, 4, 99]) for (const which of ["C", "A"]) {
    const w = graph(name, locale); if (!w || (locale === "en" && name.startsWith("any"))) continue;
    if (which === "A" && (width < 900 || locale === "en" || name.startsWith("any"))) continue;
    await page.evaluate(([m, n, o]) => { document.documentElement.lang = o.locale; window.lab.clear(); window.lab.draw(m, n, o); }, [which, name, { session: follow(w, steps, [1]), overview: width < 900, locale }]); await page.waitForTimeout(which === "A" ? 350 : 60);
    const r = await run(page), where = `${name} ${locale} ${steps} steps ${width}px ${colorScheme}`; runs++;
    if (which === "C") { t.check(!r.bad.length, `${where}: ${r.bad.join("; ")}`); rules = Math.max(rules, r.rules); for (const u of r.unsure) unsure.set(u.split(" ×")[0], (unsure.get(u.split(" ×")[0]) ?? 0) + 1); }
    else for (const b of r.bad) today.set(b.split(" ×")[0], (today.get(b.split(" ×")[0]) ?? 0) + 1);
  }
  t.check(!page.errors.length, page.errors.join("; ")); await page.context().close();
}
// The check must be able to fail: a button without a name.
const page = await labPage(chrome); await page.evaluate(source); await page.evaluate(() => { window.lab.draw("C", "technical-blog", {}); document.querySelector("#root button").textContent = ""; document.querySelector("#root button").removeAttribute("aria-label"); }); t.check((await run(page)).bad.some(b => b.startsWith("button-name")), "a nameless button is not found");
t.note(`${runs} runs, up to ${rules} rules passed at once; left for a person: ${[...unsure].map(([k, n]) => `${k} in ${n} runs`).join(", ") || "nothing"}`);
t.note(`today's map (A): ${[...today].map(([k, n]) => `${k} in ${n} runs`).join(", ") || "no violation"}`);
await chrome.close(); t.end();
