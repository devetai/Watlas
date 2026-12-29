/* Direction B, Technical Minimalism. One script for the four pages; plain DOM, no libraries. */
(() => {
  const { WATLAS: W, KIT } = window, { esc } = KIT;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const byId = Object.fromEntries(W.workflows.map(w => [w.id, w]));
  const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const KIND = { start: "Bắt đầu", action: "Thực hiện", decision: "Quyết định", checkpoint: "Điểm kiểm tra", end: "Kết thúc" };
  const STATE = { done: "đã xong", active: "đang làm", open: "chưa làm", skipped: "bỏ qua" };

  /* ---------- Icons: 20 px field, 1.5 px line, square ends, orthogonal where possible ---------- */
  const ICON = {
    search: "M4 4h8v8H4zM12 12l5 5", save: "M5 3h10v14l-5-4-5 4z", saved: "M5 3h10v14l-5-4-5 4zM8 7.5l1.5 1.5L12.5 6", link: "M8 5H3v10h5M12 5h5v10h-5M7 10h6",
    copy: "M7 7h10v10H7zM13 7V3H3v10h4", reset: "M4 4v5h5M4.5 9H16v7H6", theme: "M3 3h14v14H3zM10 3v14M10 6h7M10 10h7M10 14h7", check: "M4 10.5l4 4L16.5 5.5",
    prev: "M17 10H4M9 5l-5 5 5 5", next: "M3 10h13M11 5l5 5-5 5", down: "M5 8l5 5 5-5", map: "M7 2h6v4H7zM10 6v3M4 13V9h12v4M2 13h4v4H2zM14 13h4v4h-4z", clock: "M3 3h14v14H3zM10 6v5h4",
    menu: "M3 5h14M3 10h14M3 15h14", close: "M5 5l10 10M15 5L5 15", filter: "M3 5h14M3 10h14M3 15h14M7 3v4M13 8v4M6 13v4", keys: "M2 5h16v10H2zM5 8h2M9 8h2M13 8h2M6 12h8",
    warning: "M10 3l8 14H2zM10 8v4M10 14v1", tip: "M4 3h12v14H4zM7 7h6M7 10h6M7 13h3", output: "M3 10V3h14v14H3v-3M3 12h9M9 9l3 3-3 3", prompt: "M3 3h14v14H3zM6 7l3 3-3 3M11 13h3", list: "M3 4h3v3H3zM3 13h3v3H3zM9 5.5h8M9 14.5h8", external: "M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8",
  };
  const icon = n => `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
  /* Domain signs: a dot matrix, a pair of brackets, lines of text. Never circles, squares or diamonds: those are steps. */
  const SIGN = { ai: "M2 3h2M7 3h2M12 3h2M2 8h2M7 8h2M12 8h2M2 13h2M7 13h2M12 13h2", development: "M5.5 3L1.5 8l4 5M10.5 3l4 5-4 5", "content-creation": "M1 3.5h14M1 8h14M1 12.5h8" };
  const sign = d => `<svg class="sign sign-${d}" viewBox="0 0 16 16" aria-hidden="true"><path d="${SIGN[d]}"/></svg>`;
  const level = d => { const n = { beginner: 1, intermediate: 2, advanced: 3 }[d]; return `<svg class="level" viewBox="0 0 16 12" aria-hidden="true">${[0, 1, 2].map(i => `<path class="${i < n ? "on" : ""}" d="M${i * 6 + .5} ${11.5}V${8 - i * 3.5}h3v${3.5 + i * 3.5}z"/>`).join("")}</svg>`; };

  /* ---------- Schematics ---------- */
  /** Reads a graph as: steps before the choice, one chain of steps for each branch (may be empty), steps after it. */
  const plans = new Map(), plan = w => {
    if (plans.has(w)) return plans.get(w);
    const { row, rows } = KIT.layout(w), out = id => w.edges.filter(e => e.source === id), into = id => w.edges.filter(e => e.target === id).length;
    const byRow = [...w.nodes].sort((a, b) => row[a.id] - row[b.id]), d = w.nodes.find(n => n.type === "decision"), inBranch = new Set();
    let branches = d ? out(d.id).map(e => { const nodes = []; let id = e.target; while (into(id) === 1 && out(id).length === 1) { nodes.push(id); inBranch.add(id); id = out(id)[0].target; } return { option: e.option, nodes, merge: id }; }) : [];
    const n = branches.length, spread = { 1: [0], 2: [-1, 1], 3: [-1, 0, 1], 4: [-1.2, -.4, .4, 1.2] }[n] ?? [], lanes = [...spread];
    if (n === 3) { const first = branches.map((b, i) => [row[b.merge], i]).sort((a, b) => a[0] - b[0] || Math.abs(a[1] - 1) - Math.abs(b[1] - 1))[0][1]; if (row[branches[1].merge] > row[branches[first].merge]) [lanes[1], lanes[first]] = [lanes[first], lanes[1]]; }   // the middle lane may not run through a later step
    branches.forEach((b, i) => b.lane = lanes[i]);
    const lane = Object.fromEntries(w.nodes.map(x => [x.id, 0])); for (const b of branches) for (const id of b.nodes) lane[id] = b.lane;
    const laneOf = e => e.source === d?.id ? branches.find(b => b.option === e.option)?.lane ?? 0 : lane[e.source];
    const main = byRow.filter(x => !inBranch.has(x.id)), pre = main.filter(x => !d || row[x.id] <= row[d.id]), post = main.filter(x => d && row[x.id] > row[d.id]);
    const lengths = (function walk(id) { const k = out(id); return k.length ? k.flatMap(e => walk(e.target)).map(x => x + 1) : [0]; })(byRow[0].id).map(x => x - 1);
    const p = { row, rows, lane, laneOf, branches, pre, post, choice: d, wide: Math.max(1, ...lanes.map(Math.abs)), order: [...pre, ...branches.flatMap(b => b.nodes.map(id => w.nodes.find(x => x.id === id))), ...post], least: Math.min(...lengths), most: Math.max(...lengths) };
    plans.set(w, p); return p;
  };
  /** The one rule for counting, used on every page: steps on the way taken; before the choice a range if the branches differ in length. */
  const stepsOf = w => plan(w).most, stepText = w => { const p = plan(w); return p.least === p.most ? `${p.most}` : `${p.least}–${p.most}`; };
  const optionsOf = w => Object.fromEntries((w.nodes.find(n => n.type === "decision")?.options ?? []).map(o => [o.id, o.label]));
  const line = pts => "M" + pts.map(p => p.join(" ")).join("L");

  /** The small drawing: one pitch per step, so drawings in a column share one scale. */
  const mini = (w, { pitch = 18, lane = 10, size = 8, run, vertical = false, pad = 8, view, list = false, stops } = {}) => {
    const p = plan(w), row = list ? Object.fromEntries(p.order.map((n, i) => [n.id, i])) : p.row, rows = list ? p.order.length : p.rows, mid = Math.ceil(lane * p.wide + size / 2 + 2) + .5, h = stops ? 20 : Math.floor(pitch / 2);
    const len = stops ? stops.at(-1) + pad : (rows - 1) * pitch + pad * 2, at = id => [(stops ? stops[row[id]] : pad + row[id] * pitch) + .5, mid + p.lane[id] * lane], xy = ([a, b]) => vertical ? [b, a] : [a, b];
    const edges = w.edges.map((e, i) => { const [a1, c1] = at(e.source), [a2, c2] = at(e.target), c = mid + p.laneOf(e) * lane;
      return [run?.edge[i].state ?? "plain", line([[a1, c1], ...(c !== c1 ? [[a1 + h, c1], [a1 + h, c]] : []), ...(c !== c2 ? [[a2 - h, c], [a2 - h, c2]] : []), [a2, c2]].map(xy))]; })
      .sort((x, y) => (x[0] === "taken") - (y[0] === "taken")).map(([s, d]) => `<path class="wire ${s}" d="${d}"/>`).join("");
    const nodes = w.nodes.map(n => {
      const [x, y] = xy(at(n.id)), inBranch = p.branches.some(b => b.nodes.includes(n.id)), z = inBranch && p.branches.length > 2 ? Math.floor(size * (p.branches.length > 3 ? .3 : .375)) * 2 : size, s = z / 2, st = run?.node[n.id] ?? "plain", q = view === n.id ? size * .95 : 0, k = q * .4;
      const shape = n.type === "start" ? `<circle cx="${x}" cy="${y}" r="${s}"/>` : n.type === "end" ? `<circle cx="${x}" cy="${y}" r="${s + .5}"/><circle class="dot" cx="${x}" cy="${y}" r="${s * .4}"/>`
        : n.type === "decision" ? `<path class="choice" d="M${x} ${y - s * 1.5}l${s * 1.5} ${s * 1.5}-${s * 1.5} ${s * 1.5}-${s * 1.5}-${s * 1.5}z"/>`
        : n.type === "checkpoint" ? (vertical ? `<path d="M${x - s * .8} ${y - s * .7}h${s * 1.6}v${s * 1.4}h-${s * 1.6}z"/><path class="bar" d="M${x - s * 1.5} ${y - s * .7}h${s * 3}M${x - s * 1.5} ${y + s * .7}h${s * 3}"/>` : `<path d="M${x - s * .7} ${y - s * .8}v${s * 1.6}h${s * 1.4}v-${s * 1.6}z"/><path class="bar" d="M${x - s * .7} ${y - s * 1.5}v${s * 3}M${x + s * .7} ${y - s * 1.5}v${s * 3}"/>`)
        : `<rect x="${x - s}" y="${y - s}" width="${z}" height="${z}"/>`;
      return `<g class="node ${st}">${shape}${q ? `<path class="aim" d="M${x - q} ${y - q + k}v-${k}h${k}M${x + q - k} ${y - q}h${k}v${k}M${x + q} ${y + q - k}v${k}h-${k}M${x - q + k} ${y + q}h-${k}v-${k}"/>` : ""}</g>`;
    }).join("");
    const [vw, vh] = xy([len, mid * 2 - 1]);
    return `<svg class="mini" width="${vw}" height="${vh}" viewBox="0 0 ${vw} ${vh}" aria-hidden="true">${edges}${nodes}</svg>`;
  };
  const tell = w => { const p = plan(w); return `${stepText(w)} bước${p.choice ? `, rẽ ${p.branches.length} nhánh ở bước ${p.row[p.choice.id]}` : ", không rẽ nhánh"}`; };

  /**
   * The large drawing: outlines in SVG, words in HTML so that they wrap, zoom and can be buttons. Every box is as tall as its measured text.
   * Two branches stand side by side. Three or more, or little room, become a ladder: one rung for each branch between two rails, as in a relay diagram.
   */
  const schematic = (el, w, { run, view, pick, box = 48, gap = 24, max = 416 } = {}) => {
    const p = plan(w), names = optionsOf(w), u = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, room = el.clientWidth || max, width = Math.min(max * Math.min(u, 1.5), room);
    const ladder = p.branches.length > 2 || (p.branches.length > 1 && width < 340 * u), exits = [...new Set(p.branches.map(b => b.merge))].sort((a, b) => p.row[a] - p.row[b]);
    const side = ladder ? 16 + exits.length * 8 : 2, bw = Math.floor((ladder ? width - side * 2 : Math.min(220 * u, (width - side * 2 - 16) / 2)) / 2) * 2, cx = Math.round(width / 2) + .5, half = gap / 2;
    const state = id => run?.node[id] ?? "plain", isEnd = n => n.type === "start" || n.type === "end", shift = el.dataset.align === "center" ? Math.max(0, Math.floor((room - width) / 2)) : 0;
    el.classList.add("schematic");
    el.innerHTML = p.order.map(n => { const st = state(n.id), tag = pick ? "button" : "span";
      return `<${tag} class="n ${st} ${isEnd(n) ? "terminal" : ""} t-${n.type}" data-id="${n.id}"${pick ? ` type="button"${view === n.id ? ' aria-current="true"' : ""}` : ""}>${st === "done" && !isEnd(n) ? icon("check") : ""}<span class="n-text">${esc(n.label)}${st === "skipped" ? `<i>Bỏ qua</i>` : ""}</span><span class="sr">, ${KIND[n.type]}${run && st !== "skipped" ? ", " + STATE[st] : ""}</span></${tag}>`; }).join("")
      + p.branches.map((b, i) => `<span class="option" data-b="${i}">${esc(names[b.option] ?? "")}</span>`).join("");
    const dom = Object.fromEntries($$(".n", el).map(b => [b.dataset.id, b])), at = {}, tag = $$(".option", el), wire = [], dots = new Set(), type = Object.fromEntries(w.nodes.map(n => [n.id, n]));
    for (const n of w.nodes) { const b = dom[n.id]; b.style[isEnd(n) ? "maxWidth" : "width"] = (isEnd(n) ? width / 2 - 18 : bw) + "px"; at[n.id] = { h: isEnd(n) ? 24 : Math.ceil(Math.max(ladder ? 40 : box, b.offsetHeight) / 2) * 2, x: cx }; if (pick) b.onclick = () => pick(n.id); }
    const edgeState = (a, b, o) => { const i = w.edges.findIndex(e => e.source === a && e.target === b && (!o || e.option === o)); return run?.edge[i].state ?? "plain"; };
    const add = (st, pts, flat) => { const [x, y] = pts.at(-1); wire.push([st, `<path class="wire ${st}" d="${line(pts)}"/><path class="head ${st}" d="${flat ? `M${x - 6} ${y - 3.5}v7L${x} ${y}z` : `M${x - 3.5} ${y - 6}h7L${x} ${y}z`}"/>`]); };
    let y = 8; const down = (list, prev) => list.forEach(n => { const a = at[n.id]; if (prev) { y += gap; add(edgeState(prev, n.id), [[cx, y - gap], [cx, y]]); } a.y = y; y += a.h; prev = n.id; });
    down(p.pre);
    if (p.branches.length) {
      const d = p.choice.id, y0 = y, split = Math.round(y + half) + .5, back = [];                       // back: [branch, way out of the branch], closed when the merge has its place
      if (ladder) {
        const L = 8.5, R = m => width - 8.5 - (exits.length - 1 - exits.indexOf(m)) * 8; y = split + 6;
        p.branches.forEach((b, i) => {
          const t = tag[i], last = i === p.branches.length - 1; Object.assign(t.style, { left: side + shift + "px", top: y + "px", width: bw + "px" }); y += t.offsetHeight + 4; let prev = d, m;
          const lead = [[cx, y0], [cx, split], [L, split]]; 
          for (const id of b.nodes) { const a = at[id]; if (prev !== d) { y += 16; } a.y = y; m = Math.round(y + a.h / 2) + .5; prev === d ? add(edgeState(d, id, b.option), [...lead, [L, m], [side, m]], true) : add(edgeState(prev, id), [[cx, y - 16], [cx, y]]); if (prev === d && !last) dots.add(`${L} ${m}`); y += a.h; prev = id; }
          if (!b.nodes.length) { m = Math.round(y + 6) + .5; back.push([b, edgeState(d, b.merge, b.option), [...lead, [L, m], [R(b.merge), m]]]); if (!last) dots.add(`${L} ${m}`); y += 12; }
          else back.push([b, edgeState(prev, b.merge), [[side + bw, m], [R(b.merge), m]]]);
          y += 14;
        });
        y -= 2;
      } else {
        const ends = p.branches.map((b, i) => { let v = split + 5, prev = d; const x0 = i ? width - side - bw : side, ax = i ? width - side - 13.5 : side + 13.5, t = tag[i];
          t.classList.toggle("right", i > 0); Object.assign(t.style, { width: bw - 24 + "px", left: x0 + (i ? 0 : 24) + shift + "px", top: v + "px" }); v += Math.max(16, t.offsetHeight) + 5;
          for (const id of b.nodes) { const a = at[id]; if (prev !== d) v += gap; a.x = x0 + bw / 2; a.y = v; prev === d ? add(edgeState(d, id, b.option), [[cx, y0], [cx, split], [ax, split], [ax, v]]) : add(edgeState(prev, id), [[ax, v - gap], [ax, v]]); v += a.h; prev = id; }
          back.push([b, edgeState(prev, b.merge, prev === d ? b.option : undefined), prev === d ? [[cx, y0], [cx, split], [ax, split]] : [[ax, v]], ax]); return v; });
        dots.add(`${cx} ${split}`); y = Math.max(...ends);
      }
      y += gap; const first = y; down(p.post); void first;
      for (const [b, st, way, ax] of back) { const top = at[b.merge].y, g = Math.round(top - half) + .5; add(st, [...way, [ax ?? way.at(-1)[0], g], [cx, g], [cx, top]]); if (back.length > 1) dots.add(`${cx} ${g}`); }
    }
    const height = y + 8, shapes = w.nodes.map(n => {
      const { x, y: t0, h } = at[n.id], t = t0 + .5, L = Math.round(x - bw / 2) + .5, R = L + bw - 1, m = t + h / 2, q = Math.min(14, h / 3); let s, lo = L, hi = R;
      if (n.type === "start") s = `<circle cx="${x}" cy="${m}" r="9"/>`; else if (n.type === "end") s = `<circle cx="${x}" cy="${m}" r="10"/><circle class="dot" cx="${x}" cy="${m}" r="4"/>`;
      else if (n.type === "decision") s = `<path d="M${L + q} ${t}H${R - q}L${R} ${m}L${R - q} ${t + h}H${L + q}L${L} ${m}z"/>`;
      else if (n.type === "checkpoint") s = `<path d="M${L + 8} ${t}V${t + h}H${R - 8}V${t}z"/><path class="bar" d="M${L} ${t}H${R}M${L} ${t + h}H${R}M${L + 8} ${t + 4}H${R - 8}M${L + 8} ${t + h - 4}H${R - 8}"/>`;
      else s = `<rect x="${L}" y="${t}" width="${R - L}" height="${h}"/>`;
      if (isEnd(n)) { lo = x - 14; hi = x + 14; }
      const a = lo - 5, b = hi + 5, c = t - 5, e = t + h + 5;
      return `<g class="node ${state(n.id)}">${s}${view === n.id ? `<path class="aim" d="M${a} ${c + 9}V${c}h9M${b - 9} ${c}h9v9M${b} ${e - 9}v9h-9M${a + 9} ${e}h-9v-9"/>` : ""}</g>`;
    }).join("");
    el.insertAdjacentHTML("afterbegin", `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">${wire.sort((a, b) => (a[0] === "taken") - (b[0] === "taken") || (a[0] === "open") - (b[0] === "open")).map(x => x[1]).join("")}${[...dots].map(d => `<circle class="join" cx="${d.split(" ")[0]}" cy="${d.split(" ")[1]}" r="2.5"/>`).join("")}${shapes}</svg>`);
    $("svg", el).style.left = shift + "px"; el.style.height = height + "px";
    for (const n of w.nodes) { const b = dom[n.id], a = at[n.id]; isEnd(n) ? Object.assign(b.style, { left: a.x + 18 + shift + "px", top: a.y + a.h / 2 - b.offsetHeight / 2 + "px" }) : Object.assign(b.style, { left: a.x - bw / 2 + shift + "px", top: a.y + "px", height: a.h + "px" }); }
    p.branches.forEach((b, i) => tag[i].classList.add(run ? edgeState(p.choice.id, b.nodes[0] ?? b.merge, b.option) : "plain"));
    return { startX: cx - 9 + shift, startY: at[p.pre[0].id].y + 12 };
  };

  /* ---------- Shared frame ---------- */
  const page = document.body.dataset.page;
  const NAV = [["explore", "explore.html", "Khám phá"], ["collections", "home.html#lo-trinh", "Bộ sưu tập"], ["guides", "home.html#huong-dan", "Hướng dẫn"], ["saved", "workspace.html", "Workflow của tôi"], ["about", "board.html", "Giới thiệu"]];
  const nav = NAV.map(([k, h, t]) => `<li><a href="${h}"${k === page || (k === "explore" && page === "workspace") ? ` aria-current="${k === page ? "page" : "true"}"` : ""}>${t}</a></li>`).join("");
  const header = $(".top");
  header.innerHTML = `<a class="skip" href="#main">Đến nội dung chính</a><a class="brand" href="home.html" aria-label="Watlas – Trang chủ"><span class="mark" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M3 4.5H6V13.5Q6 16.5 9 16.5H18V4.5H21V19.5H9Q3 19.5 3 13.5ZM10.5 4.5H13.5V15H10.5Z"/></svg></span>watlas</a>
    <nav aria-label="Điều hướng chính"><ul>${nav}</ul></nav>
    <div class="tools"><a class="tool find" href="explore.html#q" aria-label="Tìm kiếm">${icon("search")}<kbd aria-hidden="true">/</kbd></a><a class="tool" href="#" hreflang="en" lang="en" aria-label="English">EN</a>
    <button class="tool" type="button" data-theme-toggle aria-label="Đổi giao diện sáng hoặc tối">${icon("theme")}</button>
    <details class="menu"><summary class="tool" aria-label="Menu">${icon("menu")}</summary><ul>${nav}<li class="lang"><a href="#" hreflang="en" lang="en">English</a></li></ul></details></div>`;
  $("[data-theme-toggle]").onclick = KIT.toggleTheme;
  $(".foot").innerHTML = `<p>Bài viết dùng lại được theo CC BY-SA 4.0, mã mẫu và prompt theo MIT-0.</p><p>Tiến độ được lưu ngay trên trình duyệt của bạn, không cần tài khoản.</p><p class="switch"><button type="button" class="text" data-shortcuts></button></p>`;

  /** Single-letter shortcuts stay out of the way: not while typing, composing Vietnamese, with modifiers, or when switched off. */
  let shortcuts = true; try { shortcuts = sessionStorage.getItem("watlas-shortcuts") !== "off"; } catch {}
  const typing = e => e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.target.closest?.("textarea,select,[contenteditable],input:not([type=checkbox]):not([type=radio])");
  document.addEventListener("keydown", e => {
    if (!shortcuts || typing(e) || e.key !== "/") return;
    e.preventDefault(); const q = $("#q"); q ? (q.focus(), q.select()) : location.assign("explore.html#q");
  });
  const showSwitch = () => { document.body.classList.toggle("no-keys", !shortcuts); $$("[data-shortcuts]").forEach(b => { b.textContent = shortcuts ? "Tắt phím tắt" : "Bật phím tắt"; }); };
  $$("[data-shortcuts]").forEach(b => b.onclick = () => { shortcuts = !shortcuts; try { sessionStorage.setItem("watlas-shortcuts", shortcuts ? "on" : "off"); } catch {} showSwitch(); }); showSwitch();
  $$("a.skip, a.over").forEach(a => a.onclick = e => { e.preventDefault(); const t = $(a.getAttribute("href")); t.tabIndex = -1; t.focus(); });   // the address keeps the workflow id
  /** Search and filters live in the address, so a list can be shared and survives a reload. */
  const remember = o => { const u = new URL(location.href); for (const k in o) o[k] ? u.searchParams.set(k, o[k]) : u.searchParams.delete(k); if (u.href !== location.href) history.replaceState(null, "", u); };
  const mark = h => { h.classList.add("said"); setTimeout(() => h.classList.remove("said"), 1600); };
  const copyText = async (b, text) => { const t = $("span", b), was = t.textContent; try { await navigator.clipboard.writeText(text); t.textContent = "Đã sao chép"; } catch { t.textContent = "Hãy tự sao chép"; } mark(b); setTimeout(() => t.textContent = was, 1600); };

  /** Typed without accents: match without them. Typed with accents: respect them, so "lộ trình" does not find "lỗi trình duyệt". */
  const plain = s => s.toLowerCase().normalize("NFC"), words = q => (plain(q) === fold(q) ? fold(q) : plain(q)).split(/\s+/).filter(Boolean);
  const matcher = q => { const t = words(q), how = plain(q) === fold(q) ? fold : plain; return s => { const v = how(s); return t.every(x => v.includes(x)); }; };
  const findWorkflows = q => { const hit = matcher(q); return W.workflows.filter(w => hit(`${w.title} ${w.summary} ${w.topicLabel} ${w.domainLabel}`)).sort((a, b) => hit(b.title) - hit(a.title)); };
  const hours = m => m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ""}`;

  /* ---------- Home ---------- */
  const home = () => {
    const input = $("#q"), list = $("#results"), draw = $("#drawing"), about = $("#about"), wire = $("#wire"), bench = $(".bench"); let items = [], at = 0;
    const row = (x, i) => `<li><a href="${x.kind === "workflow" ? "workspace.html#" + x.item.id : "home.html#lo-trinh"}" data-i="${i}">${x.kind === "workflow" ? sign(x.item.domain) : icon(x.kind === "guide" ? "tip" : "list")}<span class="r-title">${esc(x.item.title)}</span><span class="r-topic">${esc(x.item.topicLabel ?? (x.item.workflowIds ? `${x.item.workflowIds.length} workflow` : ""))}</span><span class="r-min">${x.item.minutes ? `<b>${x.item.minutes}</b> phút` : ""}</span></a></li>`;
    const select = i => {
      at = i; $$("ul a", list).forEach((a, k) => a.parentElement.classList.toggle("now", k === i)); const x = items[i];
      if (!x) { draw.replaceChildren(); draw.style.height = ""; about.innerHTML = ""; wire.innerHTML = ""; return; }
      const it = x.item, chain = it.workflowIds;
      const g = x.kind === "workflow" ? it : chain ? { nodes: [{ id: "start", type: "start", label: "Bắt đầu" }, ...chain.map(id => ({ id, type: "action", label: byId[id].title })), { id: "end", type: "end", label: "Hoàn thành" }], edges: [...chain, "end"].map((id, k) => ({ source: ["start", ...chain][k], target: id })) } : null;
      const d = g ? schematic(draw, g, { gap: chain ? 20 : 26, box: 52, max: 460 }) : (draw.replaceChildren(), draw.style.height = "", null);
      $("#drawing-title").textContent = g ? `Sơ đồ quy trình: ${it.title}` : it.title;
      about.innerHTML = `<p>${esc(it.summary)}</p><p class="facts">${x.kind === "workflow" ? `${level(it.difficulty)}${it.difficultyLabel}<span>${stepText(it)} bước</span><span>${tell(it).split(", ")[1]}</span>` : chain ? `<span>${chain.length} workflow</span><span>${hours(chain.reduce((t, id) => t + byId[id].minutes, 0))}</span>` : ""}</p><a class="btn primary" href="${x.kind === "workflow" ? "workspace.html#" + it.id : chain ? "#lo-trinh" : "#huong-dan"}">${x.kind === "workflow" ? "Mở workflow" : chain ? "Mở bộ sưu tập" : "Đọc hướng dẫn"}${icon("next")}</a>`;
      const a = $$("ul a", list)[i], b = bench.getBoundingClientRect(), r = a.getBoundingClientRect(), p = draw.getBoundingClientRect();
      if (!d || getComputedStyle(wire).display === "none") { wire.innerHTML = ""; return; }
      const y1 = Math.round(r.top - b.top + r.height / 2) + .5, y2 = Math.round(p.top - b.top + d.startY) + .5, x1 = r.right - b.left, x2 = p.left - b.left + d.startX, m = x1 + 32.5;
      wire.innerHTML = `<path d="M${x1} ${y1}H${m}V${y2}H${x2}"/><circle cx="${x1}" cy="${y1}" r="3.5"/>`;
    };
    const search = () => {
      const q = input.value.trim(), t = words(q), has = matcher(q), hit = x => has(`${x.title} ${x.summary}`); let groups, say;
      if (!t.length) { groups = [["Workflow nổi bật", ["debug-reproduction", ...W.featured.filter(i => i !== "debug-reproduction")].map(id => ({ kind: "workflow", item: byId[id] }))]]; say = ""; }
      else {
        const all = findWorkflows(q), c = W.collections.filter(hit), g = W.guides.filter(hit), n = all.length + c.length + g.length;
        groups = [["Workflow", all.slice(0, 5).map(item => ({ kind: "workflow", item })), all.length], ["Bộ sưu tập", c.slice(0, 2).map(item => ({ kind: "collection", item })), c.length], ["Hướng dẫn", g.slice(0, 1).map(item => ({ kind: "guide", item })), g.length]].filter(x => x[1].length);
        say = `${n} kết quả cho “${q}”`;
      }
      remember({ q }); items = groups.flatMap(g => g[1]); let i = 0;
      list.innerHTML = groups.map(([h, xs, n]) => `<section><h2>${h}${n > xs.length ? `<a href="${h === "Workflow" ? "explore.html?q=" + encodeURIComponent(q) : "#lo-trinh"}">Xem cả ${n} kết quả</a>` : ""}</h2><ul>${xs.map(x => row(x, i++)).join("")}</ul></section>`).join("") || `<p class="none">Không tìm thấy nội dung phù hợp. Thử từ khóa ngắn hơn, hoặc duyệt theo lĩnh vực bên dưới.</p>`;
      $("#say").textContent = say; $$("ul a", list).forEach((a, k) => { a.onfocus = a.onpointerenter = () => k !== at && select(k); });
      select(items.length ? 0 : -1);
    };
    input.oninput = search; $("#find").onsubmit = e => { e.preventDefault(); location.assign("explore.html?q=" + encodeURIComponent(input.value.trim())); };
    $(".command").addEventListener("keydown", e => { if (e.target === input && e.key === "ArrowDown") { e.preventDefault(); $("ul a", list)?.focus(); } });
    list.addEventListener("keydown", e => { const a = $$("ul a", list), i = a.indexOf(document.activeElement); if (i < 0) return; if (e.key === "ArrowDown") { e.preventDefault(); a[Math.min(i + 1, a.length - 1)].focus(); } if (e.key === "ArrowUp") { e.preventDefault(); (a[i - 1] ?? input).focus(); } });
    input.value = KIT.query.get("q") ?? ""; search();
    let width = innerWidth; addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; select(at); paths(); } }); document.fonts.ready.then(() => select(at));

    $("#domains").innerHTML = W.domains.map(d => { const inside = W.workflows.filter(w => w.domain === d.id), n = {}; inside.forEach(w => n[w.topicLabel] = (n[w.topicLabel] ?? 0) + 1);
      return `<li><h3><a href="explore.html?domain=${d.id}">${sign(d.id)}${d.label}</a><b>${inside.length}</b></h3><ul>${Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => { const id = W.topics.find(x => x.label === t && x.domain === d.id)?.id ?? inside.find(w => w.topicLabel === t).topic; return `<li><a href="explore.html?topic=${id}">${t}</a></li>`; }).join("")}</ul></li>`; }).join("");
    const paths = () => { $("#paths").innerHTML = W.collections.filter(c => c.path).map(c => `<li><div><h3><a href="#lo-trinh">${esc(c.title.replace("Lộ trình: ", ""))}</a></h3><p>${esc(c.summary)}</p></div><div class="scale">${""}</div></li>`).join("");
      $$("#paths .scale").forEach((el, i) => { el.innerHTML = timeline(W.collections.filter(c => c.path)[i], el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight)); }); };
    paths();
  };
  /** A learning path to scale: one block for each workflow, as wide as its minutes. All paths share the scale. */
  const longest = Math.max(...W.collections.filter(c => c.path).map(c => c.workflowIds.reduce((t, id) => t + byId[id].minutes, 0)));
  const timeline = (c, width) => {
    const k = (width - 26) / longest, h = 40; let x = 12.5; const total = c.workflowIds.reduce((t, id) => t + byId[id].minutes, 0);
    const body = c.workflowIds.map(id => { const w = byId[id].minutes * k - 6, s = `<g class="node plain"><title>${esc(byId[id].title)}: ${byId[id].minutes} phút</title><rect x="${x + 6}" y="8.5" width="${w}" height="${h - 17}"/>${w > 22 ? `<text x="${x + 6 + w / 2}" y="24.5">${byId[id].minutes}</text>` : ""}</g><path class="wire plain" d="M${x} 20.5h6"/>`; x += w + 6; return s; }).join("");
    return `<svg width="${width}" height="${h}" viewBox="0 0 ${width} ${h}" role="img" aria-label="${c.workflowIds.length} workflow, tổng ${hours(total)}"><g class="node plain"><circle cx="8" cy="20.5" r="4"/></g>${body}<path class="wire plain" d="M${x} 20.5h6"/><g class="node plain"><circle cx="${x + 8}" cy="20.5" r="4.5"/><circle class="dot" cx="${x + 8}" cy="20.5" r="1.8"/></g></svg><p><span><b>${c.workflowIds.length}</b> workflow</span><span><b>${Math.floor(total / 60)}</b> giờ${total % 60 ? ` <b>${total % 60}</b> phút` : ""}</span></p>`;
  };

  /* ---------- Explore ---------- */
  const cells = (w, pitch) => `<th scope="row" class="c-title"><a href="workspace.html#${w.id}">${esc(w.title)}</a></th><td class="c-domain">${sign(w.domain)}${w.domainLabel}</td><td class="c-topic">${esc(w.topicLabel)}</td><td class="c-level">${level(w.difficulty)}<span>${w.difficultyLabel}</span></td><td class="c-min"><b>${w.minutes}</b><span> phút</span></td><td class="c-steps"><b>${stepText(w)}</b><span> bước</span></td><td class="c-map">${mini(w, { pitch, lane: 9 })}<span class="sr">${tell(w)}</span></td>`;
  const PITCH = 24, STEPS = Math.max(...W.workflows.map(stepsOf));
  /** Head of the drawing column: how many of the listed workflows branch at each step, on the same scale as the drawings below. */
  const ruler = xs => { const n = Array(STEPS + 1).fill(0); for (const w of xs) { const p = plan(w); if (p.choice) n[p.row[p.choice.id]]++; } const top = Math.max(1, ...n), x = i => 8.5 + i * PITCH;
    return `<svg class="ruler" width="${16 + (STEPS + 1) * PITCH}" height="64" viewBox="0 8 ${16 + (STEPS + 1) * PITCH} 64" aria-hidden="true">${n.map((c, i) => i ? `${c ? `<path class="tower" d="M${x(i) - 7.5} 50v-${Math.round(c / top * 26)}h15v${Math.round(c / top * 26)}z"/><text class="sum" x="${x(i)}" y="${46 - Math.round(c / top * 26)}">${c}</text>` : ""}<text x="${x(i)}" y="67">${i}</text>` : "").join("")}<path d="M0 50.5H${16 + (STEPS + 1) * PITCH}"/></svg>`; };
  const explore = () => {
    const f = Object.fromEntries(["q", "domain", "level", "topic", "sort"].map(k => [k, KIT.query.get(k) ?? ""])); f.dir = KIT.query.get("dir") === "down" ? -1 : 1; f.page = Math.max(0, (+KIT.query.get("page") || 1) - 1);
    const size = 30, q = $("#q"), topic = $("#topic"), body = $("tbody");
    const seg = (key, all, xs) => `<div class="seg" role="group" aria-label="${key === "domain" ? "Lĩnh vực" : "Độ khó"}">${[{ id: "", label: all }, ...xs].map(x => `<button type="button" data-key="${key}" value="${x.id}">${x.id ? (key === "domain" ? sign(x.id) : level(x.id)) : ""}${x.label}</button>`).join("")}</div>`;
    $("#segs").innerHTML = seg("domain", "Mọi lĩnh vực", W.domains) + seg("level", "Mọi độ khó", W.difficulties);
    topic.innerHTML = `<option value="">Mọi chủ đề</option>` + W.domains.map(d => `<optgroup label="${d.label}">${W.topics.filter(t => t.domain === d.id).map(t => `<option value="${t.id}">${esc(t.label)}</option>`).join("")}</optgroup>`).join("");
    const KEY = { title: w => w.title, domain: w => w.domainLabel, topic: w => w.topicLabel, level: w => ["beginner", "intermediate", "advanced"].indexOf(w.difficulty), min: w => w.minutes, steps: stepsOf, branch: w => plan(w).choice ? plan(w).row[plan(w).choice.id] : 0 };
    if (!KEY[f.sort]) f.sort = "";
    const draw = () => {
      let xs = findWorkflows(f.q).filter(w => (!f.domain || w.domain === f.domain) && (!f.level || w.difficulty === f.level) && (!f.topic || w.topic === f.topic));
      $("#ruler").innerHTML = ruler(xs);
      if (f.sort) xs = [...xs].sort((a, b) => { const p = KEY[f.sort](a), r = KEY[f.sort](b); return f.dir * (typeof p === "number" ? p - r : p.localeCompare(r, "vi")); });
      const pages = Math.max(1, Math.ceil(xs.length / size)); f.page = Math.min(f.page, pages - 1);
      body.innerHTML = xs.slice(f.page * size, (f.page + 1) * size).map(w => `<tr>${cells(w, PITCH)}</tr>`).join("");
      const on = [f.domain, f.level, f.topic].filter(Boolean).length;
      $("#count").innerHTML = `<b>${xs.length}</b> workflow`; $("#clear").hidden = !on && !f.q; $("#none").hidden = xs.length > 0; $("table").hidden = !xs.length; $(".pages").hidden = pages < 2; $("#filters-label").textContent = `Bộ lọc${on ? ` (${on} đã chọn)` : ""}`;
      $("#where").innerHTML = `Trang <b>${f.page + 1}</b>/<b>${pages}</b>`; $("#back").disabled = !f.page; $("#more").disabled = f.page >= pages - 1;
      $$("[data-key]").forEach(b => b.setAttribute("aria-pressed", f[b.dataset.key] === b.value)); topic.value = f.topic; topic.classList.toggle("on", !!f.topic); if (q.value !== f.q) q.value = f.q;
      $$("thead [data-sort]").forEach(b => { const s = b.dataset.sort === f.sort; b.closest("th").setAttribute("aria-sort", s ? (f.dir > 0 ? "ascending" : "descending") : "none"); });
      remember({ q: f.q.trim(), domain: f.domain, level: f.level, topic: f.topic, sort: f.sort, dir: f.sort && f.dir < 0 ? "down" : "", page: f.page ? f.page + 1 : "" });
    };
    const set = (k, v) => { f[k] = v; f.page = 0; draw(); };
    q.oninput = () => set("q", q.value); topic.onchange = () => { f.domain = ""; set("topic", topic.value); }; $(".filters").onsubmit = e => { e.preventDefault(); $("tbody a")?.focus(); };
    $$("[data-key]").forEach(b => b.onclick = () => { if (b.dataset.key === "domain") f.topic = ""; set(b.dataset.key, b.value); });
    $$("[data-sort]").forEach(b => b.onclick = () => { f.dir = f.sort === b.dataset.sort ? -f.dir : 1; f.sort = b.dataset.sort; f.page = 0; draw(); });
    const clear = () => { Object.assign(f, { q: "", domain: "", level: "", topic: "", page: 0 }); draw(); q.focus(); }; $("#clear").onclick = $("#none button").onclick = clear;
    const turn = d => { f.page += d; draw(); $("tbody a").focus({ preventScroll: true }); scrollTo(0, 0); }; $("#back").onclick = () => turn(-1); $("#more").onclick = () => turn(1);
    body.addEventListener("keydown", e => { if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey) return; const a = $$("a", body), i = a.indexOf(document.activeElement); if (i < 0) return; e.preventDefault();
      if (e.key === "ArrowUp" && !i) return q.focus(); a[{ ArrowDown: Math.min(i + 1, a.length - 1), ArrowUp: i - 1, Home: 0, End: a.length - 1 }[e.key]].focus(); });
    body.addEventListener("click", e => { if (!e.target.closest("a") && !String(getSelection())) e.target.closest("tr")?.querySelector("a").click(); });
    q.addEventListener("keydown", e => { if (e.key === "ArrowDown") { e.preventDefault(); $("tbody a")?.focus(); } if (e.key === "Escape" && q.value) set("q", ""); });
    const wide = () => { if (getComputedStyle($("#filters summary")).display === "none") $("#filters").open = true; }; wide(); addEventListener("resize", wide);
    $("#legend").innerHTML = legend(); draw(); if (location.hash === "#q") q.focus();
  };
  const glyph = (type, state = "plain", size = 9) => mini({ nodes: [{ id: "a", type }], edges: [] }, { size, pad: Math.ceil(size * .8), lane: size * .5, run: state === "plain" ? undefined : { node: { a: state }, edge: [] } });
  const legend = () => Object.entries(KIND).map(([k, t]) => `<li>${glyph(k)}${t}</li>`).join("");

  /* ---------- Workspace ---------- */
  const workspace = () => {
    const DEMO = "debug-reproduction", w = byId[decodeURIComponent(location.hash.slice(1))] ?? byId[DEMO], demo = w.id === DEMO, ws = W.workspace, p = plan(w), names = optionsOf(w);
    addEventListener("hashchange", () => { const id = location.hash.slice(1); if (byId[id] && id !== w.id) location.reload(); });
    const full = Object.fromEntries((demo ? ws.workflow.nodes : w.nodes).map(n => [n.id, n])), startId = p.pre[0].id, endId = p.order.at(-1).id;
    const s = demo ? structuredClone(KIT.sample) : { active: startId, done: [], choices: {} }; let view = s.active, checks = {};
    const step = KIT.query.get("step"); if (full[step]) view = step;                      // opens a step for reading, also from outside
    document.title = `${w.title} | Watlas`; $("h1").textContent = w.title;
    $("#place").innerHTML = `<a href="explore.html">Khám phá</a><a href="explore.html?domain=${w.domain}">${w.domainLabel}</a><span><b>${w.minutes}</b> phút</span><span>${w.difficultyLabel}</span>`;

    const run = () => KIT.run(w, s), nameOf = id => full[id].label, chosen = () => p.choice && s.choices[p.choice.id];
    /** The way through: the chosen branch; before the choice the branch being read, otherwise the longest one. */
    const route = () => { const b = p.branches.find(b => chosen() ? b.option === chosen() : b.nodes.includes(view)) ?? [...p.branches].sort((a, b) => b.nodes.length - a.nodes.length || p.row[a.merge] - p.row[b.merge])[0];
      return [...p.pre.map(n => n.id), ...(b?.nodes ?? []), ...p.post.map(n => n.id).filter(id => !b || p.row[id] >= p.row[b.merge])]; };
    const steps = () => route().filter(id => id !== startId && id !== endId), total = () => chosen() ? `${steps().length}` : stepText(w);
    const after = id => { const r = route(); return r[r.indexOf(id) + 1]; };
    const list = id => [...(full[id].checklist ?? []), ...(full[id].type === "checkpoint" ? [{ id: "confirm", label: "Đã kiểm tra kết quả theo hướng dẫn", required: true }] : [])];
    const missing = id => list(id).filter(c => c.required && !checks[`${id}.${c.id}`]).length;

    /** After every change of step the heading of that step has the focus and is in view, below anything that sticks to the top. */
    const show = (id, focus = true) => { view = id; draw(); if (!focus) return; const h = $("#step-title"), top = $("#phone-map").offsetParent ? $("#phone-map").offsetHeight : 0; h.focus({ preventScroll: true }); const r = h.getBoundingClientRect(); if (r.top < top + 8 || r.bottom > innerHeight - 100) $(".step").scrollIntoView(); };
    const complete = () => { if (view !== s.active || missing(view) || full[view].type === "decision") return; if (!s.done.includes(view)) s.done.push(view); s.active = after(view); show(s.active); };
    const choose = o => { const past = s.done.includes(view); if (past && s.choices[view] === o) return show(view);
      if (past) { const later = route().slice(route().indexOf(view) + 1), lost = later.filter(i => s.done.includes(i)).length; if (!confirm(`Đổi sang “${names[o]}”? ${lost ? `${lost} bước đã hoàn thành` : "Phần đã đánh dấu"} sau lựa chọn này sẽ bị xóa.`)) return; s.done = s.done.filter(i => !later.includes(i)); for (const k in checks) if (later.includes(k.split(".")[0])) delete checks[k]; }
      s.choices[view] = o; if (!past) s.done.push(view); s.active = after(view); show(s.active); };
    const move = d => { const r = route(), i = r.indexOf(view), t = i < 0 ? (d < 0 ? p.choice.id : s.active) : r[i + d]; if (t) show(t); };
    const toCheck = () => { $("#check").scrollIntoView({ block: "center" }); ($("#check input:not(:checked)") ?? $("#check button"))?.focus({ preventScroll: true }); };

    const draw = () => {
      const r = run(), st = steps(), n = full[view], state = r.node[view], here = view === s.active, pos = state === "skipped" ? -1 : st.indexOf(view), done = st.filter(i => s.done.includes(i)).length, ro = route(), i = ro.indexOf(view), before = i < 0 ? p.choice.id : ro[i - 1], next = ro[i + 1] && i >= 0 ? ro[i + 1] : undefined, left = missing(view), last = n.type === "end";
      $("#bar").innerHTML = st.map(id => `<i class="${r.node[id]}"></i>`).join(""); $("#bar").setAttribute("aria-valuemax", st.length); $("#bar").setAttribute("aria-valuenow", done); $("#bar").setAttribute("aria-valuetext", `${done}/${total()} bước`);
      $(".amount").innerHTML = `<b>${done}/${total()}</b> bước đã xong`;
      if ($(".map").offsetParent) schematic($("#map"), w, { run: r, view, pick: show, max: 432, box: 52, gap: 26 });
      $("#strip-now").innerHTML = s.active === endId ? "Hoàn thành" : s.active === startId ? `<b>${total()}</b> bước` : `Bước <b>${st.indexOf(s.active) + 1}</b>/<b>${total()}</b>`;
      if ($("#phone-map").offsetParent) { const sum = $("#phone-map summary"), cs = getComputedStyle(sum), free = sum.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - $("#strip-now").offsetWidth - $(".icon", sum).getBoundingClientRect().width - 40, pitch = Math.min(42, Math.floor(free / (p.rows - 1))), size = Math.min(12, Math.floor(pitch * .3) * 2);
        $("#strip").hidden = pitch < 12; if (pitch >= 12) $("#strip").innerHTML = mini(w, { run: r, view, pitch, size, lane: 14, pad: 12 });
        $("#rail").innerHTML = `<ol>${p.order.map(x => { const b = p.branches.find(b => b.nodes[0] === x.id); return `<li><button type="button" data-go="${x.id}"${x.id === view ? ' aria-current="true"' : ""} class="${r.node[x.id]}">${esc(x.label)}<small>${b ? `${esc(names[b.option])} · ` : ""}${KIND[x.type]}, ${STATE[r.node[x.id]]}</small></button></li>`; }).join("")}</ol>`; drawRail();
        $$("[data-go]").forEach(b => b.onclick = () => { $("#phone-map").open = false; show(b.dataset.go); }); }

      const note = n.type === "start" || here ? "" : state === "done" ? (n.type === "decision" ? "Bạn có thể đổi lựa chọn trước đây; tiến độ sau lựa chọn có thể bị xóa." : "Bước này đã hoàn thành; nội dung và checklist chỉ để xem lại.") : state === "skipped" ? "Bước này nằm trên nhánh bạn không chọn. Chỉ xem hướng dẫn; tiến độ không thay đổi." : "Chỉ xem hướng dẫn; tiến độ không thay đổi.";
      $("#step-head").innerHTML = `<p class="where ${state}">${pos >= 0 ? `<b>${pos + 1}</b>` : glyph(n.type, state, 16)}<span>${pos >= 0 ? `Bước ${pos + 1}/${total()} · ` : ""}${KIND[n.type]}</span>${here ? "" : `<button type="button" class="text" id="return">Về bước đang làm</button>`}</p><h2 id="step-title" tabindex="-1">${esc(last && here ? "Hoàn thành workflow" : n.label)}</h2>${note ? `<p class="preview"><strong>Đang xem trước.</strong> ${note}</p>` : ""}`;
      const c = $("#step-body"), only = `<p>Bản mẫu này chỉ có nội dung của workflow <a href="workspace.html#${DEMO}">${esc(byId[DEMO].title)}</a>; ở đây bạn xem được sơ đồ, tên bước và các lựa chọn.</p>`;
      c.innerHTML = n.type === "start" ? `<p>${esc(w.summary)}</p><p>Chọn một bước trên sơ đồ để đọc trước hướng dẫn, hoặc bắt đầu để làm từng bước.</p>` : last ? `<p>${here ? `Bạn đã xong ${done} bước. Tiến độ vẫn được giữ trên trình duyệt này để bạn xem lại.` : "Quy trình kết thúc ở đây khi mọi bước trên nhánh bạn chọn đã xong."}</p>${demo ? `<h3>Kiểm tra bạn đã có</h3><ul>${ws.outputs.map(o => `<li>${esc(o)}</li>`).join("")}</ul>` : ""}` : demo ? KIT.blocks(KIT.content(view)) : only;
      $$(".note", c).forEach(a => $(".note-title", a).insertAdjacentHTML("afterbegin", icon({ Tip: "tip", Warning: "warning", ExpectedOutput: "output", PromptBlock: "prompt" }[a.dataset.kind])));
      $$(".code", c).forEach(f => { f.insertAdjacentHTML("afterbegin", `<figcaption><span>${{ js: "JavaScript", sh: "Shell", text: "Văn bản" }[f.dataset.lang] ?? f.dataset.lang}</span><button type="button" class="text">${icon("copy")}<span>Sao chép</span></button></figcaption>`); const pre = $("pre", f); pre.tabIndex = 0; pre.setAttribute("role", "region"); pre.setAttribute("aria-label", "Đoạn mã"); $("button", f).onclick = e => copyText(e.currentTarget, pre.textContent); });

      const all = list(view), past = state === "done", closed = !here && !past;
      $("#check").innerHTML = n.type === "decision" ? `<h2>Chọn nhánh</h2><p class="effect">${past ? "Đổi nhánh sẽ xóa tiến độ của các bước phía sau." : `Chọn một nhánh là <strong>hoàn thành luôn bước này</strong> và mở bước tiếp theo.${closed ? " Bạn chọn được khi làm đến bước này." : " Bạn vẫn đổi lại được."}`}</p><div class="branches">${p.branches.map(b => { const on = s.choices[view] === b.option; return `<button type="button" data-option="${b.option}" aria-pressed="${on}"${closed ? " disabled" : ""}>${on ? icon("check") : `<i></i>`}<span><strong>${esc(names[b.option])}</strong><small>${on ? "Đã chọn. Bước tiếp" : past ? "Đổi và mở" : "Hoàn thành và mở"}: ${esc(nameOf(b.nodes[0] ?? b.merge))}</small></span></button>`; }).join("")}</div>`
        : n.type === "start" ? `<h2>Bắt đầu</h2><p>Khi bắt đầu, workflow sẽ mở bước đầu tiên.</p>${here ? `<button type="button" class="btn primary" id="complete">Bắt đầu workflow${icon("next")}</button>` : ""}`
        : last ? `<h2>Kết quả</h2><p>${here ? "Đã hoàn thành." : "Chưa đến bước này."}</p>${here ? `<a class="btn primary" href="explore.html">Khám phá workflow khác${icon("next")}</a>` : ""}`
        : `<h2>Checklist</h2>${all.length ? `<ul class="checks">${all.map(x => `<li><label><input type="checkbox" data-check="${view}.${x.id}"${checks[`${view}.${x.id}`] || past ? " checked" : ""}${here ? "" : " disabled"}><span>${esc(x.label)}${x.required ? `<small>Bắt buộc</small>` : ""}</span></label></li>`).join("")}</ul>` : `<p>Bản mẫu không có checklist cho bước này.</p>`}${here ? `<button type="button" class="btn primary" id="complete" aria-disabled="${left > 0}" aria-describedby="gate">Hoàn thành bước này${left ? "" : icon("next")}</button>` : ""}`;
      const say = here && all.length ? (left ? `Còn ${left} mục bắt buộc trong checklist.` : "Đã đủ điều kiện để hoàn thành bước này.") : ""; if ($("#gate").textContent !== say) $("#gate").textContent = say;   // one live region that is never rebuilt
      $$("[data-option]").forEach(b => b.onclick = () => choose(b.dataset.option)); if ($("#complete")) $("#complete").onclick = () => left ? toCheck() : complete(); if ($("#return")) $("#return").onclick = () => show(s.active);
      $$("[data-check]").forEach(b => b.onchange = () => { checks[b.dataset.check] = b.checked; const key = b.dataset.check; draw(); $(`[data-check="${key}"]`).focus({ preventScroll: true }); });
      const way = (id, prev) => id ? `<button type="button" data-way="${id}" class="way">${prev ? icon("prev") : ""}<span><small>${prev ? "Bước trước" : "Bước sau"}</small>${esc(nameOf(id))}</span>${prev ? "" : icon("next")}</button>` : `<span></span>`;
      $("#ways").innerHTML = way(before, true) + way(next, false); $$("[data-way]").forEach(b => b.onclick = () => show(b.dataset.way));
      const dock = $("#dock"), ready = here && !left && n.type !== "decision" && !last; dock.innerHTML = `<button type="button" class="btn" aria-label="Bước trước"${before ? "" : " disabled"}>${icon("prev")}</button><button type="button" class="btn ${ready ? "primary" : ""}">${!here ? "Về bước đang làm" : n.type === "decision" ? "Đến phần chọn nhánh" : last ? "Đến kết quả" : left ? `Đến checklist, còn ${left} mục` : n.type === "start" ? "Bắt đầu workflow" : "Hoàn thành bước này"}</button><button type="button" class="btn" aria-label="Bước sau"${next ? "" : " disabled"}>${icon("next")}</button>`;
      dock.children[0].onclick = () => show(before); dock.children[1].onclick = !here ? () => show(s.active) : ready ? complete : toCheck; dock.children[2].onclick = () => show(next);
    };
    /** The drawing beside the phone list is made for the measured middle of each row, so rows may be of any height. */
    const drawRail = () => { if (!$("#phone-map").open) return; $("#rail .mini")?.remove(); const stops = $$("#rail li").map(li => Math.round(li.offsetTop + li.offsetHeight / 2)); $("#rail").insertAdjacentHTML("afterbegin", mini(w, { list: true, run: run(), view, vertical: true, stops, size: 12, lane: 18, pad: 28 })); };
    $("#phone-map").addEventListener("toggle", drawRail);
    document.addEventListener("keydown", e => {
      if (!shortcuts || typing(e) || e.shiftKey || e.repeat) return; const k = e.key.toLowerCase();
      if (k === "j") move(1); else if (k === "k") move(-1); else if (k === "x" && view === s.active) { const b = $$("[data-check]").find(b => b === document.activeElement) ?? $$("[data-check]").find(b => !b.checked) ?? $$("[data-check]").at(-1); b?.click(); } else return; e.preventDefault();
    });
    $("#save").onclick = e => { const b = e.currentTarget, on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); b.innerHTML = `${icon(on ? "saved" : "save")}<span>${on ? "Đã lưu" : "Lưu workflow"}</span>`; };
    $("#copy").onclick = e => copyText(e.currentTarget, location.href);
    $("#reset").onclick = () => { if (confirm("Xóa tiến độ đã lưu của workflow này và bắt đầu lại từ đầu? Không thể hoàn tác.")) { Object.assign(s, { active: startId, done: [], choices: {} }); checks = {}; show(startId); } };
    $$("[data-demo]").forEach(x => x.hidden = !demo); if (demo) { $("#outputs").innerHTML = ws.outputs.map(o => `<li>${esc(o)}</li>`).join(""); $("#needs").innerHTML = ws.prerequisites.map(o => `<li>${esc(o)}</li>`).join(""); }
    const near = demo ? ws.relatedIds.map(id => byId[id]) : [...W.workflows.filter(x => x.topic === w.topic), ...W.workflows.filter(x => x.domain === w.domain && x.topic !== w.topic)].filter(x => x !== w).slice(0, 4);
    $("#near").textContent = demo ? "Workflow liên quan" : `Workflow khác về ${w.domainLabel}`; $("#related").innerHTML = near.map(x => `<tr>${cells(x)}</tr>`).join("");
    draw(); document.fonts.ready.then(draw); let width = innerWidth; addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; draw(); } });
  };

  /* ---------- Board ---------- */
  const board = () => {
    const css = (e, v) => getComputedStyle(e).getPropertyValue(v).trim();
    /* Type under measurement: the lines are read from the font, not drawn by eye. */
    const cv = document.createElement("canvas").getContext("2d"), measure = () => {
      cv.font = '600 210px "IBM Plex Sans"'; const up = s => Math.round(cv.measureText(s).actualBoundingBoxAscent), down = Math.round(cv.measureText("ụ").actualBoundingBoxDescent), base = 300;
      const rows = [[up("Ế"), "dấu trên chữ hoa"], [up("H"), "chữ hoa"], [up("x"), "chữ thường"], [0, "đường chân chữ"], [-down, "dấu nặng"]];
      $("#type").innerHTML = rows.map(([y, t]) => `<path d="M0 ${base - y + .5}H600"/><text class="m" x="600" y="${base - y - 6}" text-anchor="end" dx="-16">${t} ${y}</text>`).join("") + `<text x="24" y="${base}">Việt</text>`; };
    measure(); document.fonts.load('600 210px "IBM Plex Sans"', "Việt").then(measure);
    const all = [...W.workflows].sort((a, b) => stepsOf(a) - stepsOf(b) || plan(a).row[a.nodes.find(n => n.type === "decision")?.id] - plan(b).row[b.nodes.find(n => n.type === "decision")?.id]);
    $("#all").innerHTML = all.map(w => `<span class="${w.id === "debug-reproduction" ? "pick" : ""}">${mini(w, { pitch: 13, lane: 7, size: 6, pad: 5 })}</span>`).join("");
    const seen = {}; $("#plot").innerHTML = `<path d="M40.5 20V220.5H460"/>${[30, 60, 90, 120].map(m => `<path d="M${40.5 + m * 3.3} 220v5"/><text x="${40 + m * 3.3}" y="240" text-anchor="middle">${m}</text>`).join("")}${[2, 4, 6, 8].map(n => `<path d="M35 ${220.5 - n * 21}h5"/><text x="28" y="${225 - n * 21}" text-anchor="end">${n}</text>`).join("")}` + W.workflows.map(w => { const k = w.minutes + "." + stepsOf(w), i = seen[k] = (seen[k] ?? -1) + 1; return `<rect x="${38 + w.minutes * 3.3 + (i % 3) * 5}" y="${218 - stepsOf(w) * 21 - Math.floor(i / 3) * 5}" width="4" height="4"/>`; }).join("");
    const lum = h => { const v = h.length === 4 ? [...h.slice(1)].map(x => x + x) : h.slice(1).match(/../g); return v.map(x => parseInt(x, 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((t, x, i) => t + x * [.2126, .7152, .0722][i], 0); }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return ((x + .05) / (y + .05)).toFixed(1).replace(".", ",") + "\u00a0:\u00a01"; };
    const ROLE = [["--ground", "Nền", "Mọi trang, mọi khung"], ["--ink", "Mực", "Chữ, nút chính, đường đã đi, bước đã xong"], ["--signal", "Tín hiệu", "Nền cho nơi bạn đang ở: bước, hàng, bộ lọc"], ["--sunk", "Nền phụ", "Đoạn mã, trạng thái rê chuột"], ["--mute", "Mực phụ", "Chữ phụ, đường chưa đi"], ["--edge", "Nét điều khiển", "Viền phím, bước bị bỏ qua"], ["--line", "Nét chia", "Chỉ chia cột và hàng"]];
    $$("[data-palette]").forEach(el => { const g = css(el, "--ground"); el.innerHTML = `<h3>${el.dataset.theme === "dark" ? "Tối" : "Sáng"}</h3><ul class="b-pal">` + ROLE.map(([v, n, d], i) => { const h = css(el, v), sig = v === "--signal"; return `<li class="${i < 3 ? "big" : ""}"><i data-fill="${v}"></i><b>${h.toUpperCase()}</b><span><strong>${n}</strong><small>${d}${v === "--ground" ? "" : `. ${sig ? "Mực trên tín hiệu " + ratio(h, css(el, "--on-signal")) : ratio(h, g)}`}</small></span></li>`; }).join("") + "</ul>"; $$("[data-fill]", el).forEach(i => i.style.background = `var(${i.dataset.fill})`); });
    $("#rows").innerHTML = ["ai-model-evaluation", "debug-reproduction", "technical-tutorial"].map(id => byId[id]).map((w, i) => `<tr class="${i === 1 ? "now" : ""}">${cells(w)}</tr>`).join("");
    $("#matrix").innerHTML = Object.entries(KIND).map(([t, n]) => `<tr><th scope="row">${n}</th>${Object.keys(STATE).map(s => `<td>${glyph(t, s, 26)}</td>`).join("")}</tr>`).join("");
    $("#wires").innerHTML = [["taken", "Đã đi"], ["open", "Chưa đi"], ["skipped", "Bỏ qua"]].map(([s, t]) => `<li><svg width="120" height="24" viewBox="0 0 120 24" aria-hidden="true"><path class="wire ${s}" d="M0 6.5H50.5V17.5H112"/><path class="head ${s}" d="M112 14v7l6-3.5z"/></svg>${t}</li>`).join("") + `<li><svg width="120" height="40" viewBox="0 0 120 40" aria-hidden="true"><path class="wire open" d="M0 8.5H60.5V32M120 8.5H60.5"/><circle class="join" cx="60.5" cy="8.5" r="3"/></svg>Điểm nối khi hai nhánh gặp lại</li><li><svg width="120" height="44" viewBox="0 0 120 44" aria-hidden="true"><g class="node open"><path class="aim" d="M36 14V5h9M75 5h9v9M84 30v9h-9M45 39h-9v-9"/></g></svg>Dấu góc: bước bạn đang đọc</li>`;
    schematic($("#run"), byId["debug-reproduction"], { run: KIT.run(byId["debug-reproduction"], KIT.sample), view: "isolate", max: 432, box: 52 }); schematic($("#run4"), byId["article-performance-review"], { max: 432 });
    const used = { search: "Tìm kiếm", save: "Lưu", link: "Liên kết", copy: "Sao chép", reset: "Đặt lại", theme: "Giao diện", map: "Sơ đồ", filter: "Bộ lọc", check: "Đã xong", next: "Bước sau", output: "Kết quả", prompt: "Prompt", warning: "Lưu ý", tip: "Gợi ý", clock: "Thời lượng", keys: "Phím tắt" };
    $("#icons").innerHTML = Object.entries(used).map(([k, t]) => `<li>${icon(k)}${t}</li>`).join("");
    /* Two pictures made from data alone: a path drawn to scale and a workflow with its branch. */
    const path = W.collections.find(c => c.id === "path-new-developer"), mins = path.workflowIds.map(i => byId[i].minutes), sum = mins.reduce((a, b) => a + b), k = 1088 / sum; let x = 56;
    $("#cover").innerHTML = `<rect class="g" width="1200" height="630"/><text x="56" y="112" font-size="60">Developer mới</text><text x="56" y="186" font-size="60">nhận dự án</text><text class="d" x="1144" y="100" text-anchor="end">${path.workflowIds.length} workflow</text><text class="d" x="1144" y="130" text-anchor="end">${hours(sum)}</text>` + mins.map((m, i) => { const y = 250 + i * 44, w = m * k, s = `<g class="node ${i ? "plain" : "active"}"><rect x="${x}" y="${y}" width="${w}" height="44"/></g><text class="d" x="${x + 12}" y="${y + 29}" ${i ? "" : 'data-on'}>${m}</text><path class="wire plain" d="M${x + .5} ${y + 44}V590"/>`; x += w; return s; }).join("") + `<path class="wire taken" d="M56 590H1144"/>`;
    const w = byId["debug-reproduction"]; $("#social").innerHTML = `<rect class="g" width="1200" height="630"/><text x="56" y="116" font-size="60">Tái hiện và khoanh</text><text x="56" y="190" font-size="60">vùng lỗi phần mềm</text><text x="56" y="574" font-size="34">watlas</text><text class="d" x="1144" y="572" text-anchor="end">${w.minutes} phút, ${stepsOf(w)} bước</text><g id="big">${mini(w, { pitch: 150, lane: 62, size: 60, pad: 75, run: { node: { reproducible: "active" }, edge: w.edges.map(() => ({ state: "plain" })) } })}</g>`;
    const inner = $("#big svg"); inner.setAttribute("x", 0); inner.setAttribute("y", 262); inner.setAttribute("width", 1200); inner.setAttribute("height", 220);
  };

  $$("[data-icon]").forEach(e => e.outerHTML = icon(e.dataset.icon)); $$("[data-sign]").forEach(e => e.outerHTML = sign(e.dataset.sign)); 
  ({ home, explore, workspace, board })[page]?.();
})();
