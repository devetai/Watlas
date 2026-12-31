// Do the tests of the map notice an error?  node packages/diagram/tests/can-fail.mjs   (from the repository root, after `pnpm content:build`)
// Puts one deliberate error at a time into a copy in the temporary folder of the system and expects the tests to fail. By hand, after a change of the
// map, its layout or its tests. The first entry changes nothing and must pass, so that a broken copy is not taken for a found error.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const map = "packages/diagram/src/map";
const drawings = "packages/design-system/src/cartography";
const errors = [
  ["nothing changed"],
  // The three that the last review of the prototype could still hide.
  ["a lost branch without a step says nothing", `${map}/rows.ts`, `word: state === "skipped" ? text.skipped : "",`, `word: "",`],
  ["a branch is spoken with the wrong question", `${map}/rows.ts`, `into && text.from(nameOf(into.source)),`, `into && text.from(nameOf(into.target)),`],
  ["zooming out on a phone does not end in the whole map", `${map}/zoom.ts`, `now.current.overview && factor < 1`, `false && factor < 1`],
  // State.
  ["walked and next lines swapped", `${map}/states.ts`, `return "done";\n    if (session`, `return "next";\n    if (session`],
  ["lost branches drawn as open", `${map}/states.ts`, `if (!visibleEdges.has(id))`, `if (false)`],
  ["the choice that can be changed looks like the rest", `${map}/states.ts`, `from === "completed" && option ? "alternative" : "unavailable"`, `"unavailable"`],
  ["active step not marked", `${map}/index.tsx`, `aria-current={row.state === "active" ? "step" : undefined} `, ``],
  ["words of the states not on the screen", `${map}/index.tsx`, `{row.word && <span`, `{false && <span`],
  ["the first line is not the next one before a session", `${map}/states.ts`, `: source === workflow.entryNode)`, `: false)`],
  ["a rule about sessions changed in the shared state", `packages/diagram/src/state.ts`, `if (session) done.add(workflow.entryNode);`, ``],
  ["a choice that the workflow does not have is drawn", `packages/diagram/src/state.ts`, `if (session) selectedPath(workflow, session.decisions);`, ``],
  ["a style attribute in static HTML", `${map}/index.tsx`, `<ol className="wm"`, `<ol style={{ margin: 0 }} className="wm"`],
  // Places.
  ["columns may coincide", `${drawings}/layout.ts`, `taken.every(t => Math.abs(t - c) >= NEAR - SAME)`, `true`],
  ["columns too close", `${drawings}/layout.ts`, `export const NEAR = 2;`, `export const NEAR = 0.7;`],
  ["long curves pass over the signs of a row", `${map}/rows.ts`, `const LONG = 40;`, `const LONG = 4e9;`],
  ["a join stands at the mean of its lines, not of its ways", `${drawings}/layout.ts`, `(weight[k] ?? 0)) / ways`, `ways / from.length) / ways`],
  ["the weakest line wins where lines share a piece", `${drawings}/route.ts`, `(strengthOf[b.edge] ?? 0) - (strengthOf[a.edge] ?? 0) ||`, `(strengthOf[a.edge] ?? 0) - (strengthOf[b.edge] ?? 0) ||`],
];

/** Links are removed as links, so that the installed packages behind them stay. */
function clear(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      try {
        rmdirSync(path);
      } catch {
        unlinkSync(path);
      }
    } else if (entry.isDirectory()) clear(path);
    else rmSync(path);
  }
  rmdirSync(dir);
}
const link = (from, to) => symlinkSync(realpathSync(from), to, "junction");

const dir = mkdtempSync(join(tmpdir(), "watlas-map-"));
/** `--only=word`: only the errors whose name has this word. */
const only = process.argv.find(argument => argument.startsWith("--only="))?.slice(7) ?? "";
let missed = 0;
try {
  for (const name of ["contracts", "workflow-core", "design-system", "diagram"]) {
    cpSync(join(root, "packages", name), join(dir, "packages", name), { recursive: true, filter: path => !/[\\/](node_modules|dist)$/.test(path) });
    const modules = join(root, "packages", name, "node_modules");
    const scopes = readdirSync(modules).filter(entry => !entry.startsWith("."));
    for (const entry of scopes.flatMap(scope => (scope.startsWith("@") ? readdirSync(join(modules, scope)).map(part => `${scope}/${part}`) : [scope]))) {
      const to = join(dir, "packages", name, "node_modules", entry);
      mkdirSync(join(to, ".."), { recursive: true });
      link(entry.startsWith("@watlas/") ? join(dir, "packages", entry.slice(8)) : join(modules, entry), to);
    }
  }
  mkdirSync(join(dir, "generated"));
  cpSync(join(root, "generated/catalog.json"), join(dir, "generated/catalog.json"));
  cpSync(join(root, "tsconfig.json"), join(dir, "tsconfig.json"));
  cpSync(join(root, "experiments/phase-0/fixtures"), join(dir, "experiments/phase-0/fixtures"), { recursive: true });
  link(join(root, "node_modules"), join(dir, "node_modules"));
  for (const [name, file, from, to] of errors.filter(([name]) => name.includes(only))) {
    const path = file && join(dir, file);
    const old = path && readFileSync(path, "utf8").replaceAll("\r\n", "\n");
    if (path) {
      if (old.split(from).length !== 2) throw new Error(`The error "${name}" no longer fits the source`);
      writeFileSync(path, old.replace(from, () => to));
    }
    const tests = ["packages/diagram/tests", "packages/design-system/tests/cartography.test.tsx"];
    const run = spawnSync(process.execPath, [join(root, "node_modules/vitest/vitest.mjs"), "run", "--bail=1", "--reporter=dot", ...tests], { cwd: dir, encoding: "utf8", maxBuffer: 1e9 });
    const counted = /^\s*Tests\s+.*/m.exec(run.stdout)?.[0].replace(/\s+/g, " ") ?? "";
    const ok = counted !== "" && (path ? run.status !== 0 : run.status === 0);
    if (!ok) missed++;
    console.log(`${ok ? "ok  " : "MISS"} ${name}: ${counted || run.stderr.slice(0, 300)}`);
    if (path) writeFileSync(path, old);
  }
} finally {
  clear(dir);
}
console.log(missed ? `${missed} not as expected` : "every error was found");
process.exitCode = missed ? 1 : 0;
