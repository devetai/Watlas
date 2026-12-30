// Do the checks notice an error?  node docs/design/diagram-prototype/scripts/can-fail.mjs [--only=1,2]
// Puts one deliberate error at a time into a copy in the temporary folder of the system, builds it, and expects the named check to fail.
// The first entry changes nothing and must pass, so that a broken copy is not taken for a found error.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { here, root } from "./lab.mjs";
const M = "src/model/index.ts", L = "src/model/layout.ts", V = "src/index.tsx", Z = "src/zoom.ts", C = "src/map.css";
const errors = [
  ["nothing changed", "parity layout a11y"],
  // Found by the independent review: these were not noticed before.
  ["walked and still-ahead lines swapped", "parity", M, `? "walked" : "chosen"`, `? "chosen" : "walked"`],
  ["columns may coincide, lines run through foreign steps", "layout", L, `taken.every(t => Math.abs(t - c) >= NEAR)`, `true`],
  ["rules for forced colors removed", "a11y", C, /@media \(forced-colors: active\) \{[\s\S]*\n\}\n/, ""],
  ["mark of the shown step removed", "a11y", C, /\.watlas-map li > button\[aria-pressed="true"\] \{ background[^}]*\}/, ""],
  ["words of the states not on the screen", "parity", V, `{state !== "available" && <>`, `{false && <>`],
  ["canvas hides what does not fit", "a11y", C, `overflow: auto; border`, `overflow: hidden; border`],
  ["finger cannot move the canvas", "a11y", C, `touch-action: pan-x pan-y`, `touch-action: none`],
  ["map taller than the screen, buttons below it", "a11y", C, `max-height: calc(100dvh - 6rem); color`, `flex-direction: column-reverse; color`],
  // More of the same kind.
  ["lost branches drawn as open", "parity", M, `edge.inactive ? "inactive" : `, ``],
  ["options without a name", "parity", M, `option.set(line.to, line.edge);`, `void line;`],
  ["active step not marked", "parity", V, `aria-current={state === "active" ? "step" : undefined} `, ``],
  ["style attribute in static HTML", "parity", V, `aria-label={text.map}>`, `aria-label={text.map} style={{ margin: 0 }}>`],
  ["columns too close", "layout", L, `const NEAR = 2;`, `const NEAR = 1;`],
  ["long curves pass over the signs of the row", "layout", M, `> 40 ? [26, 74]`, `> 4e9 ? [26, 74]`],
  ["long names cut", "layout", C, `.map-name { display: block;`, `.map-name { display: block; overflow: hidden; white-space: nowrap; max-width: 7rem;`],
  ["all lines of one width", "a11y", C, `.map-lines .walked, .map-lines.trunk .walked { stroke-width: 6; }`, `.map-lines.trunk .walked { stroke-width: 2.5; }`],
  ["a drag opens the step under it", "a11y", Z, `if (!moved) { moved = true; box.setPointerCapture(e.pointerId); }`, ``],
  ["no ring at the focus", "a11y", C, `outline: 3px solid var(--accent)`, `outline: 0 solid var(--accent)`],
  ["one press reported twice", "a11y", V, `latest.current(id), []`, `{ latest.current(id); latest.current(id); }, []`],
  ["step on screen not brought into view", "a11y", Z, `box.scrollTop += (a.top`, `box.scrollTop += 0 * (a.top`],
];
const only = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",").map(Number), env = { ...process.env, WATLAS_ROOT: root.replaceAll("\\", "/") };
let missed = 0;
for (const [i, [name, checks, file, from, to]] of errors.entries()) {
  if (only && !only.includes(i)) continue;
  const dir = mkdtempSync(join(tmpdir(), "watlas-map-")), copy = join(dir, "docs/design/diagram-prototype");
  try {
    cpSync(here, copy, { recursive: true, filter: s => !/[\\/]dist$/.test(s) });
    for (const p of ["packages/diagram/src", "packages/design-system/tokens.css"]) cpSync(join(root, p), join(dir, p), { recursive: true });
    if (file) { const path = join(copy, file), old = readFileSync(path, "utf8").replaceAll("\r\n", "\n"), now = old.replace(from, () => to); if (now === old) throw new Error(`The error "${name}" no longer fits the source`); writeFileSync(path, now); }
    const run = (script, ...args) => spawnSync(process.execPath, [join(copy, script), ...args], { cwd: root, env, encoding: "utf8" }), built = run("build.mjs");
    if (built.status) throw new Error(`"${name}" does not build: ${built.stderr.slice(0, 400)}`);
    for (const check of checks.split(" ")) {
      const r = run(`scripts/${check}.mjs`, "--few"), summary = r.stdout.trim().split("\n").at(-1), finished = /\d+ passed, \d+ failed$/.test(summary), ok = finished && (file ? r.status !== 0 : r.status === 0);
      if (!ok) missed++;
      console.log(`${ok ? "ok  " : "MISS"} ${i} ${name}: ${finished ? summary : `did not finish: ${r.stderr.trim().split("\n").find(l => /Error/.test(l)) ?? summary}`}${ok && file ? `; first: ${/FAIL (.*)/.exec(r.stdout)?.[1].slice(0, 110)}` : ""}`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
console.log(missed ? `${missed} not as expected` : "every error was found"); process.exitCode = missed ? 1 : 0;
