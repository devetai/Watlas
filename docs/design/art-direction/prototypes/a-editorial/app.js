/* Direction A, Editorial Atlas. Route geometry, the four pages, the run of one workflow. Prototype only. */
const W = window.WATLAS, K = window.KIT, { esc } = K;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
/** Three marks from the type case: about equal (AI: close, to be checked), braces (code), pilcrow (writing).
    The first is two tildes of Newsreader, because the font files hold no such sign. */
const SIGN = { ai: '<span class="near"><b>~</b><b>~</b></span>', development: "{ }", "content-creation": "¶" };
const sign = d => `<span class="sign" data-sign="${d}" aria-hidden="true">${SIGN[d]}</span>`;
const byId = Object.fromEntries(W.workflows.map(w => [w.id, w]));
const r1 = n => Math.round(n * 10) / 10;

/* ---------- icons: 20 px, 1.25 line, square ends ---------- */
const ICON = {
  search: '<circle cx="8.5" cy="8.5" r="5.5"/><path d="m12.5 12.5 5 5"/>',
  save: '<path d="M5 2.5h10v15l-5-4-5 4z"/>',
  saved: '<path class="solid" d="M5 2.5h10v15l-5-4-5 4z"/>',
  link: '<path d="M8 12.5 12.5 8M9 6l2.5-2.5a3.5 3.5 0 0 1 5 5L14 11M11 14l-2.5 2.5a3.5 3.5 0 0 1-5-5L6 9"/>',
  reset: '<path d="M4 10a6 6 0 1 0 2-4.5L3.5 8M3.5 3.5V8H8"/>',
  next: '<path d="M2.5 10h14M12 5l5 5-5 5"/>',
  back: '<path d="M17.5 10h-14M8 5l-5 5 5 5"/>',
  check: '<path d="m3.5 10.5 4 4 9-10"/>',
  map: '<path d="M10 1.5V6M10 6C3.5 7.5 3.5 12.5 10 14M10 6c6.5 1.5 6.5 6.5 0 8M10 14v4.5"/>',
  theme: '<circle cx="10" cy="10" r="7"/><path class="solid" d="M10 3a7 7 0 0 1 0 14z"/>',
  menu: '<path d="M2.5 6h15M2.5 14h15"/>',
  close: '<path d="m4 4 12 12M16 4 4 16"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true">${ICON[name]}</svg>`;

/* ---------- the route: one bold line for each way through; the lines part at a decision ---------- */
const read = w => {
  const all = [], { row, rows } = K.layout(w);
  (function walk(id, seen) {
    const next = w.edges.filter(e => e.source === id), way = [...seen, id];
    if (next.length) for (const e of next) walk(e.target, way); else all.push(way);
  })(w.nodes.find(n => n.type === "start").id, []);
  const n = all.length, t = all.map((_, i) => n > 1 ? -1 + 2 * i / (n - 1) : 0), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const on = id => all.flatMap((way, i) => way.includes(id) ? [i] : []), common = id => on(id).length === n;
  const lane = Object.fromEntries(w.nodes.map(x => [x.id, common(x.id) ? 0 : mean(on(x.id).map(i => t[i]))]));
  const byRow = Array.from({ length: rows }, (_, r) => w.nodes.filter(x => row[x.id] === r).map(x => x.id));
  /** Offsets of every way at every place. amp: half width of the opening; gap: distance of the lines where they run together. */
  const offsets = (places, amp, gap) => all.map((way, i) => places.map((ids, k) => {
    const part = id => id && !common(id), at = list => list.flat().find(id => way.includes(id)), own = at([ids]), before = at(places.slice(0, k).reverse()), after = at(places.slice(k + 1));
    // Two branches that have met stay together while they pass the stops of a third.
    const held = own ? own : part(before) && part(after) && on(before).length > 1 ? before : null;
    if (part(held)) return lane[held] * amp + (i - mean(on(held))) * gap;
    return ids.some(common) ? (i - (n - 1) / 2) * gap : t[i] * amp;
  }));
  return { all, n, row, rows, lane, common, byRow, offsets };
};
/** A line through points; it bends only where the offset changes. */
const curve = (xs, ys, flip) => {
  const p = (a, b) => flip ? `${r1(b)} ${r1(a)}` : `${r1(a)} ${r1(b)}`;
  let d = `M${p(xs[0], ys[0])}`;
  for (let i = 1; i < xs.length; i++) { const mid = (xs[i - 1] + xs[i]) / 2; d += ys[i] === ys[i - 1] ? `L${p(xs[i], ys[i])}` : `C${p(mid, ys[i - 1])} ${p(mid, ys[i])} ${p(xs[i], ys[i])}`; }
  return d;
};
/** Shading, not data: fine lines between neighboring ways. It gives the place of the choice a tone. */
const shade = (xs, ys, per, flip) => ys.slice(1).flatMap((b, k) => Array.from({ length: per }, (_, j) => { const f = (j + 1) / (per + 1); return `<path d="${curve(xs, b.map((y, i) => ys[k][i] * (1 - f) + y * f), flip)}"/>`; })).join("");
const drawn = (xs, ys, per, flip) => `<g class="shade">${per ? shade(xs, ys, Math.max(1, Math.round(per / (ys.length - 1 || 1))), flip) : ""}</g>${ys.map(y => `<path class="way" d="${curve(xs, y, flip)}"/>`).join("")}`;

/** Small figure for running text. Same step length everywhere, so longer work is a longer line. */
const figure = (w, step = 11) => {
  const g = read(w), amp = g.n > 1 ? 4 + 1.5 * g.n : 0, xs = g.byRow.map((_, i) => 4 + i * step), h = Math.max(amp + 3, 9), width = 8 + (g.rows - 1) * step;
  const mark = n => {
    const x = xs[g.row[n.id]], y = r1(g.lane[n.id] * amp);
    return n.type === "decision" ? `<path class="solid" d="M${x}-4.5l4.5 4.5-4.5 4.5-4.5-4.5z"/>` : n.type === "checkpoint" ? `<path class="hollow" d="M${x} ${r1(y - 5)}l4.8 8.5h-9.6z"/>`
      : n.type === "end" ? `<path class="stop" d="M${x}-5.5v11"/>` : n.type === "start" ? `<circle class="hollow" cx="${x}" cy="0" r="3"/>` : `<path d="M${x} ${r1(y - 2)}v4"/>`;
  };
  return `<svg class="figure" width="${width}" height="${h * 2}" viewBox="0 ${-h} ${width} ${h * 2}" aria-hidden="true">${g.offsets(g.byRow, amp, 3).map(y => `<path d="${curve(xs, y)}"/>`).join("")}${w.nodes.map(mark).join("")}</svg>`;
};
/** Workflows of an ordered path, end to end. */
const chain = (ids, step = 6.5) => {
  let x = 4, out = "";
  for (const id of ids) {
    const g = read(byId[id]), xs = g.byRow.map((_, i) => x + i * step);
    out += g.offsets(g.byRow, 9, 3).map(y => `<path d="${curve(xs, y)}"/>`).join("") + `<circle class="hollow" cx="${x}" cy="0" r="3"/>`;
    x = xs.at(-1) + step;
  }
  return `<svg class="chain" width="${x + 2}" height="24" viewBox="0 -12 ${x + 2} 24" aria-hidden="true">${out}<path class="stop" d="M${x - step}-6v12"/></svg>`;
};
/** Cover of a collection: every workflow in it, one under another, decisions where they really are. */
const cover = (ids, width, height) => {
  const gs = ids.map(id => read(byId[id])), most = Math.max(...gs.map(g => g.rows)), rowH = height / ids.length, step = width / (most - 1);
  return gs.map((g, i) => { const xs = g.byRow.map((_, k) => k * step);
    return `<g transform="translate(0 ${r1(rowH * (i + .5))})">${drawn(xs, g.offsets(g.byRow, rowH * .46, 4), 6)}<path class="stop" d="M${r1(xs.at(-1))}-7v14"/></g>`; }).join("");
};

/* Type is told by shape, state by fill and line. */
const SHAPE = {
  start: '<circle r="6"/>', action: '<path d="M-5.5-5.5h11v11h-11z"/>', decision: '<path d="M0-8.5 8.5 0 0 8.5-8.5 0z"/>',
  checkpoint: '<path d="M0-8 8.5 6.5h-17z"/>', end: '<circle r="7.5"/><circle class="core" r="3"/>',
};
const node = (type, state = "open") => `<svg class="node" data-type="${type}" data-state="${state}" viewBox="-14 -14 28 28" aria-hidden="true">${state === "active" ? '<circle class="halo" r="12.5"/>' : ""}${SHAPE[type]}</svg>`;

/** One rule for counting, everywhere: the steps on a way from start to end, without these two. A range if the ways differ. */
const count = list => { const n = list.map(way => way.length - 2), min = Math.min(...n), max = Math.max(...n); return { min, max, text: min === max ? `${min}` : `${min} đến ${max}` }; };
const steps = w => `${count(read(w).all).text} bước`;
const facts = w => `${w.minutes} phút, ${w.difficultyLabel.toLowerCase()}`;
const branch = w => { const n = read(w).n; return n > 1 ? `một điểm chọn, ${n} lối đi` : "không rẽ nhánh"; };
const link = w => `workspace.html#${w.id}`;
const entry = (w, tag = "li") => `<${tag}><a href="${link(w)}">${esc(w.title)}</a><p>${figure(w)}<span>${steps(w)}<span class="said">, ${branch(w)}</span>, ${facts(w)}</span></p></${tag}>`;
const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
/** Every word must occur; hits in the title come first. */
const search = (text, list = W.workflows) => {
  const words = fold(text).split(/\s+/).filter(Boolean), inTitle = w => words.every(x => fold(w.title).includes(x));
  const found = list.filter(w => { const all = fold(`${w.title} ${w.summary} ${w.topicLabel}`); return words.every(x => all.includes(x)); });
  return words.length ? [...found.filter(inTitle), ...found.filter(w => !inTitle(w))] : found;
};
const wide = matchMedia("(min-width: 60rem)");

/* ---------- frame ---------- */
const page = document.body.dataset.page;
const nav = [["explore.html", "Khám phá", "explore"], ["home.html#lo-trinh", "Bộ sưu tập"], ["home.html#huong-dan", "Hướng dẫn"], ["workspace.html", "Workflow của tôi"], ["#gioi-thieu", "Giới thiệu"]];
$(".masthead").innerHTML = `<a class="wordmark" href="home.html" aria-label="Watlas – Trang chủ"><span class="mark" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M3 1H4.1L8.05 23 12 1 15.95 23 19.9 1H21V23H3ZM6.8 1H10.85L8.83 12.3ZM14.7 1H18.75L16.73 12.3Z"/></svg></span>watlas</a>
  <button type="button" class="menu" aria-expanded="false" aria-controls="nav">${icon("menu")}<span>Menu</span></button>
  <nav class="bar" id="nav" aria-label="Điều hướng chính">${nav.map(([href, label, id]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
  <div class="prefs"><a href="#" lang="en" hreflang="en">English</a><button type="button" id="theme"></button></div>`;
$(".colophon").innerHTML = `<p>Tiến độ được lưu ngay trên trình duyệt của bạn, không cần tài khoản.</p>
  <p id="huong-dan">Hướng dẫn: ${W.guides.map(g => `<a href="#huong-dan">${esc(g.title)}</a>`).join(" <span aria-hidden=\"true\">/</span> ")}</p>
  <p>Bài viết dùng lại được theo CC BY-SA 4.0, mã mẫu và prompt theo MIT-0. <a href="board.html">Bảng định hướng</a></p>`;
const theme = $("#theme"), nameTheme = () => { theme.innerHTML = `${icon("theme")}<span>${document.documentElement.dataset.theme === "dark" ? "Nền sáng" : "Nền tối"}</span>`; };
nameTheme(); theme.onclick = () => { K.toggleTheme(); nameTheme(); };
const menu = $(".menu"); menu.onclick = () => menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"));
$$("[data-icon]").forEach(e => { e.innerHTML = icon(e.dataset.icon) + e.innerHTML; });

/* ---------- upright route with typeset labels: map of the workspace, plate on a phone ---------- */
const AMP = 34;
const column = w => {
  const g = read(w), order = [...w.nodes].sort((a, b) => g.row[a.id] - g.row[b.id]), xs = order.map((_, i) => (i + .5) * 100), ys = g.offsets(order.map(n => [n.id]), AMP, 4);
  return { g, order, xs, ys, svg: inner => `<svg class="track" viewBox="0 0 96 ${order.length * 100}" preserveAspectRatio="none" aria-hidden="true"><g transform="translate(48 0)">${inner}</g></svg>` };
};
const laneOf = (g, id) => `lane-${Math.round(g.lane[id] * 100)}${g.common(id) ? "" : " part"}`;

/** Plate: lying on a wide page, upright on a phone. Options are named only where the data names them. */
const plate = (box, w, heading, named) => {
  const g = read(w), v = column(w), amp = 118, last = g.rows - 1, isOpen = g.byRow.map(ids => !ids.some(g.common));
  const cols = g.byRow.map((ids, r) => isOpen[r] ? 2.1 : r === 0 ? .8 : r === last ? .7 : isOpen[r - 1] || isOpen[r + 1] ? 1.25 : 1), sum = cols.reduce((a, b) => a + b);
  const xs = cols.map((c, i) => 1000 * (cols.slice(0, i).reduce((a, b) => a + b, 0) + c / 2) / sum);
  const option = id => { const e = w.edges.find(e => e.target === id && e.option); return e && named?.find(o => o.id === e.option)?.label; };
  box.innerHTML = `<div class="plate-title">${heading}<a class="text" href="${link(w)}">Mở workflow ${icon("next")}</a></div>
    <dl class="plate-facts"><div><dt>Thời lượng</dt><dd>${w.minutes} phút</dd></div><div><dt>Độ dài</dt><dd>${steps(w)}</dd></div><div><dt>Độ khó</dt><dd>${w.difficultyLabel}</dd></div><div><dt>Lĩnh vực</dt><dd>${sign(w.domain)} ${w.domainLabel}</dd></div></dl>
    <div class="drawing"><svg class="wide" viewBox="0 -150 1000 300" preserveAspectRatio="none" aria-hidden="true">${drawn(xs, g.offsets(g.byRow, amp, 10 / (g.n - 1 || 1)), 14)}</svg>
    ${v.svg(drawn(v.xs, v.ys, 6, true))}<ol aria-label="Các bước trong quy trình">${v.order.map(n => `<li class="${laneOf(g, n.id)}" data-type="${n.type}">${node(n.type)}<span>${option(n.id) ? `<i>${esc(option(n.id))}</i>` : ""}${esc(n.label)}</span></li>`).join("")}</ol></div>`;
  $("ol", box).style.setProperty("--cols", cols.map(c => `${c}fr`).join(" "));
  $$("li", box).forEach((li, i) => li.style.setProperty("--col", g.row[v.order[i].id] + 1));
};

/* ---------- home ---------- */
function home() {
  const w = byId["debug-reproduction"];
  plate($(".plate"), w, `<h2 id="plate-title"><a href="${link(w)}">${esc(w.title)}</a></h2>`, W.workspace.workflow.nodes.find(n => n.type === "decision").options);
  $("#fields").innerHTML = W.domains.map(d => {
    const own = W.workflows.filter(w => w.domain === d.id), topics = W.topics.filter(t => t.domain === d.id).map(t => [t, own.filter(w => w.topic === t.id).length]).sort((a, b) => b[1] - a[1]);
    return `<div class="field"><a class="field-name" href="explore.html?domain=${d.id}">${sign(d.id)}<strong>${d.label}</strong><span>${own.length} workflow</span></a>
      <ul>${topics.slice(0, 5).map(([t]) => `<li><a href="explore.html?domain=${d.id}&amp;topic=${t.id}">${esc(t.label)}</a></li>`).join("")}</ul></div>`; }).join("");
  $("#paths").innerHTML = W.collections.filter(c => c.path).map(c => {
    const list = c.workflowIds.map(id => byId[id]);
    return `<li><h3>${esc(c.title.replace("Lộ trình: ", ""))}</h3>${chain(c.workflowIds)}
      <p><span>Từ <a href="${link(list[0])}">${esc(list[0].title)}</a></span> <span>đến <a href="${link(list.at(-1))}">${esc(list.at(-1).title)}</a></span></p><p class="amount">${list.length} workflow</p></li>`; }).join("");
  // Results while typing: plain links under the field. Enter or the button opens all of them in Explore.
  const form = $(".find"), q = $("#q"), hits = $("#hits"), said = $("#said"), hide = () => { hits.hidden = true; };
  const draw = () => {
    const text = q.value.trim(), found = text ? search(text) : [];
    hits.hidden = !text; said.textContent = text ? `${found.length} workflow phù hợp` : "";
    hits.innerHTML = found.slice(0, 5).map(w => `<li><a href="${link(w)}"><span>${esc(w.title)}</span><small>${w.domainLabel}, ${w.minutes} phút</small></a></li>`).join("")
      + `<li class="all">${found.length ? `<a href="explore.html?q=${encodeURIComponent(text)}">Xem ${found.length} kết quả trong Khám phá ${icon("next")}</a>` : `<p>Chưa có workflow phù hợp. <a href="explore.html">Xem tất cả workflow</a></p>`}</li>`;
  };
  q.oninput = q.onfocus = draw; form.onfocusout = e => { if (!form.contains(e.relatedTarget)) hide(); };
  form.onkeydown = e => { if (e.key === "Escape") { e.preventDefault(); q.focus(); hide(); } };
}

/* ---------- explore ---------- */
const PER_PAGE = 36;
function explore() {
  const fields = { q: $("#q"), domain: $("#domain"), topic: $("#topic"), level: $("#level") }, { q, domain, topic, level } = fields;
  const option = o => `<option value="${o.id}">${esc(o.label)}</option>`, all = '<option value="">tất cả</option>', of = d => W.topics.filter(t => t.domain === d);
  const topics = () => { const was = topic.value; topic.innerHTML = all + (domain.value ? of(domain.value).map(option).join("") : W.domains.map(d => `<optgroup label="${d.label}">${of(d.id).map(option).join("")}</optgroup>`).join("")); topic.value = was; if (topic.selectedIndex < 0) topic.value = ""; };
  domain.innerHTML = all + W.domains.map(option).join(""); level.innerHTML = all + W.difficulties.map(option).join("");
  const set = (e, name) => { e.value = K.query.get(name) ?? ""; if (e.selectedIndex < 0) e.value = ""; };
  set(q, "q"); set(domain, "domain"); topics(); set(topic, "topic"); set(level, "level");
  let at = Math.max(1, parseInt(K.query.get("page"), 10) || 1);
  const small = inner => `<svg class="figure" width="16" height="16" viewBox="-8 -8 16 16" aria-hidden="true">${inner}</svg>`;
  $("#key").innerHTML = `<span>${figure(byId["debug-reproduction"])}Đường càng dài, workflow càng nhiều bước.</span><span>${small('<path class="solid" d="M0-4.5 4.5 0 0 4.5-4.5 0z"/>')}chỗ phải chọn</span><span>${small('<path class="hollow" d="M0-5 4.8 3.5h-9.6z"/>')}điểm kiểm tra</span>`;
  const address = n => { const p = new URLSearchParams(); if (K.query.has("theme")) p.set("theme", K.query.get("theme")); for (const [k, e] of Object.entries(fields)) if (e.value.trim()) p.set(k, e.value.trim()); if (n > 1) p.set("page", n); return `${location.pathname}?${p}`.replace(/\?$/, ""); };
  const rank = Object.fromEntries(W.topics.map((t, i) => [t.id, W.domains.findIndex(d => d.id === t.domain) * 100 + i]));
  const draw = () => {
    const found = search(q.value, W.workflows.filter(w => (!domain.value || w.domain === domain.value) && (!topic.value || w.topic === topic.value) && (!level.value || w.difficulty === level.value))).sort((a, b) => rank[a.topic] - rank[b.topic]);
    const pages = Math.max(1, Math.ceil(found.length / PER_PAGE)); at = Math.min(at, pages);
    const shown = found.slice((at - 1) * PER_PAGE, at * PER_PAGE);
    try { history.replaceState(null, "", address(at)); } catch { /* a page from disk may refuse; the filters still work */ }
    $("#count").textContent = `${found.length} workflow`; $("#clear").hidden = !Object.values(fields).some(e => e.value);
    $("#index").innerHTML = found.length ? W.domains.map(d => {
      const own = shown.filter(w => w.domain === d.id); if (!own.length) return "";
      return `<section class="letter" aria-labelledby="d-${d.id}"><header><h2 id="d-${d.id}">${sign(d.id)}${d.label}</h2><p>${found.filter(w => w.domain === d.id).length} workflow</p></header>
        <div class="entries">${of(d.id).map(t => [t, own.filter(w => w.topic === t.id)]).filter(([, l]) => l.length).map(([t, list]) => `<section><h3>${esc(t.label)}</h3><ul>${list.map(w => entry(w)).join("")}</ul></section>`).join("")}</div></section>`; }).join("")
      + (pages > 1 ? `<nav class="pages" aria-label="Trang kết quả">${at > 1 ? `<a class="text" href="${esc(address(at - 1))}">${icon("back")}Trang trước</a>` : "<span></span>"}<span>Trang ${at}/${pages}</span>${at < pages ? `<a class="text" href="${esc(address(at + 1))}">Trang sau${icon("next")}</a>` : "<span></span>"}</nav>` : "")
      : `<div class="empty"><p>Không có workflow phù hợp với bộ lọc.</p><p>Hãy bỏ bớt điều kiện ở trên hoặc xem lại toàn bộ thư viện.</p><button type="button" class="button" id="all">Xem tất cả workflow</button></div>`;
    $("#all")?.addEventListener("click", clear);
  };
  const again = () => { at = 1; draw(); }, clear = () => { for (const e of Object.values(fields)) e.value = ""; topics(); again(); q.focus(); };
  $("#clear").onclick = clear; q.oninput = topic.onchange = level.onchange = again; domain.onchange = () => { topics(); again(); };
  $("#filters").onsubmit = e => { e.preventDefault(); again(); };
  draw();
}

/* ---------- workspace ---------- */
const KIND = { start: "Bắt đầu", action: "Thực hiện", decision: "Quyết định", checkpoint: "Điểm kiểm tra", end: "Kết thúc" };
const STATE = { done: "đã xong", active: "bạn đang ở đây", open: "", skipped: "không đi nhánh này" };
function workspace() {
  const info = byId[decodeURIComponent(location.hash.slice(1))] ?? byId["debug-reproduction"], full = info.id === W.workspace.workflow.id, w = full ? W.workspace.workflow : info;
  const v = column(w), { g } = v, of = id => w.nodes.find(n => n.id === id), from = id => w.edges.filter(e => e.source === id);
  const begin = from("start")[0].target, fresh = () => ({ active: begin, done: ["start"], choices: {}, ticked: {} });
  let run = full ? { ...structuredClone(K.sample), ticked: { "capture/facts": true, "capture/baseline": true } } : fresh(), view = run.active;
  /** Where a choice leads. A branch without a name would be called by its first step. */
  const target = (id, option) => from(id).find(e => e.option === option)?.target;
  const options = n => from(n.id).map(e => ({ id: e.option, to: of(e.target), label: n.options?.find(o => o.id === e.option)?.label ?? (g.common(e.target) ? `Đi thẳng: ${of(e.target).label}` : of(e.target).label) }));
  /** The name of the branch that begins at a step. A step where branches meet again belongs to none. */
  const optionTo = id => { const e = g.common(id) ? undefined : w.edges.find(e => e.target === id && e.option); return e && of(e.source).options?.find(o => o.id === e.option)?.label; };
  const fits = way => Object.entries(run.choices).every(([id, option]) => way[way.indexOf(id) + 1] === target(id, option));
  const left = () => g.all.filter(fits), wayTo = id => left().find(way => way.includes(id)) ?? g.all.find(way => way.includes(id));

  document.title = `${w.title} – Watlas`; $("h1").textContent = w.title;
  $(".facts").innerHTML = `<span>${sign(w.domain)} ${info.domainLabel}</span><span>${info.minutes} phút</span><span>${info.difficultyLabel}</span><a href="#chuan-bi">${full ? "Chuẩn bị và kết quả" : "Về workflow này"}</a>`;
  $(".facts a").onclick = e => { e.preventDefault(); $("#chuan-bi").scrollIntoView(); $("#chuan-bi h2").focus({ preventScroll: true }); };
  const save = $("#save"), copy = $("#copy"); let kept = false;
  const nameSave = () => { save.innerHTML = `${icon(kept ? "saved" : "save")}<span>${kept ? "Đã lưu" : "Lưu"}<span class="more"> workflow</span></span>`; };
  nameSave(); save.onclick = () => { kept = !kept; nameSave(); };
  copy.innerHTML = icon("link") + "Sao chép liên kết";
  copy.onclick = async () => { try { await navigator.clipboard.writeText(location.href); copy.innerHTML = icon("check") + "Đã sao chép"; } catch { copy.innerHTML = icon("link") + "Hãy tự sao chép địa chỉ"; } setTimeout(() => { copy.innerHTML = icon("link") + "Sao chép liên kết"; }, 1800); };
  $("#reset").innerHTML = icon("reset") + "Đặt lại";
  $("#reset").onclick = () => { if (confirm("Xóa tiến độ đã lưu của workflow này và bắt đầu lại từ đầu? Không thể hoàn tác.")) { run = fresh(); show(run.active); } };

  /** Lines of the map in the state of the run. Once a branch is chosen the lines become one. */
  const lines = (xs, places, amp, gap, at, flip) => {
    const alone = left().length === 1, ys = g.offsets(places, amp, alone ? 0 : gap), shared = places.map(ids => ids.some(g.common)), seg = { skipped: "", open: "", taken: "" };
    g.all.forEach((way, p) => { for (let i = 1; i < xs.length; i++) {
      const dead = !fits(way); if (dead && shared[i] && shared[i - 1]) continue;
      const state = dead ? "skipped" : i <= at ? "taken" : "open";
      // What is behind the reader is one line, also while several ways are still open ahead.
      if (state === "taken" && !alone && (p || !shared[i] || !shared[i - 1])) continue;
      seg[state] += `<path class="seg" data-state="${state}" d="${curve([xs[i - 1], xs[i]], state === "taken" && !alone ? [0, 0] : [ys[p][i - 1], ys[p][i]], flip)}"/>`;
    } });
    return seg.skipped + seg.open + seg.taken;
  };
  const drawMap = () => {
    const { node: state } = K.run(w, run), opened = $("#map details")?.open ?? wide.matches, amp = 9 * (g.n - 1), xs = g.byRow.map((_, i) => 12 + i * 326 / (g.rows - 1)), h = amp + 14;
    const strip = `<svg class="strip" viewBox="0 ${-h} 350 ${h * 2}" aria-hidden="true">${lines(xs, g.byRow, amp, 3, g.row[run.active])}${w.nodes.map(n => `<g transform="translate(${r1(xs[g.row[n.id]])} ${r1(g.lane[n.id] * amp)}) scale(.8)" class="node" data-type="${n.type}" data-state="${state[n.id]}">${state[n.id] === "active" ? '<circle class="halo" r="12.5"/>' : ""}${SHAPE[n.type]}</g>`).join("")}</svg>`;
    $("#map").innerHTML = `${strip}<details${opened ? " open" : ""}><summary>${icon("map")}Xem sơ đồ và các bước</summary><div class="column">${v.svg(lines(v.xs, v.order.map(n => [n.id]), AMP, 4, v.order.findIndex(n => n.id === run.active), true))}
      <ol>${v.order.map(n => { const s = state[n.id]; const option = optionTo(n.id), note = [s === "skipped" && option ? "không đi" : STATE[s], option && `nhánh “${option}”`].filter(Boolean).join(" · "); return `<li class="${laneOf(g, n.id)}" data-state="${s}"><button type="button" data-id="${n.id}"${n.id === view ? ' aria-current="step"' : ""}>${node(n.type, s)}<span class="name">${esc(n.label)}</span>${note ? `<span class="note-state">${esc(note)}</span>` : ""}<span class="said"> ${KIND[n.type]}</span></button></li>`; }).join("")}</ol></div></details>
      <figcaption>Sơ đồ quy trình. Chọn một bước để đọc trước; tiến độ không đổi.</figcaption>`;
    $$("#map button").forEach(b => { b.onclick = () => { if (!wide.matches) return show(b.dataset.id); view = b.dataset.id; draw(); $(`#map [data-id="${view}"]`).focus({ preventScroll: true }); }; });
    const total = count(left()), way = wayTo(run.active).slice(1, -1), done = way.filter(id => run.done.includes(id)).length, text = total.min === total.max ? `${done}/${total.max} bước đã xong` : `${done} bước đã xong, tổng ${total.text} bước`;
    const gauge = $("#gauge"); gauge.setAttribute("aria-valuemax", total.max); gauge.setAttribute("aria-valuenow", done); gauge.setAttribute("aria-valuetext", text);
    gauge.innerHTML = `<ol aria-hidden="true">${Array.from({ length: total.max }, (_, i) => `<li data-state="${i < done ? "done" : i === way.indexOf(run.active) ? "active" : i < total.min ? "open" : "maybe"}"></li>`).join("")}</ol><span>${text}</span>`;
  };
  const drawTurn = () => {
    const way = wayTo(view), i = way.indexOf(view), waits = of(view).type === "decision" && !run.choices[view], button = (id, cls, sign, word) => `<button type="button" data-go="${id}" class="${cls}">${icon(sign)}<span>${word}</span><i>${esc(of(id).label)}</i></button>`;
    $("#turn").innerHTML = (i > 0 ? button(way[i - 1], "", "back", "Bước trước") : "<span></span>") + (waits ? "<p>Bước sau tùy nhánh bạn chọn.</p>" : i < way.length - 1 ? button(way[i + 1], "on", "next", view === run.active ? "Đọc trước" : "Bước sau") : "");
    $$("#step [data-go], #turn [data-go]").forEach(b => { b.onclick = () => show(b.dataset.go); });
  };
  const drawStep = () => {
    const n = of(view), now = view === run.active, past = run.done.includes(view), way = wayTo(view), kind = KIND[n.type].toLowerCase();
    const where = n.type === "start" || n.type === "end" ? KIND[n.type] : fits(way) ? `Bước ${way.indexOf(view)}, ${kind}` : `Nhánh khác, ${kind}`;
    const back = now ? "" : `<p class="preview"><strong>${past ? "Đang xem lại." : "Đang xem trước."}</strong> ${past ? "Bước này đã hoàn thành." : "Chỉ xem hướng dẫn; tiến độ không thay đổi."} <button type="button" class="text" data-go="${run.active}">Về bước đang làm</button></p>`;
    const body = n.type === "start" ? `<p>Chọn một bước trên sơ đồ để đọc trước hướng dẫn, hoặc bắt đầu để làm từng bước.</p>`
      : n.type === "end" ? `<p>${now ? `Bạn đã xong ${way.length - 2} bước. ` : ""}${full ? `Kiểm tra bạn đã có:</p><ul>${W.workspace.outputs.map(o => `<li>${esc(o)}</li>`).join("")}</ul>` : "Tiến độ vẫn được giữ để bạn xem lại.</p>"}`
      : full ? K.blocks(K.content(view)) : `<p>Bản thử này chỉ có nội dung đầy đủ của một workflow, nên bước này mới có tên.</p>`;
    $("#step").innerHTML = `${back}<header><h2 tabindex="-1">${esc(n.type === "end" && now ? "Hoàn thành workflow" : n.label)}</h2><p>${where}</p></header><div class="text-body">${body}</div>`;
    $$("#step .code").forEach(f => { f.insertAdjacentHTML("afterbegin", `<figcaption>${f.dataset.lang}<button type="button" class="text">Sao chép</button></figcaption>`); const pre = $("pre", f); pre.tabIndex = 0; pre.setAttribute("role", "region"); pre.setAttribute("aria-label", "Đoạn mã");
      $("button", f).onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(pre.textContent); b.textContent = "Đã sao chép"; } catch { b.textContent = "Hãy tự sao chép"; } setTimeout(() => { b.textContent = "Sao chép"; }, 1800); }; });
  };
  const next = () => (full ? W.workspace.relatedIds.map(id => byId[id]) : W.workflows.filter(x => x.id !== w.id && x.topic === info.topic).concat(W.workflows.filter(x => x.domain === info.domain && x.topic !== info.topic))).slice(0, 4);
  const drawCheck = () => {
    const n = of(view), now = view === run.active, past = run.done.includes(view), box = $("#todo"), key = c => `${n.id}/${c.id}`;
    const items = [...(n.checklist ?? []), ...(n.type === "checkpoint" ? [{ id: "confirm", label: "Đã kiểm tra kết quả theo hướng dẫn", required: true }] : [])];
    box.innerHTML = n.type === "start" ? "" : n.type === "end" ? now ? `<h3>Tiếp theo</h3><ul class="plain">${next().slice(0, 3).map(x => `<li><a href="${link(x)}">${esc(x.title)}</a></li>`).join("")}</ul>` : ""
      : n.type === "decision" ? `<fieldset><legend>Chọn nhánh</legend>${options(n).map(o => `<label><input type="radio" name="branch" value="${o.id}"${run.choices[n.id] === o.id ? " checked" : ""}${now || past ? "" : " disabled"}><span>${esc(o.label)}${n.options ? `<small>Bước tiếp: ${esc(o.to.label)}</small>` : ""}</span></label>`).join("")}</fieldset>${past ? "<p>Bạn có thể đổi lựa chọn trước đây; tiến độ sau lựa chọn có thể bị xóa.</p>" : ""}`
      : items.length ? `<fieldset><legend>Checklist</legend>${items.map(c => `<label><input type="checkbox" value="${key(c)}"${run.ticked[key(c)] || past ? " checked" : ""}${now ? "" : " disabled"}><span>${esc(c.label)}${c.required ? "<small>Bắt buộc</small>" : ""}</span></label>`).join("")}</fieldset>` : "";
    if (now && n.type !== "end") box.insertAdjacentHTML("beforeend", `<button type="button" class="button" id="complete" aria-describedby="gate">Hoàn thành bước này</button>`);
    $("#check").classList.toggle("quiet", !box.innerHTML);
    // One live region for the whole visit: only its text changes.
    const gate = () => {
      const missing = n.type === "decision" ? +!run.choices[n.id] : items.filter(c => c.required && !run.ticked[key(c)]).length;
      $("#complete")?.setAttribute("aria-disabled", missing > 0);
      $("#gate").textContent = !$("#complete") ? "" : !missing ? "Đã đủ điều kiện để hoàn thành bước này." : n.type === "decision" ? "Chọn một nhánh để đi tiếp." : `Còn ${missing} mục bắt buộc cần đánh dấu.`;
    };
    $$("input", box).forEach(input => { input.onchange = () => {
      if (input.type === "checkbox") { run.ticked[input.value] = input.checked; return gate(); }
      if (past && !confirm("Đổi nhánh? Phần đã làm sau lựa chọn này sẽ bị xóa.")) { const was = $(`input[value="${run.choices[n.id]}"]`, box); was.checked = true; was.focus(); return; }
      run.choices[n.id] = input.value;
      if (!past) { drawMap(); drawTurn(); return gate(); }
      const way = wayTo(n.id); run.done = way.slice(0, way.indexOf(n.id)); run.active = n.id;
      run.ticked = Object.fromEntries(Object.entries(run.ticked).filter(([k]) => run.done.includes(k.split("/")[0]))); show(n.id);
    }; });
    const b = $("#complete"); if (b) b.onclick = () => { if (b.getAttribute("aria-disabled") === "true") return; run.done.push(n.id); run.active = target(n.id, run.choices[n.id]) ?? from(n.id)[0].target; show(run.active); };
    gate();
  };
  const draw = () => { drawMap(); drawStep(); drawTurn(); drawCheck(); };
  const show = id => { view = id; draw(); const h = $("#step h2"), box = h.getBoundingClientRect(); h.focus({ preventScroll: true }); if (box.top < 0 || box.bottom > innerHeight * .8) h.scrollIntoView(); };
  draw();
  const list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
  $("#chuan-bi").innerHTML = `${full ? `<div><h2 tabindex="-1">Chuẩn bị</h2>${list(W.workspace.prerequisites)}</div><div><h2>Kết quả đầu ra</h2>${list(W.workspace.outputs)}</div>` : `<div class="about"><h2 tabindex="-1">Về workflow này</h2><p>${esc(info.summary)}</p></div>`}
    <div class="kin"><h2>Workflow liên quan</h2><ul>${next().map(x => entry(x)).join("")}</ul></div>`;
  onhashchange = () => { if (byId[location.hash.slice(1)]) { location.reload(); scrollTo(0, 0); } };
}

/* ---------- board ---------- */
function board() {
  const w = byId["debug-reproduction"], g = read(w), pathOf = id => W.collections.find(c => c.id === id), art = (n, html) => { $(`[data-art=${n}]`).innerHTML = html; };
  const two = (xs, open, amp, gap, n = 0) => drawn(xs, [-1, 1].map(t => open.map(o => t * (o ? amp : gap))), n);
  const svg = (box, inner, more = "") => `<svg class="cover" viewBox="${box}" aria-hidden="true" ${more}>${inner}</svg>`;
  const at = (x, y, type, state, k = 1) => `<g class="node" data-type="${type}" data-state="${state}" transform="translate(${x} ${y}) scale(${k})">${state === "active" ? '<circle class="halo" r="12.5"/>' : ""}${SHAPE[type]}</g>`;
  art("lens", svg("0 -200 800 400", two([-200, 150, 620, 1000], [false, false, true, false], 176, 9, 25) + at(150, 0, "decision", "open", 2.2), 'preserveAspectRatio="xMidYMid slice"'));
  art("routes", svg("0 0 520 400", cover(pathOf("path-backend-api").workflowIds, 520, 400), 'preserveAspectRatio="none"'));
  art("here", node("action", "active"));
  art("index", `<ul>${["slow-sql-query", "duplicate-request-safety", "git-recover-commits"].map(id => byId[id]).map(w => entry(w)).join("")}</ul>`);
  const xs = [14, 80, 150, 220, 290], op = [false, false, true, false, false];
  art("idea1", svg("0 -40 304 80", two(xs, op, 30, 3, 7) + at(14, 0, "start", "open") + at(80, 0, "decision", "open") + at(290, 0, "end", "open")));
  const seg = (a, t, s, amp = 30) => `<path class="seg" data-state="${s}" d="${curve([xs[a], xs[a + 1]], [op[a], op[a + 1]].map(o => o ? t * amp : 0))}"/>`;
  art("idea2", svg("0 -40 304 80", seg(1, 1, "skipped") + seg(2, 1, "skipped") + seg(0, -1, "taken") + seg(1, -1, "taken") + seg(2, -1, "open") + seg(3, -1, "open") + at(14, 0, "start", "done") + at(80, 0, "decision", "done") + at(150, -30, "action", "active") + at(150, 30, "action", "skipped") + at(290, 0, "end", "open")));
  art("idea3", `<ul class="lengths">${["technical-blog", "debug-reproduction", "slow-sql-query", "article-performance-review"].map(id => byId[id]).map(w => `<li>${figure(w)}<span>${steps(w)}</span></li>`).join("")}</ul>`);

  const three = byId["cors-error-diagnosis"];
  plate($("#three"), three, `<h3><a href="${link(three)}">${esc(three.title)}</a></h3>`);
  $(".signs").innerHTML = [["ai", "Gần đúng, còn phải kiểm."], ["development", "Ngoặc của mã nguồn."], ["content-creation", "Dấu mở đoạn của người biên tập."]].map(([d, why]) => `<div>${sign(d)}<h3>${W.domains.find(x => x.id === d).label}</h3><p>${why}</p></div>`).join("");

  const roles = [["paper", "Nền trang"], ["tint", "Nền mã và nút khóa"], ["ink", "Chữ, đường đi, kẻ chính"], ["muted", "Dữ kiện phụ, nhánh bỏ"], ["rule", "Kẻ phân cách"], ["act", "Hành động, liên kết"], ["here", "Chỗ bạn đang đứng"]];
  $$(".swatches").forEach(box => { const s = getComputedStyle(box); box.innerHTML = `<h3>${box.dataset.theme === "dark" ? "Nền tối" : "Nền sáng"}</h3><ul>${roles.map(([v, job]) => `<li><span class="chip c-${v}"></span><span>${job}</span><code>${s.getPropertyValue("--" + v).trim().toUpperCase()}</code></li>`).join("")}</ul>`; });
  const states = [["open", "Chưa tới"], ["active", "Đang làm"], ["done", "Đã xong"], ["skipped", "Nhánh bỏ"]];
  $(".nodes").innerHTML = `<thead><tr><td></td>${states.map(([, l]) => `<th scope="col">${l}</th>`).join("")}</tr></thead><tbody>${Object.keys(SHAPE).map(t => `<tr><th scope="row">${KIND[t]}</th>${states.map(([s]) => `<td>${node(t, s)}</td>`).join("")}</tr>`).join("")}</tbody>`;
  $(".lines").innerHTML = [["Còn hai lối", '<path d="M0-3h150M0 3h150"/>'], ["Chưa đi", '<path class="seg" data-state="open" d="M0 0h150"/>'], ["Đã đi", '<path class="seg" data-state="taken" d="M0 0h150"/>'], ["Nhánh bỏ", '<path class="seg" data-state="skipped" d="M0 0h150"/>']].map(([l, p]) => `<div>${svg("0 -8 150 16", p)}<span>${l}</span></div>`).join("");
  const li = byId["slow-sql-query"];
  $(".parts").innerHTML = `<div><h3>Nút chính</h3><p class="row"><button type="button" class="button">Bình thường</button><button type="button" class="button is-hover">Trỏ vào</button><button type="button" class="button is-focus">Tiêu điểm</button><button type="button" class="button is-down is-hover">Nhấn</button><button type="button" class="button" aria-disabled="true">Chưa đủ</button></p>
      <h3>Nút phụ</h3><p class="row"><button type="button" class="text">${icon("save")}Lưu workflow</button><button type="button" class="text">${icon("saved")}Đã lưu workflow</button><button type="button" class="text is-focus">${icon("link")}Sao chép liên kết</button></p></div>
    <div><h3>Ô tìm kiếm</h3><div class="find"><label for="bq">Từ khóa</label><input id="bq" type="search" value="chậm truy vấn SQL"><button type="button" aria-label="Tìm kiếm">${icon("search")}</button></div>
      <h3>Bộ lọc</h3><p class="sentence"><span>Lĩnh vực <select aria-label="Lĩnh vực"><option>Development</option><option>AI</option></select></span><span>Độ khó <select aria-label="Độ khó"><option>tất cả</option></select></span></p></div>
    <div><h3>Dòng trong danh sách</h3><ul class="entry">${entry(li)}</ul>
      <h3>Tiến độ</h3><div class="gauge" role="img" aria-label="2/5 bước"><ol>${["done", "done", "active", "open", "open"].map(s => `<li data-state="${s}"></li>`).join("")}</ol><span>2/5 bước đã xong</span></div></div>
    <div><h3>Checklist</h3><div class="check"><label><input type="checkbox" checked><span>Đã ghi môi trường, dữ liệu thử và hành vi sai<small>Bắt buộc</small></span></label><label><input type="checkbox"><span>Đã xác nhận hành vi mong muốn<small>Bắt buộc</small></span></label></div></div>
    <div><h3>Ghi chú</h3><aside class="note" data-kind="ExpectedOutput"><strong class="note-title">Kết quả kỳ vọng</strong><p>Ca thất bại nhỏ nhất cùng ca đối chứng và vị trí cần kiểm tra.</p></aside><aside class="note" data-kind="Warning"><strong class="note-title">Lưu ý</strong><p>Log thêm vào có thể làm đổi thời điểm chạy và khiến lỗi biến mất.</p></aside></div>
    <div><h3>Trạng thái trống</h3><div class="empty"><p>Không có workflow phù hợp với bộ lọc.</p><p>Hãy bỏ bớt điều kiện hoặc xem lại toàn bộ thư viện.</p><button type="button" class="text">Xem tất cả workflow</button></div></div>`;
  const names = { search: "Tìm", save: "Lưu", saved: "Đã lưu", link: "Liên kết", reset: "Đặt lại", next: "Tiếp", back: "Trước", check: "Xong", map: "Sơ đồ", theme: "Nền", menu: "Menu", close: "Đóng" };
  $(".icons").innerHTML = Object.entries(names).map(([i, l]) => `<li>${icon(i)}<span>${l}</span></li>`).join("");
  art("social", `<svg class="cover" viewBox="0 0 1200 630" role="img" aria-label="Ảnh chia sẻ mẫu"><rect class="ground" width="1200" height="630"/><text x="70" y="118" class="s-word">watlas</text><text x="70" y="235" class="s-title">Tái hiện và khoanh</text><text x="70" y="315" class="s-title">vùng lỗi phần mềm</text><text x="1130" y="118" text-anchor="end" class="s-fact">{ } Development, 45 phút</text>
    <g transform="translate(0 486)">${two([-60, 110, 300, 620, 900, 1010, 1110], [0, 0, 0, 1, 0, 0, 0], 104, 6, 15)}${at(110, 0, "action", "open", 1.6)}${at(300, 0, "decision", "open", 1.6)}${at(620, -104, "action", "open", 1.6)}${at(620, 104, "action", "open", 1.6)}${at(900, 0, "action", "open", 1.6)}${at(1010, 0, "checkpoint", "open", 1.6)}${at(1110, 0, "end", "open", 1.6)}</g></svg>`);
  const c = pathOf("path-ai-feature-developer");
  art("book", `<svg class="cover" viewBox="0 0 480 630" role="img" aria-label="Bìa mẫu"><rect class="ground" width="480" height="630"/><g transform="translate(36 40)">${cover(c.workflowIds, 408, 360)}</g><path class="stop" d="M36 440h408"/><text x="36" y="494" class="s-book">Developer đưa tính năng</text><text x="36" y="536" class="s-book">AI vào sản phẩm</text><text x="36" y="592" class="s-small">${c.workflowIds.length} workflow, theo thứ tự</text></svg>`);
  const text = (x, y, n, width) => Array.from({ length: n }, (_, i) => `<path class="l-text" d="M${x} ${y + i * 9}h${i === n - 1 ? width * .6 : width}"/>`).join("");
  $(".layouts").innerHTML = [
    ["Lề giữ dữ kiện", "Cột hẹp bên trái cho hình, tên và số. Cột rộng cho việc đọc.", `<path class="l-block" d="M10 26h42v60H10z"/>${text(66, 30, 9, 84)}`],
    ["Kẻ, không đóng khung", "Kẻ đậm mở một phần. Kẻ nhạt tách các mục trong phần đó.", `<path class="stop" d="M10 22h140"/>${text(10, 34, 2, 90)}<path class="l-fine" d="M10 56h140"/>${text(10, 68, 2, 110)}<path class="l-fine" d="M10 90h140"/>`],
    ["Một điểm nhìn", "Mỗi trang một hình lớn. Mọi thứ khác nhỏ hơn hẳn và lùi ra rìa.", `<g transform="translate(0 62)">${two([10, 55, 100, 150], [false, false, true, false], 28, 2, 7)}</g>${text(10, 16, 2, 50)}`],
    ["Điện thoại", "Sơ đồ thành một dải ngang trên đầu bước. Nhãn mở ra khi cần.", `<path d="M52 4h56v104H52z"/><g transform="translate(58 24) scale(.3)">${two([4, 50, 90, 140], op, 22, 3)}</g>${text(58, 42, 6, 44)}<path class="l-act" d="M58 96h44"/>`],
  ].map(([h, p, d]) => `<div>${svg("0 0 160 112", d)}<h3>${h}</h3><p>${p}</p></div>`).join("");
}

({ home, explore, workspace, board }[page] ?? (() => {}))();
