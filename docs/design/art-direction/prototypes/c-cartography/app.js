/* Direction C. Everything is drawn from window.WATLAS; no drawing here is a picture of something that does not exist. */
(() => {
  const W = window.WATLAS, K = window.KIT, { esc } = K, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const by = Object.fromEntries(W.workflows.map(w => [w.id, w])), page = document.body.dataset.page, FULL = W.workspace.workflow;
  const line = { ai: "A", development: "D", "content-creation": "C" }, rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
  /** A path belongs to the field most of its workflows belong to; the sign is the letter of the field and a running number. */
  const paths = W.collections.filter(c => c.path).map(c => ({ ...c, name: c.title.replace("Lộ trình: ", "") }));
  { const n = {}; for (const p of paths) { const c = {}; for (const id of p.workflowIds) c[by[id].domain] = (c[by[id].domain] ?? 0) + 1; p.domain = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; n[p.domain] = (n[p.domain] ?? 0) + 1; p.code = line[p.domain] + n[p.domain]; } }
  const href = id => id === FULL.id ? "workspace.html" : "workspace.html#" + id;
  const kinds = { start: "Bắt đầu", action: "Thực hiện", decision: "Quyết định", checkpoint: "Điểm kiểm tra", end: "Kết thúc" };
  const sign = (domain, code, extra = "") => `<span class="sign ${extra}" data-line="${domain}" aria-hidden="true">${code ?? line[domain]}</span>`;

  /* ---- one way to count: steps on the way taken; before the choice, the shortest and the longest way ---- */
  const isStep = n => n.type !== "start" && n.type !== "end";
  const ways = (w, choices = {}) => { const all = [], go = (id, seen) => { const out = w.edges.filter(e => e.source === id && (!e.option || !choices[id] || e.option === choices[id])); if (!out.length) all.push([...seen, id]); for (const e of out) go(e.target, [...seen, id]); }; go(w.nodes.find(n => n.type === "start").id, []); return all; };
  const span = (w, choices) => { const kind = Object.fromEntries(w.nodes.map(n => [n.id, n])), c = ways(w, choices).map(p => p.filter(id => isStep(kind[id])).length); return [Math.min(...c), Math.max(...c)]; };
  const say = ([a, b]) => a === b ? `${a}` : `${a}–${b}`;
  const fork = w => w.nodes.find(n => n.type === "decision"), outs = w => { const f = fork(w); return f ? w.edges.filter(e => e.source === f.id) : []; };
  const option = (w, id) => w.nodes.flatMap(n => n.options ?? []).find(o => o.id === id)?.label ?? id;

  /* ---- icons: 24 grid, 2.5 stroke, only straight lines, 45-degree bends and stations ---- */
  const I = {
    search: '<path d="M7.5 3.5h5l4 4v5l-4 4h-5l-4-4v-5zM15 15l6 6"/>', menu: '<path d="M3 6h18M3 12h18M3 18h11"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>',
    theme: '<path d="M8.500 3.500h7l5 5v7l-5 5h-7l-5-5v-7z"/><path class="fill" d="M12 3.500h3.500l5 5v7l-5 5H12z"/>', save: '<path d="M6 3h12v18l-6-6-6 6z"/>', saved: '<path class="fill" d="M6 3h12v18l-6-6-6 6z"/>',
    link: '<path d="M10 7l3-3h4l3 3v4l-3 3M14 17l-3 3H7l-3-3v-4l3-3M9 15l6-6"/>', copy: '<path d="M8 8h12v12H8zM16 8V4H4v12h4"/>', check: '<path d="M4 12.500l5.500 5.500L20 7"/>', next: '<path d="M4 12h15M13 6l6 6-6 6"/>', prev: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    down: '<path d="M5 9l7 7 7-7"/>', reset: '<path d="M4 4v6h6M4 10l5-5h6l5 5v5l-5 5H9l-4-4"/>', map: '<path d="M4 5v14M4 9h7l5 5v5M4 15h0"/><circle cx="16" cy="19" r="0"/><path d="M13 5h7"/>', fork: '<path d="M3 12h5l6-6h7M8 12l6 6h7"/>', time: '<path d="M8.500 3.500h7l5 5v7l-5 5h-7l-5-5v-7zM12 7.500V12l3.500 3.500"/>', stop: '<path d="M2 12h5.500M16.500 12H22"/><circle cx="12" cy="12" r="4.500"/>', book: '<path d="M4 4h6l2 2 2-2h6v14h-6l-2 2-2-2H4zM12 6v14"/>',
  };
  const icon = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  /* ---- one drawn language: shape = kind of stop, fill and line = state ---- */
  const shape = (type, x, y, r, cls = "", down) => {
    const c = `class="node ${type} ${cls}"`;
    if (type === "start") return down ? `<path ${c} d="M${x - r} ${y - r}h${r * 2}v${r}l${-r} ${r}l${-r} ${-r}z"/>` : `<path ${c} d="M${x - r} ${y - r}h${r}l${r} ${r}l${-r} ${r}h${-r}z"/>`;
    if (type === "decision") { const d = r * 1.35; return `<path ${c} d="M${x} ${y - d}l${d} ${d}l${-d} ${d}l${-d} ${-d}z"/>`; }
    if (type === "checkpoint") return `<path ${c} d="M${x - r} ${y - r}h${r * 2}v${r * 2}h${-r * 2}z"/>`;
    if (type === "end" && cls === "active") return down ? `<path ${c} d="M${x - r * 1.3} ${y - r * .75}h${r * 2.6}v${r * 1.5}h${-r * 2.6}z"/>` : `<path ${c} d="M${x - r * .75} ${y - r * 1.3}h${r * 1.5}v${r * 2.6}h${-r * 1.5}z"/>`;
    if (type === "end") return down ? `<path ${c} d="M${x - r * 1.4} ${y - r * .4}h${r * 2.8}v${r * .8}h${-r * 2.8}z"/>` : `<path ${c} d="M${x - r * .4} ${y - r * 1.4}h${r * .8}v${r * 2.8}h${-r * .8}z"/>`;
    return `<circle ${c} cx="${x}" cy="${y}" r="${r}"/>`;
  };
  const tick = (x, y, r) => `<path class="tick" d="M${x - r * .5} ${y + r * .02}l${r * .36} ${r * .38}l${r * .66} ${-r * .74}"/>`;
  /** "You are here": an arrowhead in the direction of travel. */
  const here = (x, y, r, down) => down ? `<path class="here" d="M${x - r} ${y - r * .75}l${r} ${r * .45}l${r} ${-r * .45}l${-r} ${r * 1.75}z"/>` : `<path class="here" d="M${x - r * .75} ${y - r}l${r * 1.75} ${r}l${-r * 1.75} ${r}l${r * .45} ${-r}z"/>`;
  /** A workflow seen from the network: the line opens into as many ways as the workflow has, and closes again. */
  const eye = (w, down) => {
    const n = outs(w).length;
    if (down) { const wd = 20 + Math.max(0, n - 2) * 9; return `<svg class="eye down" aria-hidden="true" viewBox="0 0 ${wd} 46" width="${wd}" height="46">${n ? Array.from({ length: n - 1 }, (_, i) => { const o = (i + 1) * 10 - 1; return `<path class="way" d="M5 2l${o} ${o * .8}V${44 - o * .8}L5 44"/>`; }).join("") : '<path class="node" d="M2 15h15v15H2z"/>'}</svg>`; }
    const gap = [0, 0, 16, 11, 10][n] ?? 10, half = Math.max(1, n - 1) * gap / 2, H = half * 2 + 10, m = H / 2;
    return `<svg class="eye" aria-hidden="true" viewBox="0 0 44 ${H}" width="44" height="${H}">${n ? `<path class="bed" d="M4 ${m}l${half} ${-half}H${40 - half}l${half} ${half}l${-half} ${half}H${4 + half}z"/>` + Array.from({ length: n }, (_, i) => { const o = i * gap - half; return `<path class="way" d="M2 ${m}H4l${Math.abs(o)} ${o}H${40 - Math.abs(o)}L40 ${m}h2"/>`; }).join("") : `<path class="node" d="M14 ${m - 8}h16v16h-16z"/>`}</svg>`;
  };

  /** A polyline whose corners are cut at 45 degrees. */
  const bend = (pts, cut = 18) => pts.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`; if (i === pts.length - 1) return `L${x} ${y}`;
    const to = ([a, b]) => { const l = Math.hypot(a - x, b - y), c = Math.min(cut, l / 2); return `${x + (a - x) / l * c} ${y + (b - y) / l * c}`; };
    return `L${to(pts[i - 1])}L${to(pts[i + 1])}`;
  }).join("");

  /** Lanes of every edge: an edge that jumps over stops takes a free lane, so no way is hidden behind another. */
  const plan = w => {
    const L = K.layout(w), used = {};
    const at = (r, l) => w.nodes.some(n => L.row[n.id] === r && Math.abs(L.lane[n.id] - l) < .6);
    const order = [...w.edges].sort((x, y) => Math.abs(L.lane[y.source]) - Math.abs(L.lane[x.source])), done = new Map(order.map(e => [e, ((e) => {
      const a = L.row[e.source], b = L.row[e.target], s = L.lane[e.source], t = L.lane[e.target]; let via = b - a > 1 ? null : Math.abs(s) >= Math.abs(t) ? s : t;
      if (via === null) { const free = l => { for (let r = a + 1; r < b; r++) if (at(r, l) || (used[r + ":" + l] ?? e.target) !== e.target) return false; return true; };
        via = [t, s, 1, -1, 2, -2].find(free) ?? 2; for (let r = a + 1; r < b; r++) used[r + ":" + via] = e.target; }
      return { ...e, a, b, s, t, via };
    })(e)]));
    return { ...L, edges: w.edges.map(e => done.get(e)) };
  };

  /** Horizontal route, the form used in lists, covers and the phone bar. */
  const strip = (w, { dx = 44, lane = 15, r = 6, state, pad = 10, cls = "", label = true } = {}) => {
    const p = plan(w), all = [...Object.values(p.lane), ...p.edges.map(e => e.via)], top = -Math.min(...all), H = (top + Math.max(...all)) * lane + r * 3.4, X = v => pad + v * dx, Y = l => (top + l) * lane + r * 1.7;
    const d = e => { const x1 = X(e.a), x2 = X(e.b), y1 = Y(e.s), y2 = Y(e.t), yv = Y(e.via); return `M${x1} ${y1}L${x1 + Math.abs(yv - y1)} ${yv}L${x2 - Math.abs(y2 - yv)} ${yv}L${x2} ${y2}`; };
    const of = s => p.edges.filter((e, i) => state.edge[i].state === s).map(d).join(""), edges = state ? `<path class="way skipped" d="${of("skipped")}"/><path class="way" d="${of("open")}"/><path class="way core" d="${of("open")}"/><path class="way" d="${of("taken")}"/>` : `<path class="way" d="${p.edges.map(d).join("")}"/>`;
    const n = outs(w).length;
    const width = X(p.rows - 1) + pad;
    return `<svg class="strip ${cls}" data-line="${w.domain}" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" ${label ? `role="img" aria-label="${say(span(w))} bước${n ? `, rẽ ${n} nhánh` : ", đi thẳng"}"` : 'aria-hidden="true"'}>${edges}${w.nodes.map(n => { const s = state?.node[n.id], x = X(p.row[n.id]), y = Y(p.lane[n.id]);
      return s === "active" ? shape(n.type, x, y, r * 1.5, "active") + here(x, y, r * .85) : shape(n.type, x, y, r, s ?? ""); }).join("")}</svg>`;
  };

  /** A list row: one workflow as a line you can compare with the next one. */
  const row = (w, h = "h2") => { const f = fork(w); return `<li class="row" data-id="${w.id}">${sign(w.domain)}<div class="row-main"><${h}><a href="${href(w.id)}">${esc(w.title)}</a></${h}>
    <p class="ask">${f ? `<svg class="glyph" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .8 11.200 6 6 11.200.8 6z"/></svg><span class="vh">Điểm quyết định: </span>${esc(f.label)}` : "Đi thẳng, không có điểm quyết định"}</p></div>
    <div class="row-route">${strip(w, { lane: 13 })}</div><p class="row-meta"><strong>${w.minutes} phút</strong><span>${say(span(w))} bước</span><span class="lv">${esc(w.difficultyLabel)}</span><span class="vh">Lĩnh vực: ${esc(w.domainLabel)}</span></p></li>`; };

  /* ---- shell ---- */
  const nav = [["explore", "Khám phá", "explore.html"], ["", "Bộ sưu tập", "#"], ["", "Hướng dẫn", "#"], ["", "Workflow của tôi", "#"], ["", "Giới thiệu", "#"]];
  const links = nav.map(([id, t, h]) => `<li><a href="${h}"${id === page || (id === "explore" && page === "workspace") ? ` aria-current="${id === page ? "page" : "true"}"` : ""}>${t}</a></li>`).join("");
  $(".top").innerHTML = `<div class="wrap"><a class="brand" href="home.html" aria-label="Watlas – Trang chủ"><span class="mark" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M.8 4H4.4L7.9 16.5 11.1 6.2H12.9L16.1 16.5 19.6 4H23.2L18.7 20H5.3ZM12 11.1 10.1 17.2H13.9Z"/></svg></span>watlas</a>
    <nav aria-label="Điều hướng chính"><ul>${links}</ul></nav>
    <div class="tools"><a class="tool" href="explore.html" aria-label="Tìm kiếm">${icon("search")}</a><a class="tool lang" href="#" hreflang="en" lang="en" aria-label="English">EN</a><button class="tool" id="theme" aria-label="Giao diện: đổi sáng hoặc tối">${icon("theme")}</button>
    <button class="tool burger" id="burger" aria-expanded="false" aria-controls="menu" aria-label="Điều hướng chính">${icon("menu")}</button></div></div><nav id="menu" aria-label="Điều hướng trên điện thoại" hidden><ul>${links}</ul></nav>`;
  $("#theme").onclick = K.toggleTheme;
  $("#burger").onclick = e => { const open = $("#menu").hidden; $("#menu").hidden = !open; e.currentTarget.setAttribute("aria-expanded", open); };
  $(".foot").innerHTML = `<div class="wrap"><p>Bài viết dùng lại được theo CC BY-SA 4.0, mã mẫu và prompt theo MIT-0.</p><ul><li><a href="#">Cách sử dụng Watlas</a></li><li><a href="#">Điều kiện sử dụng</a></li></ul></div>`;

  /* ---- the map of one workflow: every way keeps its own track from the fork to the place where the ways meet ---- */
  /** Stops in walking order, one below the other: the first way, then the second, and so on. A way without a stop of its own gets a line of text. */
  const order = w => {
    const seen = new Set(), post = [], visit = id => { if (seen.has(id)) return; seen.add(id); for (const e of w.edges.filter(e => e.source === id).reverse()) visit(e.target); post.push(id); };
    visit(w.nodes.find(n => n.type === "start").id);
    const list = post.reverse().map(id => ({ id, lane: 0 })), f = fork(w), out = outs(w), lane = {};
    if (!f) return { list, lane, out, meet: null, f };
    const reach = out.map(e => { const s = new Set(), q = [e.target]; while (q.length) { const x = q.pop(); if (!s.has(x)) { s.add(x); w.edges.forEach(y => y.source === x && q.push(y.target)); } } return s; });
    const meet = list.find(n => reach.every(s => s.has(n.id))).id, from = list.findIndex(n => n.id === f.id), to = list.findIndex(n => n.id === meet);
    list.forEach((n, i) => { if (i > from && i < to) { n.lane = reach.findIndex(s => s.has(n.id)); n.inside = true; } lane[n.id] = n.lane; });
    out.forEach((e, i) => { const at = list.find(n => n.id === e.target); if (e.target !== meet) return at.option = [...at.option ?? [], e.option];
      const end = list.findIndex(n => n.id === meet), before = list.findIndex((n, j) => j > from && j < end && n.lane > i); list.splice(before < 0 ? end : before, 0, { id: "way-" + i, through: true, lane: i, inside: true, option: [e.option], edge: e }); });
    return { list, lane, out, meet, f };
  };
  const net = (box, w, { state, tag = "span", sub = () => "", view } = {}) => {
    const o = order(w), node = Object.fromEntries(w.nodes.map(n => [n.id, n])), most = Math.max(0, o.out.length - 1), nl = `<span class="way-name">`;
    box.innerHTML = `<svg class="net" data-line="${w.domain}" aria-hidden="true"></svg><ol>${o.list.map(s => {
      const name = s.option ? `${nl}Nhánh: ${esc(s.option.map(x => option(w, x)).join(" / "))}</span>` : "", cls = `${s.inside ? "in" : ""}${s.id === o.f?.id ? " forks" : ""}${s.id === o.meet ? " meets" : ""}`;
      if (s.through) { const off = state?.edge.find(e => e.source === s.edge.source && e.option === s.edge.option)?.state === "skipped"; return `<li class="through ${cls}${off ? " skipped" : ""}"><span class="stop">${name}<small>${off ? "Không đi nhánh này" : "Đi thẳng tới chỗ nhập lại"}</small></span></li>`; }
      const n = node[s.id], st = state?.node[s.id] ?? "";
      return `<li class="${st} ${cls}" data-at="${s.id}"><${tag}${tag === "button" ? ` data-go="${s.id}" class="${view === s.id && st !== "active" ? "viewing" : ""}"${st === "active" ? ' aria-current="step"' : ""}` : ' class="stop"'}>${name}<b>${esc(n.label)}</b><small>${sub(n, st)}</small></${tag}></li>`; }).join("")}</ol>`;
    const svg = $(".net", box), ol = $("ol", box);
    const draw = () => {
      if (!ol.isConnected) return; // the map was drawn anew since
      const u = rem() / 16, X0 = 26 * u, P = 22 * u, R = 13 * u, lis = [...ol.children], base = box.getBoundingClientRect();
      if (!base.width) return;
      lis.forEach((li, i) => { const s = o.list[i]; li.style.marginLeft = X0 + (s.inside ? most * P : 0) + 24 * u + "px"; li.style.marginBottom = s.id === o.f?.id ? most * P + 6 * u + "px" : ""; li.style.marginTop = s.id === o.meet ? most * P + 6 * u + "px" : ""; });
      const y = {}, top = {}, bottom = {}; lis.forEach((li, i) => { const r = li.getBoundingClientRect(), t = ($("b", li) ?? $(".way-name", li)).getClientRects()[0]; y[o.list[i].id] = t.top + t.height / 2 - base.top; top[o.list[i].id] = r.top - base.top; bottom[o.list[i].id] = r.bottom - base.top; });
      const X = l => X0 + l * P, H = ol.getBoundingClientRect().bottom - base.top + 6 * u;
      const drawn = w.edges.map((e, i) => { const st = state ? state.edge[i].state : "taken", split = e.source === o.f?.id, L = split ? o.out.indexOf(e) : o.lane[e.source] ?? 0, a = split ? 0 : L, b = o.lane[e.target] ?? 0; let d = `M${X(a)} ${y[e.source]}`;
        if (L !== a) d += `V${bottom[e.source]}L${X(L)} ${bottom[e.source] + (L - a) * P}`;
        if (L !== b) { const end = e.target === o.meet ? top[e.target] : y[e.target] - R - 6 * u; d += `V${end - Math.abs(L - b) * P}L${X(b)} ${end}`; }
        return { st, d: d + `V${y[e.target]}` }; });
      const of = s => drawn.filter(x => x.st === s).map(x => x.d).join("");
      const lead = o.list.filter(s => s.inside).map(s => `M${X(s.lane)} ${y[s.id]}H${X(most) + 20 * u}`).join("");
      svg.setAttribute("width", base.width); svg.setAttribute("height", H); svg.style.setProperty("--line", 10 * u + "px");
      svg.innerHTML = `<path class="lead" d="${lead}"/><path class="way skipped" d="${of("skipped")}"/><path class="way" d="${of("open")}"/><path class="way core" d="${of("open")}"/><path class="way" d="${of("taken")}"/>` + o.list.filter(s => !s.through).map(s => { const st = state?.node[s.id] ?? "", n = node[s.id], x = X(s.lane), v = y[s.id];
        return st === "active" ? shape(n.type, x, v, R * 1.3, st, true) + here(x, v, R * .62, true) : shape(n.type, x, v, st === "skipped" ? R * .7 : R, st, true) + (st === "done" && n.type !== "end" ? tick(x, v - (n.type === "start" ? R * .2 : 0), R) : ""); }).join("");
      box.style.height = H + "px";
    };
    draw(); new ResizeObserver(draw).observe(ol); return draw;
  };

  /** One workflow lying down, for wide pages: two or three ways, names above and below. */
  const across = (box, w, sub) => {
    const p = plan(w), width = box.clientWidth, step = (width - 150) / (p.rows - 1), H = 268, pos = Object.fromEntries(w.nodes.map(n => [n.id, [24 + p.row[n.id] * step, 122 + p.lane[n.id] * 52]]));
    const path = e => { const [x1, y1] = pos[e.source], [x2, y2] = pos[e.target], v = 122 + e.via * 52; return `M${x1} ${y1}L${x1 + Math.abs(v - y1)} ${v}L${x2 - Math.abs(y2 - v)} ${v}L${x2} ${y2}`; };
    box.innerHTML = `<svg data-line="${w.domain}" width="${width}" height="${H}" aria-hidden="true"><path class="way" d="${p.edges.map(path).join("")}"/>${w.nodes.map(n => shape(n.type, ...pos[n.id], 15)).join("")}</svg><ol>${w.nodes.map(n => `<li class="${n.type}"><span class="stop"><b>${esc(n.label)}</b><small>${sub(n)}</small></span></li>`).join("")}</ol>`;
    box.style.height = H + "px";
    $$("li", box).forEach((li, i) => { const n = w.nodes[i], [x, y] = pos[n.id], up = p.lane[n.id] < 0 || n.type === "decision"; li.style.position = "absolute"; li.style.width = step - 14 + "px"; li.style.left = (n.type === "decision" ? x + 29 - step : x - 15) + "px"; li.style[up ? "bottom" : "top"] = (up ? H - y : y) + 26 + "px"; });
  };

  const pages = {
    home() {
      const map = $(".map"), box = $(".routes");
      box.innerHTML = paths.map((p, i) => `<section class="route" data-line="${p.domain}" aria-labelledby="r${i}">
        ${paths.slice(i + 1).map((q, k) => `<i class="pass" data-k="${k}" data-line="${q.domain}"></i>`).join("")}
        <h3 id="r${i}">${sign(p.domain, p.code)}<span>${esc(p.name)}</span></h3>
        <button class="toggle" aria-expanded="${!i}" aria-controls="s${i}"><span>${i ? "Xem" : "Thu gọn"}</span> ${p.workflowIds.length} workflow</button>
        <ol id="s${i}">${p.workflowIds.map(id => `<li data-line="${by[id].domain}">${eye(by[id])}${eye(by[id], true)}<a href="${href(id)}" data-id="${id}">${esc(by[id].title)}</a></li>`).join("")}</ol></section>`).join("");
      const routes = $$(".route");
      $$(".toggle").forEach((b, i) => { const set = open => { b.setAttribute("aria-expanded", open); b.firstChild.textContent = open ? "Thu gọn" : "Xem"; routes[i].classList.toggle("shut", !open); }; set(!i); b.onclick = () => set(b.getAttribute("aria-expanded") !== "true"); });
      /** The network is computed from the paths. Paths that fit beside the introduction go up, the others run below it;
          the order in the trunk follows from that, so no line crosses another. All sizes follow the text size. */
      const lay = () => {
        const u = rem() / 16, width = map.clientWidth / u, wide = width >= 1150; map.classList.toggle("wide", wide); map.style.height = "";
        for (const e of [...routes, ...$$(".route h3, .route ol, .hub", map)]) e.removeAttribute("style");
        const count = paths.length, thin = count > 5, p = thin ? 11 : 13;
        if (!wide) { const gap = Math.min(9, 27 / Math.max(1, count - 1)); routes.forEach((r, i) => { r.style.setProperty("--x", 8 + (count - 1 - i) * gap + "px"); r.style.setProperty("--gap", gap + "px"); r.style.setProperty("--w", Math.max(4, gap - 2) + "px"); $$(".pass", r).forEach(e => e.style.setProperty("--k", +e.dataset.k + 1)); }); return; }
        const fits = q => (width - 560) / q.workflowIds.length >= 82, up = paths.filter(fits).slice(0, 2), down = paths.filter(q => !up.includes(q)), m = down.length;
        const first = 128, gap = 206, y0 = Math.max($(".intro").offsetHeight / u + 24 + 66, first + (up.length - 1) * gap + 84), low = y0 + (count - 1) * p + 106, rowH = 162, lead = 84 + Math.max(0, m - 1) * (p + 6) + 22, H = (m ? low + (m - 1) * rowH : y0) + 76, lines = [];
        const put = (q, left, y, down) => { const r = routes[paths.indexOf(q)], ol = $("ol", r); r.style.left = left + "rem"; r.style.top = y / 16 + "rem"; ol.style.gridTemplateColumns = `repeat(${q.workflowIds.length}, 1fr)`; ol.style.setProperty("--tail", 100 / q.workflowIds.length + "%"); r.classList.toggle("down", down); };
        up.forEach((q, i) => { const y = first + i * gap, x = 498 + i * p; put(q, 560 / 16, y, false); lines.push([q, [[24, y0 + i * p], [x, y0 + i * p], [x, y], [564, y]], 28]); });
        down.forEach((q, i) => { const y = low + i * rowH, x = 84 + (m - 1 - i) * p, k = up.length + i; put(q, (lead + 212) / 16, y, true); lines.push([q, [[24, y0 + k * p], [x, y0 + k * p], [x, y], [lead + 216, y]], Math.max(14, 20 + (m - 1 - i) * 6)]); });
        map.style.height = H / 16 + "rem"; $(".hub").style.top = (y0 - 58) / 16 + "rem";
        const t = $(".trunk"), a = y0 - 21, b = y0 + (count - 1) * p + 21; t.setAttribute("viewBox", `0 0 620 ${H}`); t.style.width = 620 / 16 + "rem"; t.style.height = H / 16 + "rem"; map.style.setProperty("--line", thin ? "8px" : "10px");
        t.innerHTML = lines.map(([q, pts, c]) => `<path class="way" data-line="${q.domain}" d="${bend(pts, c)}"/>`).join("") + `<path class="plate" d="M4 ${a}H36L54 ${a + 18}V${b - 18}L36 ${b}H4Z"/>${here(26, (a + b) / 2, 13)}`;
      };
      lay(); addEventListener("resize", lay); document.fonts.ready.then(lay);
      const peek = $("#peek"), show = a => { if (!map.classList.contains("wide")) return; const w = by[a.dataset.id], f = fork(w), m = map.getBoundingClientRect(), r = a.getBoundingClientRect();
        peek.innerHTML = `<p class="peek-t">${esc(w.title)}</p><p class="peek-m">${w.minutes} phút, ${esc(w.difficultyLabel.toLowerCase())}, ${say(span(w))} bước</p>${strip(w, { dx: 27, lane: 12, r: 5, label: false })}<p>${f ? `Điểm quyết định: ${esc(f.label)}` : "Đi thẳng, không có điểm quyết định"}</p>`;
        peek.hidden = false; const h = peek.offsetHeight, y = r.bottom + h + 16 > innerHeight ? r.top - m.top - h - 12 : r.bottom - m.top + 12;
        peek.style.left = Math.min(r.left - m.left, m.width - peek.offsetWidth) + "px"; peek.style.top = y + "px"; };
      $$(".route ol a").forEach(a => { a.onmouseenter = a.onfocus = () => show(a); a.onmouseleave = a.onblur = () => peek.hidden = true; });
      addEventListener("keydown", e => e.key === "Escape" && (peek.hidden = true));
      const w = by[FULL.id], big = $("#big"), opt = Object.fromEntries(outs(w).map(e => [e.target, option(w, e.option)]));
      $(".inside-head").innerHTML = `<div><h2 id="i">Bên trong một workflow</h2><p class="case">${sign(w.domain)}<span>${esc(w.title)}</span></p></div><div><p>${esc(w.summary)}</p><p class="act"><a class="btn ghost" href="workspace.html">Mở workflow</a><span>${w.minutes} phút, ${say(span(w))} bước, ${w.difficultyLabel.toLowerCase()}</span></p></div>`;
      const kind = n => n.label === kinds[n.type] ? "" : kinds[n.type];
      const show2 = () => { const lie = big.clientWidth / rem() >= 71; big.className = lie ? "big across" : "big"; big.style.height = ""; lie ? across(big, w, n => opt[n.id] ? `Nhánh: ${esc(opt[n.id])}` : kind(n)) : net(big, w, { sub: kind }); };
      show2(); addEventListener("resize", show2); document.fonts.ready.then(show2);
      $("#domains").innerHTML = W.domains.map(d => { const ws = W.workflows.filter(w => w.domain === d.id), ts = W.topics.filter(t => t.domain === d.id).map(t => ({ ...t, n: ws.filter(w => w.topic === t.id).length })).sort((a, b) => b.n - a.n).slice(0, 4);
        return `<li data-line="${d.id}"><h3>${sign(d.id, null, "xl")}<a href="explore.html?domain=${d.id}">${esc(d.label)}</a></h3><p class="n">${ws.length} workflow</p>
          <svg class="beads" data-line="${d.id}" viewBox="0 0 800 20" width="800" height="20" aria-hidden="true"><path class="way" d="M4 10H${ws.length * 20 - 10}"/>${ws.map((_, i) => `<path class="node" d="M${4.500 + i * 20} 10l3-3.500h5l3 3.500l-3 3.500h-5z"/>`).join("")}</svg>
          <ul class="topics">${ts.map(t => `<li><a href="explore.html?topic=${t.id}">${esc(t.label)}</a></li>`).join("")}</ul></li>`; }).join("");
    },

    explore() {
      const ask = k => K.query.get(k) ?? "", f = { q: ask("q"), domain: ask("domain"), level: ask("level"), topic: ask("topic") }; let size = 30;
      const n = id => W.workflows.filter(w => !id || w.domain === id).length;
      $(".lines").innerHTML += [{ id: "", label: "Tất cả" }, ...W.domains].map(d => `<label><input type="radio" name="domain" value="${d.id}"${f.domain === d.id ? " checked" : ""}><span>${d.id ? sign(d.id) : ""}${esc(d.label)} <small>${n(d.id)}</small></span></label>`).join("");
      $("#level").innerHTML += W.difficulties.map(d => `<option value="${d.id}">${d.label}</option>`).join("");
      $("#topic").innerHTML += W.domains.map(d => `<optgroup label="${d.label}">${W.topics.filter(t => t.domain === d.id).map(t => `<option value="${t.id}">${esc(t.label)}</option>`).join("")}</optgroup>`).join("");
      $("#q").value = f.q; $("#topic").value = f.topic; $("#level").value = f.level;
      $("#key").innerHTML = [["start", "Bắt đầu"], ["action", "Thực hiện"], ["decision", "Quyết định, đường tách nhánh"], ["checkpoint", "Kiểm tra"], ["end", "Kết thúc"]].map(([t, l]) => `<li><svg viewBox="0 0 24 20" width="24" height="20" aria-hidden="true">${shape(t, 12, 10, 5.5)}</svg>${l}</li>`).join("");
      $("#key-open").onclick = e => { const open = $("#key").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", open); };
      const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
      const render = () => {
        const words = plain(f.q).split(/\s+/).filter(Boolean), hit = W.workflows.filter(w => (!f.domain || w.domain === f.domain) && (!f.level || w.difficulty === f.level) && (!f.topic || w.topic === f.topic) && words.every(x => plain(`${w.title} ${w.summary} ${w.topicLabel} ${w.id}`).includes(x)));
        $("#count").textContent = `${hit.length} workflow`; $("#clear").hidden = !(f.q || f.domain || f.level || f.topic);
        $("#rows").innerHTML = hit.length ? hit.slice(0, size).map(w => row(w)).join("") : `<li class="none">${empty()}<div><h2>Không có workflow phù hợp với bộ lọc.</h2><p>Hãy bỏ bớt điều kiện ở trên hoặc xem lại toàn bộ thư viện.</p></div></li>`;
        $("#more").hidden = hit.length <= size; $("#more").textContent = `Xem thêm ${Math.min(30, hit.length - size)} workflow`;
        const url = new URL(location.href); for (const k in f) f[k] ? url.searchParams.set(k, f[k]) : url.searchParams.delete(k); try { history.replaceState(null, "", url); } catch { /* some browsers refuse this for files */ }
      };
      $("#clear").onclick = () => { Object.assign(f, { q: "", domain: "", level: "", topic: "" }); $("#q").value = ""; $("#level").value = ""; $("#topic").value = ""; $(".lines input").checked = true; render(); $("#q").focus(); };
      $(".filters").onsubmit = e => e.preventDefault();
      $(".filters").oninput = e => { const t = e.target; f[t.name === "domain" ? "domain" : t.id === "level" ? "level" : t.id === "topic" ? "topic" : "q"] = t.value; if (t.name === "domain") { f.topic = ""; $("#topic").value = ""; } size = 30; render(); };
      $("#more").onclick = () => { const at = size; size += 30; render(); $$("#rows a")[at]?.focus(); };
      render();
    },

    workspace() {
      let G, F, node, s, view, checks, redraw, mapOpen = false; const roomy = () => document.body.clientWidth / rem() >= 62.5;
      const flash = (b, t) => { const x = $("span", b), o = x.dataset.o ??= x.textContent; x.textContent = t; setTimeout(() => x.textContent = o, 1600); };
      const clip = (b, t) => navigator.clipboard?.writeText(t).then(() => flash(b, "Đã sao chép"), () => flash(b, "Hãy tự sao chép")) ?? flash(b, "Hãy tự sao chép");
      const route = () => K.run(G, s), wayTo = id => ways(G, s.choices).find(p => p.includes(id)) ?? ways(G).find(p => p.includes(id));
      const nextOf = id => { const e = G.edges.filter(e => e.source === id); return (e.length === 1 ? e[0] : e.find(x => x.option === s.choices[id]))?.target; };
      const prevOf = id => { const p = wayTo(id); return p[p.indexOf(id) - 1]; };
      const pin = (type, st, small) => { const z = small ? 32 : 64, c = z / 2, r = small ? 11 : 20; return `<svg class="pin${small ? " sm" : ""}" viewBox="0 0 ${z} ${z}" data-line="${G.domain}" aria-hidden="true">${st === "active" ? shape(type, c, c, r * 1.1, st, true) + here(c, c, r * .55, true) : shape(type, c, c, r, st, true) + (st === "done" && type !== "end" ? tick(c, c, r) : "")}</svg>`; };
      const reset = () => { if (!confirm("Xóa tiến độ đã lưu của workflow này và bắt đầu lại từ đầu? Không thể hoàn tác.")) return; s = { active: G.nodes.find(n => n.type === "start").id, done: [], choices: {} }; checks = {}; view = s.active; mapOpen = false; all(true); };

      const drawMap = () => {
        const r = route(), steps = G.nodes.filter(n => isStep(n) && r.node[n.id] === "done").length, total = say(span(G, s.choices));
        $("#plan").innerHTML = `<div class="bar"><div class="bar-line">${strip(G, { dx: Math.min(34, 220 / plan(G).rows), lane: 9, r: 5, pad: 9, state: r, label: false })}</div><p><strong>${steps}/${total}</strong> bước</p><button class="btn quiet" id="open" aria-expanded="${mapOpen}" aria-controls="chart">${mapOpen ? "Đóng sơ đồ" : "Xem sơ đồ"}</button></div>
          <div class="plan-in${mapOpen ? " open" : ""}"><div class="plan-head"><h2>Sơ đồ quy trình</h2><p><strong>${steps}/${total}</strong> bước đã xong</p><button class="text" id="reset">Đặt lại tiến độ</button></div><div class="chart" id="chart"></div></div>`;
        const words = { done: "Đã xong", active: "Bạn ở đây", skipped: "Không đi nhánh này" };
        redraw = net($("#chart"), G, { state: r, tag: "button", view, sub: (n, x) => (x === "open" ? (n.type === "end" ? "Chưa tới" : kinds[n.type]) : words[x]) + (n.id === view && x !== "active" ? ". Đang xem" : "") });
        $$("#chart button").forEach(b => b.onclick = () => { view = b.dataset.go; mapOpen = false; all(true); });
        $("#open").onclick = () => { mapOpen = !mapOpen; drawMap(); $("#open").focus(); };
        $("#reset").onclick = reset;
        for (const box of [$("#plan"), $(".plan-in")]) { const at = $(`#chart [data-go="${view}"]`).getBoundingClientRect(), r = box.getBoundingClientRect(); if (box.scrollHeight > box.clientHeight && at.bottom > r.top + box.clientHeight * .8) box.scrollTop += at.top - r.top - box.clientHeight * .4; }
      };

      const complete = () => { if (!s.done.includes(s.active)) s.done.push(s.active); s.active = nextOf(s.active); if (node[s.active].type === "end") s.done.push(s.active); view = s.active; all(true); };
      const change = value => { const n = node[view]; if (!confirm(`Đổi sang “${option(G, value)}”? Phần đã đánh dấu sau lựa chọn này sẽ bị xóa.`)) return; s.choices[view] = value; const p = wayTo(view); s.done = p.slice(0, p.indexOf(view) + 1); for (const id in checks) if (!s.done.includes(id)) delete checks[id]; s.active = nextOf(n.id); if (node[s.active].type === "end") s.done.push(s.active); view = s.active; all(true); };
      const picked = () => $(".branch input:checked")?.value;
      /** What can be done now: the button, whether it is ready, and the sentence that says why. */
      const offer = () => {
        const n = node[view], active = view === s.active, st = route().node[view], list = n.checklist ?? [], c = checks[view] ?? {}, missing = list.filter(x => x.required && !c[x.id]).length;
        if (n.type === "decision" && st === "done") return picked() !== s.choices[view] ? { label: "Đổi sang nhánh này", ready: true, run: () => change(picked()), why: "Các bước đã đánh dấu sau lựa chọn này sẽ bị xóa." } : { label: "Về bước đang làm", quiet: true, ready: true, run: () => { view = s.active; all(true); }, why: "Chọn nhánh khác nếu muốn đổi đường đi." };
        if (!active) return { label: s.active && node[s.active].type === "end" ? "Về kết quả" : "Về bước đang làm", quiet: true, ready: true, run: () => { view = s.active; all(true); }, why: st === "done" ? "Bước này đã hoàn thành; nội dung và checklist chỉ để xem lại." : "Đang xem trước. Tiến độ không thay đổi." };
        if (n.type === "start") return { label: "Bắt đầu workflow", ready: true, run: complete, why: "Khi bắt đầu, workflow sẽ mở bước đầu tiên." };
        if (n.type === "end") { const p = paths.find(p => p.workflowIds.includes(G.id)), next = p?.workflowIds[p.workflowIds.indexOf(G.id) + 1]; return { label: next ? "Tiếp theo trong lộ trình" : "Khám phá workflow khác", href: next ? href(next) : "explore.html", ready: true, why: next ? by[next].title : "Bạn đã xong workflow này." }; }
        if (n.type === "decision") return { label: "Đi nhánh này", ready: !!s.choices[view], run: complete, why: s.choices[view] ? `Bước tiếp: ${node[nextOf(view)].label}` : "Chọn một nhánh để hoàn thành bước.", jump: "Chọn nhánh" };
        const off = missing || (n.type === "checkpoint" && list.length && !c._ok);
        return { label: "Hoàn thành bước này", ready: !off, run: complete, jump: missing ? `Checklist: còn ${missing} mục` : "Checklist: còn xác nhận", why: missing ? `Đánh dấu các mục bắt buộc trong checklist (còn ${missing} mục) để hoàn thành bước.` : off ? "Xác nhận đã kiểm tra kết quả để hoàn thành bước." : list.length ? "Đã đủ điều kiện để hoàn thành bước này." : "Bản mẫu không có checklist cho bước này." };
      };
      const firstOpen = () => $("#fields input:not(:checked):not(:disabled)") ?? $("#fields input");
      const drawOffer = () => {
        const o = offer(), press = b => b.onclick = o.href ? null : () => o.ready ? o.run() : firstOpen()?.focus();
        const kind = `btn${o.quiet ? " quiet" : ""}`;
        const old = $("#done"), want = o.href ? "A" : "BUTTON"; let b = old; if (old.tagName !== want) { b = document.createElement(want); b.id = "done"; old.replaceWith(b); }
        b.className = kind; b.textContent = o.label; if (o.href) b.href = o.href; b.setAttribute("aria-describedby", "gate"); o.ready ? b.removeAttribute("aria-disabled") : b.setAttribute("aria-disabled", "true"); press(b);
        if ($("#gate").textContent !== o.why) $("#gate").textContent = o.why;
        const d = $("#dock-go"); d.className = o.ready ? kind : "btn quiet"; d.textContent = o.ready ? o.label : o.jump; d.onclick = () => o.href ? location.href = o.href : o.ready ? o.run() : (firstOpen().focus({ preventScroll: true }), $("#do").scrollIntoView({ block: "center" }));
      };
      const drawStep = () => {
        const r = route(), n = node[view], st = r.node[view], active = view === s.active, prev = prevOf(view), next = nextOf(view), finished = active && n.type === "end", p = wayTo(view), at = p.slice(0, p.indexOf(view) + 1).filter(id => isStep(node[id])).length, list = n.checklist ?? [], c = checks[view] ??= {};
        const near = (id, t, cls) => `<button class="near ${cls}" data-go="${id}">${pin(node[id].type, r.node[id], true)}<span>${t}: <b>${esc(node[id].label)}</b></span></button>`;
        const leg = $("#leg"); leg.className = `leg ${st}${next || n.type === "decision" ? "" : " last"}`; leg.dataset.line = G.domain;
        const text = K.blocks(K.content && G.id === FULL.id ? K.content(view) : null).replace(/<figure class="code" data-lang="([^"]*)">/g, (m, l) => `${m}<figcaption><span>${l}</span><button class="text copy"><span>Sao chép</span></button></figcaption>`);
        leg.innerHTML = `${prev ? near(prev, "Bước trước", "before") : ""}
          <div class="now">${pin(n.type, st)}<div><p class="where">${isStep(n) ? `Bước ${at}, ${kinds[n.type].toLowerCase()}. ` : ""}<strong>${finished ? "" : active ? "Bạn ở đây" : st === "done" ? "Đang xem lại" : "Đang xem trước"}</strong></p><h2 tabindex="-1" id="head">${finished ? "Hoàn thành workflow" : esc(n.label)}</h2></div></div>
          <div class="prose">${n.type === "start" ? `<p>${esc(G.summary)}</p>` : n.type === "end" ? (G.id === FULL.id ? `<h3>${finished ? "Kiểm tra bạn đã có" : "Kết quả đầu ra"}</h3><ul>${W.workspace.outputs.map(o => `<li>${esc(o)}</li>`).join("")}</ul>` : "") + (finished ? "<p>Tiến độ vẫn được giữ trên trình duyệt này để bạn xem lại.</p>" : "") : text || `<p>Bản mẫu này chỉ có nội dung của workflow “${esc(FULL.title)}”.</p>`}</div>
          ${next ? near(next, r.node[next] === "done" ? "Bước sau" : "Đọc trước bước sau", "after-step") : ""}`;
        const chosen = s.choices[view];
        $("#fields").innerHTML = n.type === "decision" ? `<fieldset class="branch"${active || st === "done" ? "" : " disabled"}><legend>Chọn nhánh</legend>${outs(G).map(e => `<label><input type="radio" name="branch" value="${e.option}"${chosen === e.option ? " checked" : ""}><span><b>${esc(option(G, e.option))}</b><small>Bước tiếp: ${esc(node[e.target].label)}</small></span></label>`).join("")}</fieldset>`
          : list.length ? `<fieldset class="checks"${active ? "" : " disabled"}><legend>Checklist</legend>${[...list, ...(n.type === "checkpoint" ? [{ id: "_ok", label: "Đã kiểm tra kết quả theo hướng dẫn", required: true }] : [])].map(x => `<label><input type="checkbox" data-c="${x.id}"${x.required ? " required" : ""}${c[x.id] || st === "done" ? " checked" : ""}><span>${esc(x.label)}${x.required ? " <small>Bắt buộc</small>" : ""}</span></label>`).join("")}</fieldset>`
          : `<p class="do-t">${finished ? "Việc tiếp theo" : n.type === "start" ? "Sẵn sàng?" : "Bước này"}</p>`;
        $$(".near").forEach(b => b.onclick = () => { view = b.dataset.go; all(true); });
        $$(".checks input").forEach(i => i.onchange = () => { c[i.dataset.c] = i.checked; drawOffer(); });
        $$(".branch input").forEach(i => i.onchange = () => { if (active) { s.choices[view] = i.value; drawMap(); } drawOffer(); });
        $$(".copy").forEach(b => b.onclick = () => clip(b, $("code", b.closest("figure")).textContent));
        drawOffer();
      };
      const all = move => { drawMap(); drawStep(); if (!move) return; const h = $("#head"), t = h.getBoundingClientRect(), bar = roomy() ? 0 : 80; h.focus({ preventScroll: true }); if (t.top < bar || t.bottom > innerHeight * .6) $(".now").scrollIntoView({ block: "start" }); };

      const open = () => {
        const id = decodeURIComponent(location.hash.slice(1)); G = by[id] ?? by[FULL.id]; const full = G.id === FULL.id;
        F = full ? FULL : G; node = Object.fromEntries(F.nodes.map(n => [n.id, n])); document.title = `${G.title} – Watlas`; checks = {}; mapOpen = false;
        s = full ? { active: K.sample.active, done: [...K.sample.done], choices: { ...K.sample.choices } } : { active: G.nodes.find(n => n.type === "start").id, done: [], choices: {} }; view = s.active;
        $(".job").innerHTML = `<div><h1>${esc(G.title)}</h1><p class="facts">${sign(G.domain)}<span>${esc(G.domainLabel)}</span><span>${G.minutes} phút</span><span>${say(span(G))} bước</span><span>${esc(G.difficultyLabel)}</span></p></div>
          <div class="job-tools"><button class="btn quiet" id="save" aria-pressed="false">${icon("save")}<span>Lưu workflow</span></button><button class="btn quiet" id="copy">${icon("link")}<span>Sao chép liên kết</span></button></div>`;
        $("#save").onclick = e => { const b = e.currentTarget, on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); b.innerHTML = icon(on ? "saved" : "save") + `<span>${on ? "Đã lưu" : "Lưu workflow"}</span>`; };
        $("#copy").onclick = e => clip(e.currentTarget, location.href);
        const path = paths.find(p => p.workflowIds.includes(G.id)), at = path?.workflowIds.indexOf(G.id), kin = full ? W.workspace.relatedIds.map(i => by[i]) : W.workflows.filter(w => w.topic === G.topic && w !== G).slice(0, 4), ul = (t, l) => `<div><h2>${t}</h2><ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
        $("#after").innerHTML = `${full ? `<section class="pack">${ul("Chuẩn bị", W.workspace.prerequisites)}${ul("Kết quả đầu ra", W.workspace.outputs)}</section>` : ""}
          ${path ? `<section class="on" data-line="${path.domain}" aria-labelledby="on"><h2 id="on">Bước ${at + 1}/${path.workflowIds.length} trong lộ trình ${esc(path.name)} ${sign(path.domain, path.code)}</h2><ol>${path.workflowIds.map((id, i) => `<li data-line="${by[id].domain}"${i === at ? ' class="this"' : ""}>${eye(by[id])}${eye(by[id], true)}${i === at ? `<span aria-current="page">${esc(by[id].title)}</span>` : `<a href="${href(id)}">${esc(by[id].title)}</a>`}</li>`).join("")}</ol></section>` : ""}
          ${kin.length ? `<section><h2>${full ? "Workflow liên quan" : `Cùng chủ đề ${esc(G.topicLabel)}`}</h2><ol class="rows">${kin.map(w => row(w, "h3")).join("")}</ol></section>` : ""}`;
        $$(".on ol").forEach(o => o.style.setProperty("--n", path.workflowIds.length));
        all(); scrollTo(0, 0);
      };
      open(); addEventListener("hashchange", () => { open(); $("#head").focus({ preventScroll: true }); }); addEventListener("resize", () => redraw()); document.fonts.ready.then(() => redraw());
      new IntersectionObserver(e => $("#dock").classList.toggle("away", e.at(-1).isIntersecting), { rootMargin: "0px 0px -20px 0px" }).observe($("#done-box"));
    },

    /* board:start */
    board() {
      const dbg = by["debug-reproduction"], st = K.run(dbg, K.sample);
      const field = (cls, inner, box = "0 0 400 400") => `<div class="tile ${cls}"><svg viewBox="${box}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg></div>`;
      const poster = (cols, only) => { const ws = only ?? W.workflows, per = Math.ceil(ws.length / cols); return `<div class="poster" aria-hidden="true">${Array.from({ length: cols }, (_, c) => `<div>${ws.slice(c * per, c * per + per).map(w => `<span>${strip(w, { dx: 13, lane: 4.2, r: 2.4, pad: 5, label: false })}</span>`).join("")}</div>`).join("")}</div>`; };
      const node = (t, s) => `<svg viewBox="0 0 44 44" width="44" height="44" data-line="development" aria-hidden="true">${s === "active" ? shape(t, 22, 22, t === "decision" ? 13 : 15, s) + here(22, 22, 8) : shape(t, 22, 22, s === "skipped" ? 9 : 13, s) + (s === "done" && t !== "end" ? tick(22 - (t === "start" ? 2 : 0), 22, 13) : "")}</svg>`;
      const way = s => `<svg viewBox="0 0 220 24" width="220" height="24" data-line="development" aria-hidden="true" class="ways"><path class="way ${s}" d="M4 12H216"/>${s === "open" ? '<path class="way core" d="M4 12H216"/>' : ""}</svg>`;
      const roles = [["ground", "Nền trang", "#EAF0EF", "#0D1A20"], ["surface", "Mặt đọc, ô nhập, trạm chưa qua", "#FFFFFF", "#15262E"], ["ink", "Chữ và mọi hành động", "#10232C", "#E6EFF1"], ["soft", "Chữ phụ", "#465A63", "#A5B7BD"], ["ai", "Tuyến A: AI", "#843C80", "#DBA0D5"], ["development", "Tuyến D: Development", "#0B6759", "#5CC7B0"], ["content-creation", "Tuyến C: Content Creation", "#855C00", "#E3B552"], ["here", "Bạn ở đây, không dùng cho việc khác", "#C8102E", "#FF5964"], ["mute", "Nhánh không đi", "#6F8188", "#7F939A"]];
      const palette = (t, i) => `<div class="pal" data-theme="${t}"><h3>${t === "light" ? "Sáng" : "Tối"}</h3>${roles.map(r => `<div><i class="sw-${r[0]}"></i><span>${r[1]}</span><code>${r[i]}</code></div>`).join("")}</div>`;
      const rule = (t, d, art) => `<li><svg viewBox="0 0 240 130" aria-hidden="true">${art}</svg><h3>${t}</h3><p>${d}</p></li>`, box = (x, y, w, h, c = "b") => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
      // The cover line climbs and falls with the real difficulty of each workflow on the path.
      const cover = p => { const dx = 540 / (p.workflowIds.length - 1), pts = p.workflowIds.map((id, i) => [30 + i * dx, 185 - 60 * W.difficulties.findIndex(d => d.id === by[id].difficulty)]);
        const d = pts.map(([x, y], i) => { if (!i) return `M-20 ${y}H${x}`; const [a, b] = pts[i - 1], h = (dx - Math.abs(y - b)) / 2; return Math.abs(y - b) >= dx ? `L${x} ${y}` : `H${a + h}L${x - h} ${y}H${x}`; }).join("") + "H620";
        return `<div class="cover" data-line="${p.domain}">${sign(p.domain, p.code, "giant")}<p>${esc(p.name)}</p><svg viewBox="0 0 600 220" aria-hidden="true"><path class="way" d="${d}"/>${pts.map(([x, y]) => `<circle class="node" cx="${x}" cy="${y}" r="17"/>`).join("")}</svg></div>`; };
      $("#board").innerHTML = `
      <section class="wrap b-title"><h1>Công việc là một mạng tuyến đường</h1><p>Hướng C, bản đồ tương tác. Trang web vừa là bản đồ vừa là biển chỉ dẫn: màu nói bạn ở tuyến nào, hình nói đây là loại bước gì, nét nói bạn đã đi tới đâu.</p></section>
      <section class="mood" aria-label="Bảng cảm hứng">
        ${field("m1", `${[["development", 0], ["development", 34], ["ai", 68], ["content-creation", 102]].map(([d, o]) => `<path class="way" data-line="${d}" d="${bend([[-20, 420 + o], [180 + o, 420 + o], [180 + o, 90 + o], [900, 90 + o]], 70 + o * .1)}"/>`).join("")}${[[430, 90, 0], [570, 124, 0]].map(([x, y]) => `<path class="way" data-line="development" d="M${x} ${y}l28 -0"/>`).join("")}${[[400, "development", 90, -1], [560, "content-creation", 192, 1]].map(([x, d, y, s]) => `<path class="way" data-line="${d}" d="M${x} ${y}l58 ${s * 58}h90l58 ${-s * 58}"/>`).join("")}`, "0 0 760 560")}
        <div class="tile m2" lang="vi"><span>ộ</span></div>
        ${field("m3", `<g data-line="development"><path class="way" d="M-20 200H110L210 100H420M110 200"/><path class="way skipped" d="M110 200L210 300H420"/>${shape("decision", 110, 200, 44, "done")}${tick(110, 200, 44)}${shape("action", 300, 100, 38, "active")}${here(300, 100, 19)}${shape("action", 300, 300, 26, "skipped")}</g>`)}
        <div class="tile m4"><p>Lỗi lặp ổn định?</p></div>
        <div class="tile m5">${poster(4)}<p>100 workflow trong thư viện, mỗi workflow một nét, vẽ từ dữ liệu thật.</p></div>
        <div class="tile m6">D1</div>
        ${field("m8", `<path class="plate" d="M60 60H250L340 150V250L250 340H60Z"/>${here(180, 200, 84)}`)}
        ${field("m7", `<g data-line="content-creation"><path class="way" d="${bend([[-20, 330], [120, 330], [330, 120], [430, 120]], 30)}"/>${shape("checkpoint", 225, 225, 46, "")}</g>`)}
      </section>
      <section class="wrap"><h2>Màu có một nghĩa</h2><p class="b-note">Hành động chính luôn là mực đặc, nên màu chỉ còn nói về tuyến. Biển chữ A, D, C nói điều đó lần nữa cho người không phân biệt được màu.</p><div class="pals">${palette("light", 2)}${palette("dark", 3)}</div></section>
      <section class="b-type"><div class="wrap"><h2>Một họ chữ: Overpass</h2><div class="spec"><p class="spec-xl">Khôi phục commit bị mất sau reset hoặc rebase</p><p class="spec-m">Read an unfamiliar module before you change it</p>
        <p class="spec-b">Tạo test với đầu vào nhỏ nhất còn gây lỗi. Giữ cả ca đối chứng không lỗi. Bỏ từng dữ liệu, cấu hình hoặc lớp tích hợp; mỗi lần chạy ghi giả thuyết và kết quả. Chữ dấu chồng để thử: ẩn, ở, ữ, ặ, ễ, ộ, Ấ, Ỗ, Ử.</p><pre><code>git bisect run node --test cart.test.mjs</code></pre></div>
        <dl class="scale">${[["52 / 1,25 / 800", "Tiêu đề trang chủ", "3.25rem"], ["36 / 1,25 / 800", "Tiêu đề trang, bước hiện tại", "2.25rem"], ["26 / 1,25 / 800", "Đầu mục", "1.625rem"], ["20 / 1,25 / 800", "Đầu mục nhỏ", "1.25rem"], ["17 / 1,6 / 400", "Nội dung", "1.0625rem"], ["14 / 1,3 / 400", "Chú thích trong sơ đồ", ".875rem"]].map((x, i) => `<div><dt class="z${i}">${x[1]}</dt><dd>${x[0]}</dd></div>`).join("")}</dl></div></section>
      <section class="wrap parts"><h2>Thành phần</h2>
        <div class="part"><h3>Nút</h3><div class="flow"><button class="btn">Hoàn thành bước này</button><button class="btn hover">Đang trỏ</button><button class="btn focus">Đang chọn bằng phím</button><button class="btn" aria-disabled="true">Chưa đủ điều kiện</button><button class="btn quiet">${icon("save")}Lưu workflow</button><button class="btn quiet" aria-pressed="true">${icon("saved")}Đã lưu</button><button class="text">Đặt lại</button></div></div>
        <div class="part"><h3>Ô nhập và bộ lọc</h3><div class="flow"><label class="grow"><span class="vh">Tìm workflow</span><input type="search" placeholder="Tìm workflow…"></label><fieldset class="lines"><legend class="vh">Lĩnh vực</legend>${W.domains.map((d, i) => `<label><input type="radio" name="b"${i === 1 ? " checked" : ""}><span>${sign(d.id)}${d.label}</span></label>`).join("")}</fieldset></div></div>
        <div class="part"><h3>Dòng danh sách</h3><ol class="rows">${["slow-sql-query", "technical-blog"].map(i => row(by[i], "h4")).join("")}</ol></div>
        <div class="part"><h3>Loại bước và trạng thái</h3><div class="scroll" tabindex="0" role="region" aria-label="Bảng loại bước và trạng thái"><table><thead><tr><th scope="col">Loại</th>${["Đã xong", "Bạn ở đây", "Chưa tới", "Không đi"].map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${Object.entries(kinds).map(([t, l]) => `<tr><th scope="row">${l}</th>${["done", "active", "open", "skipped"].map(s => `<td>${node(t, s)}</td>`).join("")}</tr>`).join("")}<tr><th scope="row">Đường nối</th><td>${way("taken")}</td><td></td><td>${way("open")}</td><td>${way("skipped")}</td></tr></tbody></table></div></div>
        <div class="part"><h3>Tiến độ là quãng đường</h3><div class="flow">${strip(dbg, { dx: 64, lane: 20, r: 9, pad: 16, state: st, cls: "thick", label: false })}<p><strong>2/5</strong> bước đã xong</p></div></div>
        <div class="part"><h3>Ghi chú</h3><div class="two"><aside class="note" data-kind="ExpectedOutput"><strong class="note-title">Kết quả kỳ vọng</strong><p>Phiếu lỗi có bước tái hiện, expected/actual, phiên bản, tần suất và dữ liệu thử đã lọc.</p></aside><aside class="note" data-kind="Warning"><strong class="note-title">Lưu ý</strong><p>Log thêm vào có thể làm đổi thời điểm chạy và khiến lỗi biến mất.</p></aside></div></div>
        <div class="part"><h3>Trạng thái trống</h3><div class="none">${empty()}<div><p><strong>Bạn chưa có workflow đang thực hiện.</strong></p><p>Khi bạn bắt đầu, workflow sẽ hiện ở đây. <a href="explore.html">Khám phá workflow</a></p></div></div></div>
        <div class="part"><h3>Biểu tượng</h3><ul class="icons">${[["search", "Tìm"], ["save", "Lưu"], ["saved", "Đã lưu"], ["link", "Liên kết"], ["copy", "Sao chép"], ["reset", "Đặt lại"], ["fork", "Rẽ nhánh"], ["stop", "Bước"], ["time", "Thời lượng"], ["book", "Hướng dẫn"], ["theme", "Giao diện"], ["check", "Xong"], ["prev", "Trước"], ["next", "Sau"]].map(([i, l]) => `<li>${icon(i)}<span>${l}</span></li>`).join("")}</ul></div>
      </section>
      <section class="arts"><div class="wrap"><h2>Bìa lộ trình và ảnh chia sẻ</h2><p class="b-note">Trên bìa, mỗi trạm là một workflow; đường lên cao khi workflow khó hơn. Ảnh chia sẻ dùng đúng nét của workflow đó.</p><div class="art">${paths.map(cover).join("")}${["debug-reproduction", "ai-cost-estimate"].map(i => by[i]).map(w => `<div class="social" data-line="${w.domain}"><p class="s-brand">watlas</p><p class="s-title">${esc(w.title)}</p>${strip(w, { dx: w.nodes.length > 9 ? 62 : 76, lane: 30, r: 11, pad: 18, cls: "thick", label: false })}<p class="s-meta">${sign(w.domain)} ${esc(w.domainLabel)}, ${w.minutes} phút</p></div>`).join("")}</div></div></section>
      <section class="wrap"><h2>Bố cục</h2><ul class="laws">
        ${rule("Tuyến dẫn, khối theo sau", "Mỗi trang có đúng một đường lớn. Chữ treo vào đường, không nằm trong hộp.", `<path class="way" data-line="development" d="${bend([[20, 95], [80, 95], [80, 25], [225, 25]], 14)}"/>${box(100, 45, 110, 8)}${box(100, 62, 80, 8)}`)}
        ${rule("Hai nền", "Nền xám xanh để định hướng, nền trắng tràn mép để đọc và so sánh.", `${box(0, 0, 240, 130, "g")}${box(90, 20, 150, 110, "s")}<path class="way" data-line="development" d="M30 35V115"/>${box(110, 40, 100, 8)}${box(110, 58, 80, 8)}`)}
        ${rule("Cùng một thước", "Mọi nét trong danh sách bắt đầu ở một cột và dùng một bước đo, nên dài là dài thật.", [26, 62, 98].map((y, i) => `<path class="way" data-line="${["ai", "development", "content-creation"][i]}" d="M60 ${y}H${[210, 160, 185][i]}"/>${box(12, y - 5, 34, 9)}`).join(""))}
        ${rule("Góc 45 độ", "Đường chỉ đi thẳng hoặc chéo 45 độ. Biển, biểu tượng và góc cắt theo cùng quy tắc.", `<path class="way" data-line="content-creation" d="${bend([[20, 100], [120, 100], [190, 30], [225, 30]], 1)}"/><path class="b2" d="M120 100H200M120 100"/>`)}
      </ul></section>`;
    },
    /* board:end */
  };
  /** Empty state: a line that ends before it reaches a stop. */
  const empty = () => `<svg class="empty" viewBox="0 0 220 90" width="220" height="90" aria-hidden="true"><path class="way muted" d="M6 60H80L110 30H140"/><path class="way skipped" d="M152 30H200"/>${shape("action", 20, 60, 9, "mute")}${shape("end", 140, 30, 9, "mute")}</svg>`;
  pages[page]?.();
})();
