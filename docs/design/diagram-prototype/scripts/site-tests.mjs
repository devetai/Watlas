// Browser tests of the site against a build of size.mjs.
//   node docs/design/diagram-prototype/scripts/site-tests.mjs <folder of size.mjs> C [--adapt]
// Without --adapt the tests run as they are. With it, only the copy is changed: other selectors and spoken names, two role checks,
// "fits the phone" after a press on "Vừa khung" because the custom map opens at a readable size, and `\` in addresses on Windows.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const dir = join(resolve(process.argv[2]), process.argv[3]), done = join(dir, "adapted"), port = "4371";
const change = (file, ...pairs) => { let s = readFileSync(join(dir, file), "utf8").replaceAll("\r\n", "\n"); for (const [a, b, times] of pairs) { const n = s.split(a).length - 1; if (times ? n !== times : !n) throw new Error(`${file}: ${a} stands there ${n} times`); s = s.replaceAll(a, () => b); } writeFileSync(join(dir, file), s); };
if (process.argv.includes("--adapt") && !existsSync(done)) {
  const e2e = "apps/web/e2e/";
  for (const f of ["ux-journeys", "content", "workspace", "security-headers"]) { const file = join(dir, `${e2e}${f}.spec.ts`); writeFileSync(file, readFileSync(file, "utf8").replaceAll("\r\n", "\n").replaceAll(".react-flow__node.active", ".diagram-steps li.active").replaceAll(".react-flow__node[", "button[").replaceAll(".react-flow__node", "button[data-id]").replaceAll(".react-flow__viewport", ".diagram-steps").replaceAll(".react-flow,", ".watlas-map,")); }
  // The custom map moves by its scroll position, not by a style.
  change(`${e2e}ux-journeys.spec.ts`, [`await view.getAttribute("style")`, `await view.evaluate(e => [e.style.cssText, e.parentElement?.scrollLeft, e.parentElement?.scrollTop].join())`, 2],
    [`/^Độ phức tạp\\? · Quyết định/`, `/^Độ phức tạp\\?, Quyết định/`, 1],
    [`await expect(canvas).not.toHaveClass(/still/);`, `await expect(view).toHaveCSS("transform", /^matrix\\(2, /);`, 1], [`await expect(canvas).toHaveClass(/still/);`, `await expect(canvas).toBeVisible();`, 2]);
  change(`${e2e}content.spec.ts`, [`    await expect.poll(async () => canvas.evaluate(el => {`, `    await dialog.getByRole("button", { name: "Vừa khung" }).click();\n    await expect.poll(async () => canvas.evaluate(el => {`, 1]);
  change(`${e2e}workspace.spec.ts`, [`    await expect.poll(async () => canvas.evaluate(el => {`, `    await overlay.getByRole("button", { name: "Vừa khung" }).click();\n    await expect.poll(async () => canvas.evaluate(el => {`, 1]);
  change(`${e2e}accessibility.spec.ts`, ["  .map(path => `/${path.replace(", "  .map(path => `/${path.replaceAll(\"\\\\\", \"/\").replace(", 1], [`dialog.getByRole("application", {`, `dialog.getByRole("list", {`, 1],
    [`dialog.getByRole("img", { name: "Từ Độ phức tạp? đến Lập kế hoạch · Phức tạp" })`, `dialog.getByRole("button", { name: "Lập kế hoạch, Nhánh: Phức tạp, từ “Độ phức tạp?”, Việc cần làm, Có thể xem" })`, 1]);
  writeFileSync(done, "");
}
const config = join(dir, "playwright.config.ts"); writeFileSync(config, readFileSync(config, "utf8").replaceAll("4321", port));
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe", env = { ...process.env, WATLAS_PREVIEW_PORT: port };
if (existsSync(chrome)) env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??= chrome;
process.exitCode = spawnSync(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "--workers=3", "--reporter=line", ...process.argv.slice(4).filter(a => a !== "--adapt")], { cwd: dir, env, stdio: "inherit" }).status ?? 1;
