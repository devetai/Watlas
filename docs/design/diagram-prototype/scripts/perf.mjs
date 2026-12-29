// First drawing and update, with a processor slowed 4 times.
//   node docs/design/diagram-prototype/scripts/perf.mjs [--runs=25] [--pages=10] [--builds=<folder of size.mjs>] [--out=<file.json>] [--minutes=9]
// The candidates take turns in random order (fixed seed), so that other work on the computer meets all of them. Everything runs twice, and files are sent with gzip; where the two
// passes name different winners, the script says so. The load of the processor is taken before each block.
// With --out every finished block is saved. After --minutes the script stops, and the same command goes on from there.
// In the first part B is not listed: once loaded, it is the same component as A. The real pages at the end have all three.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { browser, labPage } from "./lab.mjs";
const option = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, runs = Number(option("runs", 25)), pages = Number(option("pages", 10)), builds = option("builds");
const at = (list, p) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.ceil(list.length * p) - 1)], both = list => [at(list, .5), Math.max(...list)];
const file = option("out"), begun = Date.now(), old = file && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { seed: 20261229, done: [], loads: [], result: {}, sweep: [[], []], elements: {}, crashed: [] };
let seed = old.seed; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const shuffle = list => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [out[i], out[k]] = [out[k], out[i]]; } return out; };
const wait = ms => new Promise(r => setTimeout(r, ms)), { loads, done, result, sweep, elements, crashed } = old;
const load = async block => { const sum = () => cpus().reduce((t, { times: x }) => [t[0] + x.idle, t[1] + x.user + x.nice + x.sys + x.irq + x.idle], [0, 0]), a = sum(); await wait(1500); const b = sum(), busy = Math.round(100 * (1 - (b[0] - a[0]) / (b[1] - a[1]))); loads.push([block, busy]); console.log(`  load before ${block}: ${busy}%`); };
const chrome = await browser(), page = await labPage(chrome, {}, { today: true }), cdp = await page.context().newCDPSession(page);
await page.setViewportSize({ width: 592, height: 900 }); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
/** Until the map is complete, at its place and painted: React Flow measures its steps first and shows them afterwards. */
const drawing = ([map, id]) => new Promise(done => {
  window.lab.clear(); const begin = performance.now(); window.lab.draw(map, id);
  const ready = () => { const n = document.querySelectorAll(map === "A" ? ".react-flow__node" : "[data-id]"), first = n[0]; return n.length && first.getBoundingClientRect().width > 1 && getComputedStyle(first).visibility === "visible" && (map === "C" || document.querySelector(".react-flow__edge-path")); };
  const look = () => ready() ? requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => done({ ms: performance.now() - begin, elements: document.querySelectorAll(".watlas-diagram *").length }); c.port2.postMessage(0); }) : requestAnimationFrame(look); look();
});
const update = ([map, id, n]) => new Promise(done => {
  const all = window.lab.sessions(id), session = all[n % (all.length - 1) + 1]; const begin = performance.now(); window.lab.draw(map, id, { session });
  document.body.getBoundingClientRect(); const work = performance.now() - begin; requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => done({ work, ms: performance.now() - begin }); c.port2.postMessage(0); });
});

const add = (pass, what, name, value) => { ((((result[what] ??= {})[name] ??= [[], []]))[pass]).push(value); };
const ids = await page.evaluate(() => window.lab.ids), made = ["any-30-2", "any-100-1"], named = ["technical-blog", "ai-assisted-development", "slow-sql-query", "article-performance-review", "rag-design"];
const ports = { A: 4381, B: 4382, C: 4383 }, packed = new Map();
/** The files of one build, compressed as on the real host. The preview server of the repository sends them unpacked. */
const serve = name => createServer((request, answer) => {
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname), file = join(resolve(builds), name, "apps/web/dist", path.endsWith("/") ? `${path}index.html` : path);
  try { if (!packed.has(file)) packed.set(file, gzipSync(readFileSync(file), { level: 9 })); } catch { answer.writeHead(404).end(); return; }
  answer.writeHead(200, { "Content-Encoding": "gzip", "Content-Length": packed.get(file).length, "Content-Type": { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml" }[file.split(".").at(-1)] ?? "application/octet-stream" }).end(packed.get(file));
}).listen(ports[name], "127.0.0.1");
const servers = builds ? Object.keys(ports).map(serve) : [];
/** Chrome sometimes loses a page when the computer is loaded. Such a visit is repeated and counted, never dropped in silence. */
async function steady(name, phone) { for (let tries = 0; ; tries++) try { return await visit(name, phone); } catch (e) { if (tries > 2 || !/crashed|closed/i.test(e.message)) throw e; crashed.push(name); } }
async function visit(name, phone) {
  // From the start of the visit, and from the press "Xem sơ đồ" on a phone, to the finished map.
  const context = await chrome.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 900 } }), tab = await context.newPage(), net = await context.newCDPSession(tab), out = {};
  await net.send("Network.enable"); await net.send("Network.emulateNetworkConditions", { offline: false, latency: 165, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 }); await net.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const step = name === "C" ? ".diagram-canvas [data-id]" : ".react-flow__node", seen = q => tab.waitForFunction(q => { const e = document.querySelector(q); return e && e.getBoundingClientRect().width > 1 && getComputedStyle(e).visibility === "visible" ? performance.now() : 0; }, q, { polling: "raf", timeout: 60000 }).then(h => h.jsonValue());
  await tab.goto(`http://127.0.0.1:${ports[name]}/vi/workflows/article-performance-review/`, { waitUntil: "commit" });
  if (!phone) { out["page: workspace usable, wide"] = await seen(".workspace-guide .button.primary"); await tab.evaluate(() => document.querySelector(".workspace").scrollIntoView()); out["page: map drawn, wide"] = await seen(step); }
  else { await seen(".workspace-bar .button"); await tab.waitForLoadState("networkidle"); const press = await tab.evaluate(() => { document.querySelector(".workspace-bar .button").click(); return performance.now(); }); out["page: press to map, phone"] = await seen(step) - press; }
  await context.close(); return out;
}
let complete = true;
try {
  await wait(1500);
  for (const map of ["A", "C"]) for (const id of named) await page.evaluate(drawing, [map, id]);
  const vi = ids.vi, tasks = [0, 1].flatMap(pass => [
    ...[...named, ...made].map(id => [pass, id]), ...[0, 25, 50, 75].map(from => [pass, "sweep", from]),
    ...(builds ? Array.from({ length: Math.ceil(pages / 3) }, (_, k) => [pass, "pages", Math.min(3, pages - k * 3), k]) : [])]);
  for (const task of tasks) {
    const name = JSON.stringify(task), [pass, what, number] = task;
    if (done.includes(name)) continue;
    if (file && Date.now() - begun > Number(option("minutes", 9)) * 60000) { complete = false; break; }
    await load(`pass ${pass + 1} ${what}${number === undefined ? "" : ` ${number}`}`);
    if (what === "sweep") for (const id of vi.slice(number, number + 25)) { const one = {}; for (const map of shuffle(["A", "C"])) { one[map] = (await page.evaluate(drawing, [map, id])).ms; add(pass, "first drawing: all 100 vi, once each", map, one[map]); } if (one.C >= one.A) sweep[pass].push(id); }
    else if (what === "pages") for (let i = 0; i < number; i++) for (const [n, phone] of shuffle(["A", "B", "C"].flatMap(n => [[n, false], [n, true]]))) for (const [k, v] of Object.entries(await steady(n, phone))) add(pass, k, n, v);
    else for (let i = 0; i < (made.includes(what) ? Math.min(runs, 8) : runs); i++) for (const map of shuffle(["A", "C"])) {
      const r = await page.evaluate(drawing, [map, what]); add(pass, `first drawing: ${what}`, map, r.ms); (elements[what] ??= {})[map] = r.elements;
      if (!made.includes(what)) { await wait(60); add(pass, `update: ${what}`, map, (await page.evaluate(update, [map, what, i])).work); }
    }
    done.push(name); if (file) writeFileSync(file, JSON.stringify({ seed, done, loads, result, sweep, elements, crashed }));
  }
} finally { await chrome.close(); for (const s of servers) { s.closeAllConnections(); s.close(); } }
if (!complete) { console.log(`stopped after ${done.length} blocks; run the same command again`); process.exit(3); }
console.log(`\nmilliseconds, 4× slowed; median / slowest of pass 1, then of pass 2. ${runs} runs for each graph, ${pages} for each page. Load ${Math.min(...loads.map(l => l[1]))} to ${Math.max(...loads.map(l => l[1]))}%, median ${at(loads.map(l => l[1]), .5)}%`);
for (const [what, by] of Object.entries(result)) {
  const names = Object.keys(by).sort(), winner = (pass, k) => names.reduce((x, y) => both(by[y][pass])[k] < both(by[x][pass])[k] ? y : x), win = [0, 1].map(pass => [winner(pass, 0), winner(pass, 1)]);
  const split = [win[0][0] !== win[1][0] && `medians disagree (${win[0][0]}, ${win[1][0]})`, win[0][1] !== win[1][1] && `slowest disagree (${win[0][1]}, ${win[1][1]})`].filter(Boolean).join(", ");
  console.log(`${what}: ${names.map(n => `${n} ${[0, 1].map(p => both(by[n][p]).map(v => v.toFixed(1)).join("/")).join("  ")}`).join("  |  ")}  =>  ${split || (win[0][0] === win[0][1] ? win[0][0] : `median ${win[0][0]}, slowest ${win[0][1]}`)}`);
}
console.log(`real workflows where C was not faster in its single run: pass 1 ${sweep[0].length} (${sweep[0]}), pass 2 ${sweep[1].length} (${sweep[1]})`);
console.log(`visits repeated because the page crashed: ${crashed.length} (${crashed})`);
console.log("elements", JSON.stringify(elements));
