// Makes lockups/*.svg and index.html from the hand-drawn marks/*.svg. Run: node docs/design/art-direction/prototypes/logo/build.mjs
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { outline } from "./outline.mjs";
const here = new URL("./", import.meta.url), n = value => +value.toFixed(2);
const path = name => readFileSync(new URL(`marks/${name}.svg`, here), "utf8").match(/<path .*\/>/)[0];

// ink = the drawn box in the 24-unit grid; size and base place the word beside it, in the same units.
const marks = [
  { id: "plate", name: "Tờ bản đồ", ink: [3, 1, 21, 23], word: ["watlas", "newsreader-latin-wght-normal.woff2", { weight: 560, track: -6 }], size: 25.5, base: 18, gap: 5.6,
    idea: "Một tờ atlas đứng, chữ W là phần giấy trống. W cắt suốt từ mép trên xuống mép dưới và chia tờ giấy thành năm mảnh, như đường đi chia một vùng đất.",
    why: "Nét xuống dày, nét lên mảnh, theo cấu trúc chữ in cổ điển nên hợp với Newsreader. Đây là hình có mặt đậm nhất trong năm hướng.",
    weak: "Nói về sách và bản đồ, không nói về nhánh hay checklist. Ở 16 px phải dùng bản vẽ riêng vì nét mảnh biến mất.",
    font: "Newsreader", weight: 560, colors: ["#fafbf8", "#12463a", "#4e5d57"], tab: "#12463a",
    guides: "M8.05 23 12 1 15.95 23M4.1 1 8.05 23M15.95 23 19.9 1M3 12.3H21", notes: [["nét đậm 2,7", 24.8, 5], ["nét mảnh 1,15", 24.8, 8], ["tờ 18 × 22", 24.8, 23]] },
  { id: "detour", name: "Hai ngả", ink: [.8, 4, 23.2, 20], word: ["watlas", "overpass-latin-wght-normal.woff2", { weight: 780, track: -8 }], size: 23, base: 20, gap: 5.6,
    idea: "Một tuyến đường đi xuống, tách làm hai rồi nhập lại: đi thẳng ở đáy, hoặc vòng qua đỉnh giữa. Đường vòng khép lại thành chữ A nằm trong chữ W, hai chữ đầu của Watlas.",
    why: "Đúng với dữ liệu: 99 trong 100 workflow có một điểm quyết định, rồi các nhánh gặp lại ở một đích. Khối đặc, đầu nét cắt ngang, đọc được khi chỉ có một màu.",
    weak: "Người xem lần đầu có thể chỉ thấy W có một tam giác; câu chuyện hai ngả cần được kể. Dạng W lồng A có thể đã có nơi khác dùng.",
    font: "Overpass", weight: 800, colors: ["#edf1f0", "#16222e", "#4b5863"], tab: "#16222e",
    guides: "M2.6 4 6.8 18.6H17.2L21.4 4M8.7 18.6 12 8 15.3 18.6", notes: [["vào", -2.6, 4.8], ["ra", 24.8, 4.8], ["ngả vòng", 24.8, 11], ["ngả thẳng 2,8", 24.8, 19.4]] },
  { id: "stem", name: "Bước hiện tại", ink: [3, 4.5, 21, 19.5], word: ["watlas", "ibm-plex-sans-latin-600-normal.woff2", { track: -10 }], size: 21.5, base: 19.5, gap: 5.6,
    idea: "Chữ w vuông góc như một sơ đồ rẽ nhánh. Thanh giữa đứng rời: đó là bước đang làm, cũng giống con trỏ trong trình soạn thảo.",
    why: "Mọi cạnh nằm trên bội số của 3, nên ở 16 px các cạnh thẳng rơi đúng vào điểm ảnh mà không cần bản vẽ riêng. Trên nền đen, thanh giữa nhận màu vàng đánh dấu.",
    weak: "Gần với chữ Ш của bảng chữ Kirin, và có người sẽ đọc là chữ u có thanh ở giữa. Màu vàng không dùng được trên nền trắng: ở đó cả hình phải đen.",
    font: "IBM Plex Sans", weight: 600, colors: ["#111", "#fff", "#c3c6c9"], stem: "#ffdd1f", tab: "#111",
    guides: "M3 4.5V19.5M6 4.5V19.5M10.5 4.5V19.5M13.5 4.5V19.5M18 4.5V19.5M21 4.5V19.5M3 4.5H21M3 15H21M3 16.5H21M3 19.5H21", notes: [["nét 3 = 2 px ở cỡ 16", 24.8, 9], ["khe 1,5 = 1 px", 24.8, 16.2]] },
  { id: "fold", name: "Bản đồ gấp", ink: [2, 3, 22, 21], word: ["watlas", "be-vietnam-pro-latin-600-normal.woff2", { track: -14 }], size: 23, base: 18.6, gap: 5.6,
    idea: "Một dải giấy gấp bốn, dựng đứng và nhìn từ trên xuống. Mép giấy vẽ ra chữ W; hai mặt khuất đặc, hai mặt sáng để trống.",
    why: "Có chiều sâu mà không cần bóng hay chuyển màu, và gợi ngay đến bản đồ giấy.",
    weak: "Gần nhất với một biểu tượng chung: nhiều bộ icon có bản đồ gấp ba. Hai mặt giấy trống hẹp, dễ bết ở cỡ nhỏ và khi in.",
    font: "Be Vietnam Pro", weight: 600, colors: ["#e6eff1", "#0c4654", "#3f5f68"], tab: "#0c4654",
    guides: "M2 1V23M7 1V23M12 1V23M17 1V23M22 1V23M2 3 7 9.5 12 3 17 9.5 22 3M2 14.5 7 21 12 14.5 17 21 22 14.5", notes: [["mặt giấy 5", 24.8, 2.6], ["cao 11,5", 24.8, 9.6], ["viền 1,4", 24.8, 15.4]] },
  { id: "tick", name: "Chữ có dấu kiểm", ink: [1.2, 4.5, 22.3, 20], word: ["atlas", "be-vietnam-pro-latin-600-normal.woff2", { track: -14 }], size: 19.8, base: 20, gap: -1.7,
    idea: "Hướng thuần chữ: chỉ chữ w được vẽ lại. Cánh cuối vươn lên bằng chiều cao của t và l, thành một dấu kiểm. Từ này tự kể phần kết của mọi bước: đã kiểm tra.",
    why: "Tên và biểu tượng là một, nên không cần khoảng cách giữa hình và chữ. Từ nhìn sống động nhất khi đứng một mình.",
    weak: "Dấu kiểm là hình quen của rất nhiều ứng dụng ghi việc. Tách khỏi từ, chữ w này nói “xong việc” chứ không nói “đường đi”.",
    font: "Be Vietnam Pro", weight: 600, colors: ["#e4eee0", "#1c2a1e", "#4c5b4d"], tab: "#1c2a1e",
    guides: "M0 9.5H24M0 4.5H24M0 20H24M10.1 9.5 15 19.6 20.7 4.5", notes: [["cao chữ t, l", 25, 4.9], ["cao chữ x", 25, 9.9], ["chân chữ", 25, 20.4]] },
];
const small = id => id === "stem" ? { v: 24, p: path("stem") } : { v: 16, p: path(`${id}-16`) };
const svg = (inner, size, box = "0 0 24 24", extra = "") => `<svg ${size ? `width="${size}" height="${size}" ` : ""}viewBox="${box}" fill="currentColor" aria-hidden="true"${extra}>${inner}</svg>`;
const tiny = (id, size) => { const { v, p } = small(id); return svg(p, size, `0 0 ${v} ${v}`); };
for (const m of marks) {
  m.p = path(m.id);
  const w = outline(...m.word), scale = m.size / 1000, left = m.ink[2] + m.gap, right = left + w.width * scale;
  m.lock = `${m.p}<path transform="translate(${n(left)} ${m.base}) scale(${n(scale * 1000) / 1000})" d="${w.d}"/>`;
  m.span = [m.ink[0], m.ink[1], right, m.ink[3]]; m.box = `${m.ink[0]} ${Math.min(m.ink[1], 1)} ${n(right - m.ink[0])} 22`;
  mkdirSync(new URL("lockups/", here), { recursive: true });
  writeFileSync(new URL(`lockups/${m.id}.svg`, here), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m.box}" fill="currentColor">${m.lock}</svg>\n`);
}

// The mark in use today is two CSS boxes; its ink is 31.7 px wide and 15.4 px high.
const old = size => { const k = size / 31.7; return `<span class="old" style="width:${size}px;height:${size}px"><span style="transform:translate(${n(.9 * k)}px,${n(size / 2 - 12.7 * k)}px) scale(${n(k * 1000) / 1000})"><i></i><i></i></span></span>`; };

// Real 16 px renders, enlarged on the page.
const browser = await chromium.launch({ channel: "chrome" }), tab = await browser.newPage();
const css = readFileSync(new URL("page.css", here), "utf8");
async function pixels(html) {
  const shots = [];
  for (const [where, ink, paper] of [["light", "#15181c", "#fff"], ["dark", "#eff1f3", "#121518"]]) {
    await tab.setContent(`<style>${css} body{color:${ink};background:${paper};line-height:0}</style>${html}`);
    shots.push(`<img class="on-${where}" alt="" src="data:image/png;base64,${(await tab.screenshot({ clip: { x: 0, y: 0, width: 16, height: 16 } })).toString("base64")}">`);
  }
  return shots.join("");
}
const lock = (m, extra = "") => svg(m.lock, 0, m.box, extra);
const yellow = m => m.stem ? m.lock.replace("M10.5 4.5H13.5V15H10.5Z", "") + `<path fill="${m.stem}" d="M10.5 4.5H13.5V15H10.5Z"/>` : m.lock;
const figures = draw => `<div class="sizes">${[128, 48, 32, 24, 16].map(size => `<figure>${draw(size)}<figcaption>${size}</figcaption></figure>`).join("")}</div>`;
const built = m => `<svg viewBox="-4 -1 43 26" role="img" aria-label="Cách dựng ${m.name}">
<path d="${Array.from({ length: 13 }, (_, i) => `M${i * 2} 0V24M0 ${i * 2}H24`).join("")}" stroke="currentColor" stroke-width=".05" opacity=".45"/>
<g fill="currentColor" opacity=".22">${m.p}</g><path d="${m.guides}" fill="none" stroke="currentColor" stroke-width=".22"/>
<g fill="currentColor" font-size="1.35" font-family="Be Vietnam Pro">${m.notes.map(([text, x, y]) => `<text x="${x}" y="${y}">${text}</text>`).join("")}</g></svg>`;
const space = m => { const [a, b, c, d] = m.span, s = 6; return `<svg viewBox="${n(a - s - .2)} ${n(b - s - .2)} ${n(c - a + 2 * s + .4)} ${n(d - b + 2 * s + .4)}" fill="currentColor" role="img" aria-label="Khoảng trống quanh logo">${m.lock}
<path d="M${n(a - s)} ${n(b - s)}H${n(c + s)}V${n(d + s)}H${n(a - s)}ZM${a} ${b}H${n(c)}V${d}H${a}Z" fill="none" stroke="currentColor" stroke-width=".25" stroke-dasharray="1 .8" opacity=".7"/></svg>`; };
const browserTab = (m, dark) => { const [bar, active, ink, soft] = dark ? ["#1b1d20", "#35383d", "#f0f1f2", "#a9aeb4"] : ["#dcdfe3", "#fff", "#1c1e21", "#555b63"]; const { v, p } = small(m.id);
  return `<svg class="tab" style="max-width:440px" width="440" height="52" viewBox="0 0 440 52" role="img" aria-label="Thẻ trình duyệt, nền ${dark ? "tối" : "sáng"}"><path fill="${bar}" d="M0 0H440V52H0Z"/><path fill="${active}" d="M8 52V16Q8 8 16 8H226Q234 8 234 16V52Z"/>
<svg x="20" y="22" width="16" height="16" viewBox="0 0 ${v} ${v}" fill="${dark ? "#fff" : m.tab}">${p}</svg><g font-family="system-ui, sans-serif" font-size="12.5"><text x="46" y="34.5" fill="${ink}">Watlas – Thư viện workflow</text><text x="250" y="34.5" fill="${soft}">Thẻ mới</text></g><path d="M212 26l8 8m0-8-8 8" stroke="${soft}" stroke-width="1.4"/></svg>`; };
const social = m => { const [paper, ink, soft] = m.colors, big = m.stem ? m.p.replace("M10.5 4.5H13.5V15H10.5Z", "") + `<path fill="${m.stem}" d="M10.5 4.5H13.5V15H10.5Z"/>` : m.p;
  return `<svg class="social" viewBox="0 0 1200 630" role="img" aria-label="Ảnh chia sẻ với ${m.name}"><path fill="${paper}" d="M0 0H1200V630H0Z"/><g fill="${ink}"><svg x="80" y="72" height="64" width="${n(64 * m.box.split(" ")[2] / 22)}" viewBox="${m.box}">${m.stem ? yellow(m) : m.lock}</svg>
<svg x="700" y="105" width="420" height="420" viewBox="0 0 24 24">${big}</svg><g font-family="${m.font}" font-weight="${m.weight}" font-size="104"><text x="76" y="352">Thư viện</text><text x="76" y="470">workflow</text></g></g>
<text x="80" y="550" fill="${soft}" font-family="${m.font}" font-weight="400" font-size="30">Từng bước, điểm quyết định và checklist</text></svg>`; };

let body = "";
for (const [i, m] of marks.entries()) {
  const native = m.id === "stem" ? "" : `<figure>${await pixels(svg(m.p, 16))}<figcaption>Bản đầy đủ thu còn 16</figcaption></figure>`;
  body += `<section id="${m.id}"><div class="lead"><h2>${i + 1}. ${m.name}</h2><div><p>${m.idea}</p><p>${m.why}</p><p><strong>Điểm yếu.</strong> ${m.weak}</p></div></div>
<div class="show"><div class="hero">${svg(m.p, 0, `${m.ink[0]} 0 24 24`)}</div><div class="stack"><div class="lock">${lock(m)}</div>${figures(size => size === 16 ? tiny(m.id, 16) : svg(m.p, size))}</div></div>
<div class="use"><div class="stack"><div class="built"><h3>Cách dựng trên lưới 24</h3>${built(m)}</div><div><h3>Điểm ảnh ở cỡ 16, phóng to 8 lần</h3><div class="pixels">${native}<figure>${await pixels(tiny(m.id, 16))}<figcaption>${m.id === "stem" ? "Bản đầy đủ, không cần vẽ lại" : "Bản vẽ riêng cho 16"}</figcaption></figure></div></div>
<div class="space"><h3>Khoảng trống và cỡ nhỏ nhất</h3>${space(m)}<p class="note" style="margin-top:12px">Chừa một phần tư chiều cao lưới ở mỗi phía. Logo có chữ: hình cao từ 20 px. Hình riêng: từ 24 px${m.id === "stem" ? ", và 16 px với cùng bản vẽ" : "; từ 16 đến 23 px dùng bản vẽ riêng"}.</p></div></div>
<div class="stack"><div><h3>Một màu, đảo màu, có màu</h3><div class="ways"><div class="white">${lock(m)}</div><div class="black">${lock(m)}</div><div style="background:${m.colors[0]};color:${m.colors[1]}">${svg(yellow(m), 0, m.box)}</div></div></div>
<div><h3>Trên thẻ trình duyệt</h3><div class="stack" style="gap:12px">${browserTab(m, false)}${browserTab(m, true)}</div></div><div><h3>Trong ảnh chia sẻ</h3>${social(m)}</div></div></div></section>`;
}
const oldLock = `<div class="oldlock"><span class="blue" style="display:flex;transform:translateY(-3px)"><i class="o"></i><i class="o"></i></span>watlas</div>`;
const fits = [["plate", "A. Editorial Atlas", "Tương phản dày và mảnh của Newsreader nằm sẵn trong hình. Tờ giấy xanh đậm làm con dấu của một ấn phẩm."],
  ["stem", "B. Technical Minimalism", "Góc vuông và nét đều theo IBM Plex Sans. Thanh giữa là chỗ duy nhất nhận màu vàng, và chỉ trên nền đen."],
  ["detour", "C. Interactive Cartography", "Hình được vẽ bằng chính ngôn ngữ của bản đồ tuyến: nét dày, tách ra, nhập lại. Đây cũng là đề xuất chung."]];
const row = (label, draw) => `<tr><th scope="row">${label}</th><td>${draw.now}</td>${marks.map(m => `<td>${draw.each(m)}</td>`).join("")}</tr>`;
const html = `<!doctype html><html lang="vi" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Năm hướng logo Watlas</title>
<link rel="icon" href="marks/detour-16.svg"><link rel="stylesheet" href="../shared/fonts.css"><link rel="stylesheet" href="page.css">
<script>document.documentElement.dataset.theme = new URLSearchParams(location.search).get("theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");</script></head>
<body><header class="top"><a href="#phu-hop">Đến phần đề xuất</a><button type="button" id="theme">Đổi sáng/tối</button></header><main>
<h1>Năm hướng cho logo Watlas</h1><p>Tất cả được vẽ trên cùng lưới 24 đơn vị và xem trong cùng điều kiện. Hình đầu tiên là logo đang dùng, để so sánh. Tên Watlas giữ nguyên.</p>
<nav class="wall" aria-label="Các hướng logo"><a class="now" href="#hien-tai"><b class="big blue">${old(112)}</b><b class="blue">${old(16)}</b><span>Đang dùng</span></a>${marks.map((m, i) => `<a href="#${m.id}">${svg(m.p, 112)}${tiny(m.id, 16)}<span>${i + 1}. ${m.name}</span></a>`).join("")}</nav>
${body}
<section id="hien-tai"><div class="lead"><h2>Logo đang dùng</h2><div><p>Hai góc nhọn vẽ bằng CSS đặt cạnh nhau. Hình rộng gấp đôi chiều cao nên trong ô vuông 16 px chỉ còn cao 8 px, nét 1,5 px. Chỗ hai góc gặp nhau có một khe nhỏ.</p><p>Hình này không có tệp riêng và chưa được dùng làm favicon. Nó đọc ra W, nhưng không nói gì về đường đi, nhánh hay atlas.</p></div></div>
<div class="show"><div class="hero blue">${old(300)}</div><div class="stack"><div class="lock">${oldLock}</div><div class="blue">${figures(old)}</div><div class="pixels"><figure>${await pixels(old(16))}<figcaption>Cỡ 16, phóng to 8 lần</figcaption></figure></div></div></div></section>
<section id="thu"><h2>Cùng một phép thử</h2><p class="note" style="margin:8px 0 24px">Làm mờ mô phỏng nhìn lướt hoặc nhìn từ xa. Hình tốt vẫn phân biệt được với các hình bên cạnh.</p><div class="scroll" tabindex="0" role="region" aria-label="Bảng thử"><table style="min-width:900px"><thead><tr><th scope="col">Phép thử</th><th scope="col">Đang dùng</th>${marks.map(m => `<th scope="col">${m.name}</th>`).join("")}</tr></thead><tbody>
${row("Làm mờ 4 px", { now: `<div style="filter:blur(4px)">${old(72)}</div>`, each: m => `<div style="filter:blur(4px)">${svg(m.p, 72)}</div>` })}${row("Làm mờ 7 px", { now: `<div style="filter:blur(7px)">${old(72)}</div>`, each: m => `<div style="filter:blur(7px)">${svg(m.p, 72)}</div>` })}
${row("Một màu, 32 px", { now: old(32), each: m => svg(m.p, 32) })}${row("Một màu, 16 px", { now: old(16), each: m => tiny(m.id, 16) })}</tbody></table></div></section>
<section id="phu-hop"><h2>Hình nào cho hướng nào</h2><div class="fits">${fits.map(([id, title, text]) => { const m = marks.find(item => item.id === id), [paper, ink] = id === "stem" ? ["#fff", "#111"] : m.colors;
  const night = { plate: ["#101a17", "#a9d6c2"], stem: ["#111", "#fff"], detour: ["#101820", "#eef2f4"] }[id];
  return `<div><div style="background:${paper};color:${ink}${id === "stem" ? ";box-shadow:inset 0 0 0 1px #d5d9dd" : ""}">${lock(m)}</div><div style="background:${night[0]};color:${night[1]}">${svg(yellow(m), 0, m.box)}</div><p><strong>${title}: ${m.name}.</strong> ${text}</p></div>`; }).join("")}</div>
<p style="margin-top:40px">Chưa tra cứu nhãn hiệu cho hình nào. Trước khi dùng chính thức cần một lần tra cứu và ý kiến của người có chuyên môn.</p></section>
</main><script>document.getElementById("theme").onclick = () => { const d = document.documentElement.dataset; d.theme = d.theme === "dark" ? "light" : "dark"; };</script></body></html>\n`;
writeFileSync(new URL("index.html", here), html);
await browser.close();
