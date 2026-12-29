/* Shared helpers of the three prototypes. No design decision lives here. */
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const { workspace } = window.WATLAS;
  const query = new URLSearchParams(location.search);
  const root = document.documentElement;
  root.dataset.theme = query.get("theme") === "dark" || (!query.has("theme") && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";

  /** Reviewed step content (normalized blocks) to HTML. Notes get data-kind, code gets data-lang. */
  const text = { Tip: "Gợi ý", Warning: "Lưu ý", ExpectedOutput: "Kết quả kỳ vọng", PromptBlock: "Prompt" };
  const block = b => {
    const inner = () => b.value !== undefined ? esc(b.value) : (b.children ?? []).map(block).join("");
    switch (b.type) {
      case "text": return esc(b.value);
      case "paragraph": return `<p>${inner()}</p>`;
      case "strong": return `<strong>${inner()}</strong>`;
      case "emphasis": return `<em>${inner()}</em>`;
      case "inlineCode": return `<code>${inner()}</code>`;
      case "code": return `<figure class="code" data-lang="${esc(b.lang ?? "text")}"><pre><code>${esc(b.value)}</code></pre></figure>`;
      case "list": return b.ordered ? `<ol>${inner()}</ol>` : `<ul>${inner()}</ul>`;
      case "listItem": return `<li>${inner()}</li>`;
      case "heading": return `<h3>${inner()}</h3>`;
      case "component": return `<aside class="note" data-kind="${esc(b.name)}"><strong class="note-title">${esc(b.title ?? b.props?.title ?? text[b.name] ?? b.name)}</strong>${inner()}</aside>`;
      case "link": return /^https:/.test(b.url ?? b.href ?? "") ? `<a href="${esc(b.url ?? b.href)}" rel="noreferrer">${inner()}</a>` : inner();
      case "break": return "<br>";
      default: return inner();
    }
  };

  /** Rows and lanes of a graph: row = longest way from the start, lane = 0 for a node alone in its row, else -1, 1 (or -1, 0, 1). */
  const layout = ({ nodes, edges }) => {
    const row = Object.fromEntries(nodes.map(n => [n.id, 0]));
    for (let i = 0; i < nodes.length; i++) for (const e of edges) row[e.target] = Math.max(row[e.target], row[e.source] + 1);
    const rows = [];
    for (const n of nodes) (rows[row[n.id]] ??= []).push(n.id);
    const lane = {};
    for (const ids of rows) ids.forEach((id, i) => { lane[id] = ids.length === 1 ? 0 : ids.length === 2 ? i * 2 - 1 : i - (ids.length - 1) / 2; });
    return { row, lane, rows: rows.length };
  };

  /** What the real engine would report for a run: node states done, active, open, skipped; edges taken, skipped, open. */
  const run = (workflow, { active, done = [], choices = {} }) => {
    const passed = new Set(done), live = new Set(), walk = [workflow.nodes.find(n => n.type === "start").id];
    while (walk.length) {
      const id = walk.pop();
      if (live.has(id)) continue;
      live.add(id);
      for (const e of workflow.edges) if (e.source === id && (!choices[id] || !e.option || e.option === choices[id])) walk.push(e.target);
    }
    const node = Object.fromEntries(workflow.nodes.map(n => [n.id, n.id === active ? "active" : passed.has(n.id) ? "done" : live.has(n.id) ? "open" : "skipped"]));
    const edge = workflow.edges.map(e => ({ ...e, state: !live.has(e.source) || !live.has(e.target) || (choices[e.source] && e.option && e.option !== choices[e.source]) ? "skipped"
      : passed.has(e.source) && (passed.has(e.target) || e.target === active) ? "taken" : "open" }));
    return { node, edge };
  };
  /** The run every prototype shows: two steps done, "Lỗi lặp ổn định" chosen, now at "Thu nhỏ ca tái hiện". */
  const sample = { active: "isolate", done: ["start", "capture", "reproducible"], choices: { reproducible: "stable" } };

  window.KIT = { esc, block, blocks: list => (list ?? []).map(block).join(""), layout, run, sample, query, content: id => workspace.content[id],
    toggleTheme: () => { root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark"; } };
})();
