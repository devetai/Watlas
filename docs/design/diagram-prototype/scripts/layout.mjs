// Does anything overlap, run through a step or get cut?  node docs/design/diagram-prototype/scripts/layout.mjs [--today]
// Measures the drawn page: all real workflows in both languages and the generated graphs, at three widths. --today measures the map of today as well.
import { browser, few, labPage, lab, report } from "./lab.mjs";
const t = report("layout"), chrome = await browser(), today = process.argv.includes("--today"), page = await labPage(chrome, {}, { today });

/** Runs in the page. Curves are followed point by point in screen units. */
const inspect = graph => {
  const bad = { overlap: [], through: [], cut: [], covered: [], outside: 0 }, map = document.querySelector(".watlas-map ol"), rows = [...map.children];
  const scale = map.getBoundingClientRect().width / map.offsetWidth, all = map.getBoundingClientRect();
  const seen = rows.map(li => {
    const box = li.querySelector("button, p"), sign = li.querySelector(".map-sign g"), r = box.getBoundingClientRect(), m = sign.getCTM(), s = li.querySelector(".map-sign").getBoundingClientRect(), pass = li.classList.contains("map-pass");
    return { li, box, r, name: box.textContent.slice(0, 40), pass, x: s.left + m.e * (s.width / li.querySelector(".map-sign").clientWidth), y: s.top + s.height / 2 };
  });
  const bands = seen.map(() => []), at = new Map(seen.flatMap((s, i) => s.pass ? [] : [[s.box.dataset.id, i]]));
  seen.forEach((a, i) => {
    const b = seen[i + 1];
    if (b && (a.r.bottom > b.r.top + .5 || b.y - a.y < 40 * scale)) bad.overlap.push(a.name);
    for (const e of [a.box, ...a.box.querySelectorAll("*:not(.map-said)")]) { const q = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.cut.push(a.name); if (q.right > all.right + 1 || q.bottom > all.bottom + 1 || q.top < a.r.top - 1) bad.cut.push(a.name); }
    if (!b) return;
    const lines = a.li.querySelector(".map-lines"), l = lines.getBoundingClientRect(), k = l.width / lines.clientWidth;
    if (Math.abs(l.top - a.y) > 1 || Math.abs(l.bottom - b.y) > 1) bad.outside++;
    for (const path of lines.children) {
      const half = parseFloat(getComputedStyle(path).strokeWidth) / 2 * scale;
      for (const part of path.getAttribute("d").split("M").slice(1)) {
        const n = part.match(/-?[\d.]+/g).map(Number), curve = part.includes("C"), inset = /^\S+ 0V/.test(part) && curve, y1 = inset ? n[2] : 0, c = inset ? n.slice(3) : n.slice(2), x0 = n[0], x1 = curve ? c[4] : x0, y2 = curve ? c[5] : 100;
        bands[i].push({ a: x0, b: x1, half });
        const X = v => l.left + v * k, Y = v => l.top + v / 100 * l.height;
        if (X(Math.max(x0, x1)) + half > a.r.left) bad.covered.push(a.name);
        for (let q = 0; q <= 40; q++) {
          const f = q / 40; let x, y;
          if (curve && y1 <= f * 100 && f * 100 <= y2) { const u = (f * 100 - y1) / (y2 - y1), v = 1 - u; x = v ** 3 * x0 + 3 * v * v * u * x0 + 3 * v * u * u * x1 + u ** 3 * x1; y = v ** 3 * y1 + 3 * v * v * u * 50 + 3 * v * u * u * 50 + u ** 3 * y2; } else { x = f * 100 < y1 || !curve ? x0 : x1; y = f * 100; }
          for (const [s, end] of [[a, x0], [b, x1]]) if (!s.pass && Math.abs(X(end) - s.x) > 7 * scale && Math.hypot(X(x) - s.x, Y(y) - s.y) < 9 * scale + half) bad.through.push(`${s.name} (${Math.round(X(end) - s.x)})`);
        }
      }
    }
  });
  // Each connection is followed from its step to the next one. On its way it must keep clear of every sign it passes. A line that shares the
  // column of a foreign step has no such way, even where it looks like a line of that step.
  const signs = seen.map(s => (s.x - all.left) / scale), clear = (r, x, half) => seen[r].pass || Math.abs(x - signs[r]) >= 9 + half / scale;
  for (const edge of graph.edges) {
    const from = at.get(edge.source), to = at.get(edge.target); let ends = bands[from].filter(p => Math.abs(p.a - signs[from]) <= 7);
    for (let r = from + 1; r < to && ends.length; r++) { const on = ends.filter(p => clear(r, p.b, p.half)); ends = bands[r].filter(q => on.some(p => Math.abs(p.b - q.a) <= (seen[r].pass ? 7 : .5)) && clear(r, q.a, q.half)); }
    if (!ends.some(p => Math.abs(p.b - signs[to]) <= 7)) bad.through.push(`${edge.source} > ${edge.target}: no free way`);
  }
  return { ...Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, Array.isArray(v) ? [...new Set(v)] : v])), rows: rows.length, width: map.offsetWidth, height: map.offsetHeight, elements: map.querySelectorAll("*").length };
};
const ids = await page.evaluate(() => window.lab.ids), hash = {};
for (const width of few ? [592] : [360, 592, 1232]) {
  await page.setViewportSize({ width: width + 32, height: 900 });
  for (const [locale, list] of [["vi", ids.vi], ["en", ids.en], ["made", ids.made]]) for (const id of few ? list.filter((x, i) => locale === "made" ? !/100-(\d|1000)$/.test(x) : i % 9 === 0) : list) {
    const found = await page.evaluate(async ([id, locale, source]) => {
      window.lab.clear(); window.lab.draw("C", id, { locale: locale === "en" ? "en" : "vi" }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const first = document.querySelector(".watlas-map ol").outerHTML; window.lab.clear(); window.lab.draw("C", id, { locale: locale === "en" ? "en" : "vi" });
      return { ...new Function("graph", `return (${source})(graph)`)(window.lab.graph(id, locale === "en" ? "en" : "vi")), same: first.replace(/ style="[^"]*"/, "") === document.querySelector(".watlas-map ol").outerHTML.replace(/ style="[^"]*"/, "") };
    }, [id, locale, inspect.toString()]);
    const name = `${locale} ${id} at ${width}`;
    for (const k of ["overlap", "through", "cut", "covered"]) t.check(!found[k].length, `${name}: ${k} ${found[k].slice(0, 3).join(" | ")}`);
    t.check(found.same && !found.outside, `${name}: not the same twice, or lines do not meet the signs`);
    if (locale === "made" && width === 592) t.note(`${id}: ${found.rows} rows, ${found.width} × ${found.height} px, ${found.elements} elements`);
  }
}
if (today) {
  // Boxes in the units of the graph, so that zoom does not matter.
  await page.setViewportSize({ width: 592, height: 900 }); const sum = {};
  for (const locale of ["vi", "en"]) for (const id of ids[locale]) {
    const found = await page.evaluate(async ([id, locale]) => {
      window.lab.clear(); window.lab.draw("A", id, { locale }); for (let i = 0; i < 60 && !document.querySelector(".react-flow__edge-path"); i++) await new Promise(r => setTimeout(r, 25)); await new Promise(r => setTimeout(r, 80));
      const nodes = [...document.querySelectorAll(".react-flow__node")].map(n => ({ n, r: n.getBoundingClientRect() })), labels = [...document.querySelectorAll(".react-flow__edge-textwrapper")].map(n => n.getBoundingClientRect()), canvas = document.querySelector(".diagram-canvas").getBoundingClientRect();
      const hit = (a, b, d = 1) => a.left < b.right - d && b.left < a.right - d && a.top < b.bottom - d && b.top < a.bottom - d;
      const zoom = new DOMMatrix(getComputedStyle(document.querySelector(".react-flow__viewport")).transform).a;
      return { "name shortened": nodes.some(({ n }) => { const l = n.querySelector(".diagram-label"); return l.scrollHeight > l.clientHeight + 2; }), "option name over a step or another name": labels.some((a, i) => nodes.some(({ r }) => hit(a, r)) || labels.some((b, k) => k > i && hit(a, b))), "steps outside the first view": nodes.some(({ r }) => r.left < canvas.left - 1 || r.right > canvas.right + 1 || r.top < canvas.top - 1 || r.bottom > canvas.bottom + 1), "smallest words under 12 px at first": 14.45 * zoom < 12, drawn: nodes.length > 0, "option names found": labels.length > 1 };
    }, [id, locale]);
    for (const [k, v] of Object.entries(found)) sum[k] = (sum[k] ?? 0) + v;
  }
  t.note(`today (A), 560 px, number of 113 workflows: ${JSON.stringify(sum)}`);
}
await chrome.close();
if (few) { t.end(); process.exit(); }
// Time of the calculation alone, against the size and against the number of ways.
const { layout, mapModel, texts, inARow, anyGraph, most, dagreLayout, diagramModel } = lab();
const time = (f, least = 15) => { f(); const all = Array.from({ length: least }, () => { const s = performance.now(); f(); return performance.now() - s; }).sort((a, b) => a - b); return all[least >> 1]; };
const full = w => time(() => mapModel(w, null, layout(w), texts.vi)), old = w => time(() => diagramModel(w, null, null, dagreLayout(w)), 3);
t.note("choices in a row, ways, steps, custom ms, today ms");
const row = [2, 5, 10, 20, 32].map(n => { const w = inARow(n, 2), ms = full(w); t.note(`${String(n).padStart(4)} ${String(2 ** n).padStart(11)} ${String(w.nodes.length).padStart(4)} ${ms.toFixed(2).padStart(8)} ${old(w).toFixed(1).padStart(8)}`); return { size: w.nodes.length + w.edges.length, ms }; });
t.check(row[4].ms / row[0].ms < (row[4].size / row[0].size) ** 2 * 1.5, "time grows faster than the square of the size");
for (const w of [anyGraph(12, 3, .3, 10), anyGraph(30, 3, .3, 10), anyGraph(60, 3, .3, 10), anyGraph(100, 3, .3, 10), most()]) t.note(`${w.id}: ${w.nodes.length} steps, ${w.edges.length} lines, custom ${full(w).toFixed(2)} ms${w.edges.length < 900 || process.argv.includes("--today") ? `, today ${time(() => diagramModel(w, null, null, dagreLayout(w)), 1).toFixed(0)} ms` : ""}`);
t.end();
