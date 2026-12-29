// Is every state in the drawing the one of today's diagramModel?  node docs/design/diagram-prototype/scripts/parity.mjs
// Reads the finished HTML of the custom map, not its model: signs, words, names and lines, for every reachable session of every real workflow.
import { data, few, lab, report } from "./lab.mjs";
const { core, createElement, diagramModel, everySession, generated, layout, renderToStaticMarkup, todayTexts, WorkflowMap } = lab(), t = report("parity");
const strength = { inactive: 0, available: 1, chosen: 2, walked: 3 };
const text = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
let sessions = 0, lines = 0, steps = 0;

function read(html) {
  return html.split("<li ").slice(1).map(li => {
    const svg = li.slice(0, li.indexOf("</svg>")), attr = (n, s = li) => { const m = new RegExp(`\\b${n}="([^"]*)"`).exec(s); return m && text(m[1]); };
    return { words: text(li), seen: text(li.slice(li.indexOf('<svg class="map-sign"')).replace(/<svg.*?<\/svg>/gs, "").replace(/<span class="map-said">.*?<\/span>/g, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")), state: attr("class").split(" ")[0], pass: attr("class").includes("map-pass"), id: attr("data-id"), label: attr("aria-label", li.slice(li.indexOf("</svg>"))), pressed: attr("aria-pressed") === "true", current: attr("aria-current") === "step", option: /<em>(.*?)<\/em>/.exec(li)?.[1],
      paths: [...svg.matchAll(/<path class="(\w+)" d="([^"]*)"/g)].flatMap(([, state, d]) => d.split("M").slice(1).map(p => { const n = p.match(/-?[\d.]+/g).map(Number); return { state, a: n[0], b: p.includes("C") ? n.at(p.endsWith("V100") ? -3 : -2) : n[0] }; })) };
  });
}
function compare(name, workflow, session, view, locale, strict) {
  const words = todayTexts[locale], today = diagramModel(workflow, session, view, { nodes: workflow.nodes.map(node => ({ node, position: { x: 0, y: 0 } })), routes: new Map() }, words), place = layout(workflow);
  const rows = read(renderToStaticMarkup(createElement(WorkflowMap, { locale, workflow, session, view, onPreview() {} }))), at = new Map(rows.flatMap((r, i) => r.id ? [[r.id, i]] : []));
  sessions++;
  t.check(at.size === today.nodes.length, `${name}: ${at.size} of ${today.nodes.length} steps`);
  for (const node of today.nodes) {
    const row = rows[at.get(node.id)]; steps++;
    t.check(row?.state === node.state, `${name}: step ${node.id} is ${row?.state}, today ${node.state}`);
    t.check(row?.label.startsWith(node.label) && row.label.split(", ").includes(words[node.state]), `${name}: spoken "${row?.label}", today "${node.ariaLabel}"`);
    t.check(row?.seen.includes(node.label) && (node.state === "available" || row.seen.includes(words[node.state])), `${name}: on screen "${row?.seen}", today ${node.state}`);
    t.check(!node.decision || row.label.includes(words.decision), `${name}: ${node.id} is not called a decision`);
    t.check(row?.pressed === (view === node.id) && row.current === (node.state === "active"), `${name}: marks of ${node.id}`);
  }
  const stateOf = new Map(today.nodes.map(n => [n.id, n.state]));
  const x = c => (c - place.min) * place.unit + 16, near = (a, b) => Math.abs(a - b) <= 6;
  today.edges.forEach((edge, i) => {
    lines++;
    const from = at.get(edge.source), to = at.get(edge.target), found = expected => {
      let ends = [x(place.rows[from].column)];
      for (let r = from; r < to; r++) { const parts = rows[r].paths.filter(p => ends.some(e => r === from ? near(p.a, e) : Math.abs(p.a - e) < .01 || (near(p.a, e) && place.rows[r].pass?.edge === i)) && (strict ? p.state === expected : strength[p.state] >= strength[expected])); ends = parts.map(p => p.b); if (!ends.length) return false; }
      return ends.some(e => near(e, x(place.rows[to].column)));
    };
    // Walked: the step is done and the next one is reached. That follows from today's states alone.
    const walked = stateOf.get(edge.source) === "completed" && ["completed", "active"].includes(stateOf.get(edge.target));
    t.check(found(edge.selected ? (walked ? "walked" : "chosen") : edge.inactive ? "inactive" : "available"), `${name}: line ${edge.source} > ${edge.target} ${edge.option ?? ""}`);
    if (edge.label) t.check(rows.some((r, k) => r.option && text(r.option) === edge.label && (k === to || (r.pass && k > from && k < to && r.words.includes(workflow.nodes.find(n => n.id === edge.target).label)))), `${name}: option "${edge.label}" is not named at its step`);
  });
}
const real = data();
const every = few ? 9 : 1, some = list => list.filter((_, i) => i % every === 0);
for (const locale of ["vi", "en"]) for (const w of some(real[locale])) {
  const all = everySession(w);
  compare(`${locale} ${w.id} not started`, w, null, w.entryNode, locale, true);
  all.forEach((s, k) => compare(`${locale} ${w.id} #${k}`, w, s, w.nodes[k % w.nodes.length].id, locale, true));
  // Saved, read again, and the choice changed afterwards.
  for (const s of all.filter(s => s.status === "completed")) {
    const saved = core.restore(w, JSON.parse(JSON.stringify(s))); compare(`${locale} ${w.id} restored`, w, saved.session ?? saved, null, locale, true);
    for (const node of w.nodes) for (const option of node.options ?? []) if (s.decisions[node.id] && s.decisions[node.id] !== option.id) { const changed = core.transition(w, s, { type: "choose", nodeId: node.id, optionId: option.id }); compare(`${locale} ${w.id} changed to ${option.id}`, w, changed, null, locale, true); }
  }
}
t.note(`real workflows: ${sessions} drawings, ${steps} steps, ${lines} lines`);
// Records that are damaged: the map must do what today's map does with the same object, and what the engine refuses never reaches a map.
let refused = 0, drawn = 0, both = 0;
for (const w of some(real.vi)) {
  const good = everySession(w).at(-1), decision = w.nodes.find(n => n.type === "decision")?.id, broken = { "unknown choice": { ...good, decisions: decision ? { [decision]: "gone" } : { nothing: "gone" } }, "unknown step": { ...good, activeNodeId: "gone" }, "no completed steps": { ...good, completedNodeIds: [] }, "foreign step completed": { ...good, completedNodeIds: [...good.completedNodeIds, "gone"] }, "choices missing": { ...good, decisions: {} }, "half a record": { workflowId: w.id }, "other version": { ...good, workflowVersion: "0.0.1", graphSignature: "x" }, text: "{corrupt" };
  for (const [name, record] of Object.entries(broken)) {
    let session = null; try { const r = core.restore(w, record); session = r?.session ?? (r?.activeNodeId ? r : null); } catch { /* refused */ }
    if (session) { drawn++; compare(`${w.id} ${name}, restored`, w, session, null, "vi", true); } else refused++;
    if (typeof record !== "object") continue;
    let a = "", c = ""; try { diagramModel(w, record, null); } catch (e) { a = e.message; } try { renderToStaticMarkup(createElement(WorkflowMap, { locale: "vi", workflow: w, session: record, view: null, onPreview() {} })); } catch (e) { c = e.message; }
    both++; t.check(!!a === !!c, `${w.id} ${name}: today "${a}", custom "${c}"`);
    if (!a) compare(`${w.id} ${name}, direct`, w, record, null, "vi", true);
  }
}
t.note(`damaged records: engine refuses ${refused}, repairs and draws ${drawn}; given directly to the map: ${both}, same answer as today in all unless listed`);
sessions = 0;
for (const w of generated().filter(w => w.edges.length < (few ? 40 : 400))) { compare(w.id, w, null, null, "vi", false); everySession(w, 40).forEach((s, k) => compare(`${w.id} #${k}`, w, s, null, "vi", false)); }
t.note(`generated graphs: ${sessions} drawings`);
// Static HTML and semantics.
const sample = renderToStaticMarkup(createElement(WorkflowMap, { locale: "vi", workflow: real.vi[0], session: null, view: null, onPreview() {} }));
t.check(!/\sstyle=|<style|<script|https?:/.test(sample), "static HTML has a style, a script or an address");
t.end();
