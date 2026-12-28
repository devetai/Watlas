// Rules that keep the CI trustworthy. A change that breaks one needs a reason and a review.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = path => readFile(join(root, path), "utf8");
const workflows = await Promise.all((await readdir(join(root, ".github/workflows"))).map(async name => [name, await read(`.github/workflows/${name}`)]));
// The content repository is prepared here, so its workflow follows the same rules.
workflows.push(["companion validate.yml", await read("companion/.github/workflows/validate.yml")]);
const all = [...workflows, ["setup", await read(".github/actions/setup/action.yml")]];

test("every external action is pinned to a full commit and names its version", () => {
  for (const [name, text] of all) for (const [, action] of text.matchAll(/\buses:\s*(.+)/g)) {
    if (action.trim() === "./.github/actions/setup") continue;
    assert.match(action, /^[\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/, `${name}: ${action}`);
  }
});

test("permissions are read-only except in the two jobs that need to write", () => {
  const writes = [];
  for (const [name, text] of workflows) {
    assert.match(text, /^permissions:(?: \{\}|\n {2}contents: read\n(?: {2}actions: read\n)?(?! ))/m, `${name}: top-level permissions`);
    for (const [, scope] of text.matchAll(/^\s+([a-z-]+): write\b/gm)) writes.push(`${name} ${scope}`);
    assert.doesNotMatch(text, /write-all|pull_request_target/, name);
    assert.doesNotMatch(text, /\bsecrets\./, `${name}: no workflow needs a stored secret`);
  }
  assert.deepEqual(writes.sort(), ["cleanup-merged-branch.yml contents", "production.yml contents"]);
});

test("the host build runs as the host runs it, so an indexed release is built the same way", () => {
  const steps = workflows.flatMap(([, text]) => text.split(/^ {6}- /m).filter(step => step.includes("build:vercel")));
  assert.equal(steps.length, 2);
  for (const step of steps) assert.match(step, /^ +VERCEL_ENV: production\b/m, step);
});

test("a job that can write never checks out or runs repository code", () => {
  for (const [name, text] of workflows) for (const job of text.split(/^ {2}(?=[a-z-]+:\n)/m).filter(part => /: write\b/.test(part))) {
    assert.doesNotMatch(job, /uses: (?:actions\/checkout|\.\/)|^\s*(?:- )?(?:run: )?(?:pnpm|node|npx|npm) /m, name);
  }
});

test("event data reaches scripts only through the environment, and every job has a time limit", () => {
  for (const [name, text] of all) {
    for (const [, script] of text.matchAll(/\brun: \|\n((?: {10,}.*\n|\n)+)/g)) assert.doesNotMatch(script, /\$\{\{/, name);
    for (const [, line] of text.matchAll(/\brun: ([^|\n].*)/g)) assert.doesNotMatch(line, /\$\{\{/, name);
    const jobs = text.match(/runs-on:/g) ?? [];
    assert.equal((text.match(/timeout-minutes:/g) ?? []).length, jobs.length, `${name}: timeout-minutes`);
    assert.equal((text.match(/actions\/checkout@/g) ?? []).length, (text.match(/persist-credentials: false/g) ?? []).length, `${name}: checkout token`);
  }
});

test("one required check covers every quality job", async () => {
  const quality = await read(".github/workflows/quality.yml");
  const jobs = [...quality.slice(quality.indexOf("\njobs:")).matchAll(/^ {2}([a-z-]+):$/gm)].map(match => match[1]);
  const needed = /needs: \[([^\]]+)\]/.exec(quality)?.[1].split(", ");
  assert.deepEqual(jobs.filter(job => job !== "verify"), needed);
  assert.ok(quality.includes(`"${needed.map(() => "success").join(" ")}"`));
  assert.match(quality, /BASE: \$\{\{ github\.event_name == 'pull_request' && 'HEAD\^1' \|\| github\.event\.before \}\}\n {8}run: pnpm content:gate "--base=\$BASE"/);
});

test("Node.js and pnpm are pinned once and the same everywhere", async () => {
  const node = (await read(".node-version")).trim();
  assert.match(node, /^24\.\d+\.\d+$/);
  for (const path of ["package.json", "experiments/phase-0/package.json"]) {
    const { packageManager, engines } = JSON.parse(await read(path));
    assert.equal(engines.node, "24.x", path);
    assert.equal(packageManager, `pnpm@${engines.pnpm}`, path);
    assert.equal(engines.pnpm, "11.25.0", path);
  }
  for (const [name, text] of all) assert.doesNotMatch(text, /node-version: /, name);
});

test("the host refuses text without a review, whatever the state of CI", async () => {
  const { scripts } = JSON.parse(await read("package.json"));
  const steps = scripts["build:vercel"].split(" && ");
  assert.ok(steps.indexOf("pnpm content:lint") >= 0 && steps.indexOf("pnpm content:lint") < steps.indexOf("pnpm build"));
});

test("a pull request to the content repository is judged by the validator of the base branch", async () => {
  const job = (await read("companion/.github/workflows/validate.yml")).split(/^ {2}(?=[a-z-]+:\n)/m).find(part => part.startsWith("content:"));
  assert.match(job, /BASE: \$\{\{ github\.event_name == 'pull_request' && 'HEAD\^1' \|\| 'HEAD' \}\}\n {8}run: git -C candidate worktree add --detach \.\.\/trusted "\$BASE"/);
  for (const [, command] of job.matchAll(/run: (pnpm .*)/g)) assert.match(command, /^pnpm --dir trusted /);
});
