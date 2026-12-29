/** Side by side: the map of today (A) and the custom map (C). */
import type { Workflow } from "@watlas/contracts";
import { nodeOf, type Session, start } from "@watlas/workflow-core";
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { WorkflowDiagram } from "../../../../packages/diagram/src/index";
import { WorkflowMap } from "./index";
import "./compare.css";
import { generated } from "./graphs";
import { everySession, follow } from "./walk";

declare global { interface Window { WATLAS_MAPS: { vi: Workflow[]; en: Workflow[] }; lab: unknown } }
const real = window.WATLAS_MAPS, made = generated(), query = new URLSearchParams(location.search);
const hard = new Set(["any-100-3", "row-10x3", "most-100-1000"]);

function Compare() {
  const [locale, setLocale] = useState<"vi" | "en">("vi"), [id, setId] = useState(query.get("id") ?? "article-performance-review");
  const [steps, setSteps] = useState(Number(query.get("steps") ?? 0)), [pick, setPick] = useState(Number(query.get("pick") ?? 0));
  const [theme, setTheme] = useState(query.get("theme") ?? "light"), [width, setWidth] = useState(query.get("width") ?? "560"), [phone, setPhone] = useState(query.has("phone"));
  const [seen, setSeen] = useState<string | null>(null), [pressed, setPressed] = useState("");
  const list = real[locale], w = list.find(x => x.id === id) ?? made.find(x => x.id === id) ?? list[0] as Workflow;
  const session = useMemo(() => follow(w, steps, Array(20).fill(pick)), [w, steps, pick]);
  const active = session?.activeNodeId ?? w.entryNode, view = seen && w.nodes.some(n => n.id === seen) ? seen : active;
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.lang = locale; }, [theme, locale]);
  const props = { locale, workflow: w, session, view, overview: phone, onPreview: (x: string) => { setSeen(x); setPressed(nodeOf(w, x).label); } };
  const longest = w.nodes.length + 1, options = Math.max(1, ...w.nodes.map(n => n.options?.length ?? 1)), slow = hard.has(w.id) && !query.has("all");
  const only = query.get("only");
  return <main>
    <h1>So sánh sơ đồ workflow</h1>
    <p>Hai sơ đồ nhận cùng một dữ liệu và cùng một tiến độ. A là bản đang dùng (React Flow và Dagre), C là bản tự viết. Đây là bản thử, chưa có trên website.</p>
    <form onSubmit={e => e.preventDefault()}>
      <label>Workflow<select value={w.id} onChange={e => { setId(e.target.value); setSteps(0); setSeen(null); }}>
        <optgroup label="Có thật">{list.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</optgroup>
        <optgroup label="Tạo để thử">{made.map(x => <option key={x.id} value={x.id}>{x.id} ({x.nodes.length} bước, {x.edges.length} đường)</option>)}</optgroup></select></label>
      <label>Đã đi: {steps ? `${steps - 1} bước` : "chưa bắt đầu"}<input type="range" min="0" max={longest} value={steps} onChange={e => { setSteps(+e.target.value); setSeen(null); }} /></label>
      <label>Chọn nhánh<select value={pick} onChange={e => setPick(+e.target.value)}>{Array.from({ length: options }, (_, k) => <option key={k} value={k}>Nhánh {k + 1}</option>)}</select></label>
      <label>Ngôn ngữ<select value={locale} onChange={e => setLocale(e.target.value as "vi" | "en")}><option value="vi">Tiếng Việt ({real.vi.length})</option><option value="en">English ({real.en.length})</option></select></label>
      <label>Giao diện<select value={theme} onChange={e => setTheme(e.target.value)}><option value="light">Sáng</option><option value="dark">Tối</option></select></label>
      <label>Độ rộng<select value={width} onChange={e => setWidth(e.target.value)}>{["290", "360", "560", "740", "1200"].map(x => <option key={x} value={x}>{x} px</option>)}</select></label>
      <label className="check"><input type="checkbox" checked={phone} onChange={e => setPhone(e.target.checked)} />Chế độ toàn cảnh (điện thoại)</label>
    </form>
    <p role="status">Đang xem: {nodeOf(w, view).label}{pressed && `. Vừa bấm: ${pressed}`}</p>
    <div className="pair" data-width={width}>
      {only !== "C" && <section><h2>A. Đang dùng</h2>{slow ? <p>Không vẽ A với sơ đồ này: Dagre mất quá nhiều thời gian. Số đo có trong RESULTS.md. Thêm ?all vào địa chỉ để vẽ.</p> : <WorkflowDiagram key={`${w.id} ${phone}`} {...props} />}</section>}
      {only !== "A" && <section><h2>C. Tự viết</h2><WorkflowMap key={`${w.id} ${phone}`} {...props} /></section>}
    </div>
  </main>;
}

/** Handles for the scripts: one map alone in the page, drawn and updated on demand. */
let root: Root | undefined;
const maps = { A: WorkflowDiagram, C: WorkflowMap };
const workflowOf = (id: string, locale: "vi" | "en" = "vi") => real[locale].find(x => x.id === id) ?? made.find(x => x.id === id) as Workflow;
window.lab = {
  ids: { vi: real.vi.map(w => w.id), en: real.en.map(w => w.id), made: made.map(w => w.id) }, calls: [] as string[],
  sessions: (id: string, limit?: number) => everySession(workflowOf(id), limit), start: (id: string) => start(workflowOf(id)), follow: (id: string, steps: number, picks?: number[]) => follow(workflowOf(id), steps, picks),
  graph: workflowOf,
  clear() { root?.unmount(); root = undefined; const host = document.getElementById("root") as HTMLElement; host.replaceChildren(); host.className = "lab"; },
  draw(this: { calls: string[] }, map: "A" | "C", id: string, { session = null, view, overview = false, locale = "vi" }: { session?: Session | null; view?: string | null; overview?: boolean; locale?: "vi" | "en" } = {}) {
    const Map = maps[map], w = workflowOf(id, locale); root ??= createRoot(document.getElementById("root") as HTMLElement);
    flushSync(() => root?.render(<Map locale={locale} workflow={w} session={session} view={view ?? session?.activeNodeId ?? w.entryNode} overview={overview} onPreview={x => this.calls.push(x)} />));
  },
};
if (query.has("lab")) document.getElementById("root")?.classList.add("lab");
else { root = createRoot(document.getElementById("root") as HTMLElement); root.render(<StrictMode><Compare /></StrictMode>); }
