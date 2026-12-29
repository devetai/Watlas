// Real builds of the site: A today, B today's map loaded when it is about to be seen, C the custom map.
//   node docs/design/diagram-prototype/scripts/size.mjs <empty folder outside the repository> [--only=A,B,C]
// Copies the committed files there, changes only the copy, builds, and measures with the functions of the release check. Delete the folder afterwards with remove-copy.mjs:
// it holds links to the installed packages, and an ordinary delete could follow them.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { here, root } from "./lab.mjs";
const target = process.argv[2] && resolve(process.argv[2]), only = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",") ?? ["A", "B", "C"];
if (!target || target.toLowerCase().startsWith(resolve(root).toLowerCase())) throw new Error("Name a folder outside the repository");
const edit = (file, ...pairs) => { let s = readFileSync(file, "utf8").replaceAll("\r\n", "\n"); for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(`${file} has changed: ${a.slice(0, 60)}`); s = s.replace(a, () => b); } writeFileSync(file, s); };
const link = (from, to) => { mkdirSync(dirname(to), { recursive: true }); symlinkSync(realpathSync(from), to, "junction"); };

function copy(name) {
  const dir = join(target, name); if (existsSync(dir)) return dir;
  for (const f of execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 1e8 }).split("\0").filter(Boolean)) if (!f.startsWith("docs/") || f.endsWith(".md")) { mkdirSync(dirname(join(dir, f)), { recursive: true }); cpSync(join(root, f), join(dir, f)); }
  cpSync(join(root, "generated"), join(dir, "generated"), { recursive: true });
  link(join(root, "node_modules"), join(dir, "node_modules"));
  // Packages of the workspace must lead to the copy, all others to what is installed.
  for (const part of ["apps/web", ...readdirSync(join(root, "packages")).map(p => `packages/${p}`)]) {
    const from = join(root, part, "node_modules"); if (!existsSync(from)) continue;
    for (const entry of readdirSync(from)) { if (entry.startsWith(".")) continue;
      for (const [id, path] of entry.startsWith("@") ? readdirSync(join(from, entry)).map(x => [`${entry}/${x}`, join(from, entry, x)]) : [[entry, join(from, entry)]]) link(entry === "@watlas" ? join(dir, "packages", id.slice(8)) : path, join(dir, part, "node_modules", id)); }
  }
  return dir;
}
const change = {
  A() {},
  B(dir) {
    edit(join(dir, "apps/web/src/components/Workspace.tsx"), [`import { WorkflowDiagram } from "@watlas/diagram";\n`, `import { LazyDiagram as WorkflowDiagram } from "./LazyDiagram";\n`]);
    writeFileSync(join(dir, "apps/web/src/components/LazyDiagram.tsx"), `import { type ComponentProps, lazy, Suspense, useEffect, useRef, useState } from "react";
const Diagram = lazy(() => import("@watlas/diagram").then(({ WorkflowDiagram }) => ({ default: WorkflowDiagram })));
type Props = ComponentProps<typeof Diagram>;
/** The place is kept free, so that nothing moves when the map arrives. */
export function LazyDiagram(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !host.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) setNear(true); }, { rootMargin: "300px" });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [near]);
  const empty = <div className="diagram-waiting" ref={host} />;
  return near ? <Suspense fallback={empty}><Diagram {...props} /></Suspense> : empty;
}
`);
    edit(join(dir, "apps/web/src/components/workspace.css"), [`.workspace dialog .diagram-canvas {`, `.diagram-waiting { min-height: clamp(22rem, 56dvh, 44rem); }\n.workspace dialog .diagram-canvas {`]);
  },
  C(dir) {
    const src = join(dir, "packages/diagram/src"), model = readFileSync(join(src, "model.ts"), "utf8").replaceAll("\r\n", "\n");
    // The split that production needs: model.ts without Dagre. Nothing but the layout is taken out.
    const a = model.indexOf("export function layout("), b = model.indexOf("export function diagramModel(");
    if (a < 0 || b < a) throw new Error("model.ts has changed");
    writeFileSync(join(src, "state.ts"), model.slice(0, a) + model.slice(b)); rmSync(join(src, "model.ts")); rmSync(join(src, "diagram.css"));
    edit(join(src, "state.ts"), [`import dagre from "@dagrejs/dagre";\n`, ""], [`export const dimensions = { width: 230, height: 84 };\n`, ""], [`import type { Workflow } from`, `import type { Workflow, WorkflowNode } from`],
      [`  positions = layout(workflow), text = texts.vi) {`, `  positions: { nodes: { node: WorkflowNode; position: { x: number; y: number } }[]; routes: Map<string, { x: number; y: number }[]> }, text = texts.vi) {`]);
    mkdirSync(join(src, "map")); for (const f of ["index.ts", "layout.ts"]) cpSync(join(here, "src/model", f), join(src, "map", f));
    edit(join(src, "map/index.ts"), [`"../../../../../packages/diagram/src/model"`, `"../state"`]);
    for (const f of ["zoom.ts", "map.css"]) cpSync(join(here, "src", f), join(src, f));
    writeFileSync(join(src, "index.tsx"), readFileSync(join(here, "src/index.tsx"), "utf8").replaceAll(`"./model"`, `"./map"`).replaceAll(`"./model/layout"`, `"./map/layout"`).replace("export function WorkflowMap(", "export function WorkflowDiagram("));
    edit(join(dir, "packages/diagram/package.json"), [`    "@dagrejs/dagre": "3.1.5",\n    "@xyflow/react": "13.1.0",\n`, ""]);
    for (const p of ["@dagrejs/dagre", "@xyflow/react"]) rmdirSync(join(dir, "packages/diagram/node_modules", p));
  },
};
const { evaluateBudgets, measureArtifact, moduleImports, pageAssets, readArtifact, tierFor } = await import(new URL("scripts/quality/scale-budgets.mjs", `file:///${root.replaceAll("\\", "/")}`));
const saved = join(target, "size.json"), result = existsSync(saved) ? JSON.parse(readFileSync(saved, "utf8")) : {};
for (const name of only) {
  const fresh = !existsSync(join(target, name)), dir = copy(name); if (fresh) change[name](dir);
  if (!existsSync(join(dir, "apps/web/dist"))) {
    const run = spawnSync(process.execPath, [realpathSync(join(root, "apps/web/node_modules/astro/bin/astro.mjs")), "build"], { cwd: join(dir, "apps/web"), encoding: "utf8", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" } });
    if (run.status) { console.log(run.stdout.slice(-3000), run.stderr.slice(-3000)); throw new Error(`Build ${name} failed`); }
  }
  const files = readArtifact(join(dir, "apps/web/dist")), page = "vi/workflows/article-performance-review/index.html", size = p => files.find(f => f.path === p);
  const { buildVercelConfig } = await import(new URL(`file:///${join(dir, "scripts/release/vercel-output.mjs").replaceAll("\\", "/")}`)), { routes } = await buildVercelConfig(join(dir, "apps/web/dist"), files, "public-access");
  const m = measureArtifact(files, routes, "vi", ["vi", "en"]);
  const js = files.filter(f => f.path.endsWith(".js")).map(f => [f.path.replace("_astro/", ""), f.gzip]).sort((a, b) => b[1] - a[1]).slice(0, 5), css = files.filter(f => f.path.endsWith(".css")).map(f => [f.path.replace("_astro/", ""), f.gzip]);
  result[name] = { "JS at start": m.visit.jsWorkflow, "CSS at start": m.visit.cssPage, "JS on demand": m.lazyJs?.workflow, "JS of the site": m.build?.jsGzipTotal, "CSS of the site": m.build?.cssGzipTotal, "HTML of one page": size(page)?.gzip, "failed budgets": evaluateBudgets(m, tierFor(100)).filter(b => !b.passed).map(b => b.metric).join() || "none" };
  console.log(name, JSON.stringify(result[name])); console.log("  largest scripts", JSON.stringify(js)); console.log("  styles", JSON.stringify(css));
}
writeFileSync(saved, JSON.stringify(result, null, 1));
console.log(`\nTo delete: node docs/design/diagram-prototype/scripts/remove-copy.mjs "${target}"`);
