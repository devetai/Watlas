// Run the actual inline workflow script against synthetic GitHub/Git state.
// The gh/git stubs perform no network requests or real ref changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const workflow = await readFile(new URL("../../.github/workflows/cleanup-merged-branch.yml", import.meta.url), "utf8");
const marker = "        run: |\n";
assert.ok(workflow.includes(marker));
const script = workflow.split(marker)[1].split("\n").map(line => line.slice(10)).join("\n");
const repo = "owner/watlas";
const a = "a".repeat(40);
const b = "b".repeat(40);
function pr(number, head, overrides = {}) {
  return { number, state: "closed", merged: true, merged_at: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
    head: { ref: head, sha: a, repo: { full_name: repo } }, base: { ref: "main" }, ...overrides };
}

const fake = `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const file = process.env.FIXTURE;
const data = JSON.parse(fs.readFileSync(file));
const args = process.argv.slice(2);
const command = path.basename(process.argv[1]);
const save = () => fs.writeFileSync(file, JSON.stringify(data));
const print = value => console.log(JSON.stringify(value));
const value = key => args.find(arg => arg.startsWith(key + '='))?.slice(key.length + 1);
if (command === 'gh') {
  if (args[0] === 'auth') process.exit(0);
  const endpoint = args.find(arg => arg.startsWith('repos/'));
  const prefix = 'repos/owner/watlas';
  assert.ok(endpoint.startsWith(prefix));
  if (endpoint === prefix) print({ full_name: 'owner/watlas', default_branch: 'main', owner: { login: 'owner' } });
  else if (endpoint === prefix + '/pulls' && value('state') === 'closed') {
    assert.equal(value('base'), 'main'); assert.equal(value('per_page'), '50'); print(data.prs);
  } else if (endpoint === prefix + '/pulls') {
    assert.equal(value('state'), 'open'); assert.equal(value('per_page'), '1');
    const head = value('head');
    const dependent = value('base');
    print((head ? data.open.includes(head.slice('owner:'.length)) : data.dependent.includes(dependent)) ? 1 : 0);
  } else if (endpoint.startsWith(prefix + '/pulls/')) {
    const number = Number(endpoint.split('/').at(-1));
    data.details.push(number); save();
    print(data.prs.find(pr => pr.number === number));
  } else if (endpoint.startsWith(prefix + '/branches/')) {
    const name = decodeURIComponent(endpoint.slice((prefix + '/branches/').length));
    print({ name, protected: data.protected.includes(name), commit: { sha: data.branches[name] } });
  } else assert.fail('unexpected API endpoint');
} else if (command === 'git') {
  if (args[0] === 'check-ref-format') process.exit(args[1].includes('..') ? 1 : 0);
  assert.equal(args[0], '-C');
  const name = args.at(-1).replace(/^:?refs\\/heads\\//, '');
  if (args[2] === 'init' || args[2] === 'remote') process.exit(0);
  if (args[2] === 'ls-remote') { if (data.branches[name]) console.log(data.branches[name] + '\\trefs/heads/' + name); }
  else if (args[2] === 'push') {
    if (data.race === true || data.race === name) { data.branches[name] = 'b'.repeat(40); save(); }
    assert.equal(args[3], '--force-with-lease=refs/heads/' + name + ':' + data.branches[name]);
    assert.equal(args.at(-1), ':refs/heads/' + name);
    delete data.branches[name]; data.deleted.push(name); save();
  } else assert.fail('unexpected Git operation');
} else assert.fail('unexpected command');
`;

async function run(data, ref = "refs/heads/main") {
  const scratch = await mkdtemp(join(tmpdir(), "watlas-cleanup-test-"));
  try {
    const bin = join(scratch, "bin");
    const fixture = join(scratch, "fixture.json");
    await mkdir(bin);
    await writeFile(join(bin, "gh"), fake, { mode: 0o700 });
    await writeFile(join(bin, "git"), fake, { mode: 0o700 });
    await writeFile(fixture, JSON.stringify({ details: [], deleted: [], ...data }));
    const result = spawnSync("bash", ["-c", script], { encoding: "utf8", timeout: 20_000,
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, FIXTURE: fixture,
        GITHUB_REPOSITORY: repo, GITHUB_REF: ref, GITHUB_SERVER_URL: "https://github.invalid" } });
    return { result, state: JSON.parse(await readFile(fixture, "utf8")) };
  } finally { await rm(scratch, { recursive: true, force: true }); }
}

test("merged branch recovery deletes only unchanged eligible branches and validates deletion", async () => {
  const prs = [pr(1, "feat/recover"), pr(2, "fix/advanced"), pr(3, "fix/protected"), pr(4, "fix/dependent"),
    pr(5, "fix/open"), pr(6, "docs/old", { merged_at: "2000-01-01T00:00:00Z" }),
    pr(7, "feat/fork", { head: { ref: "feat/fork", sha: a, repo: { full_name: "fork/watlas" } } }),
    pr(8, "feat/nondefault", { base: { ref: "develop" } }), pr(9, "fix/unmerged", { merged_at: null }),
    pr(10, "release/stable"), pr(11, "main"), pr(12, "test/missing"),
    pr(13, "feat/../unsafe"), pr(14, "fix/unverified", { merged: false })];
  const branches = Object.fromEntries(prs.filter(p => p.number !== 12).map(p => [p.head.ref, p.number === 2 ? b : a]));
  const { result, state } = await run({ prs, branches, protected: ["fix/protected"], dependent: ["fix/dependent"], open: ["fix/open"] });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(state.deleted, ["feat/recover"]);
  assert.deepEqual(state.details, [1, 2, 3, 4, 5, 10, 11, 12, 13, 14]);
  assert.equal(state.branches["feat/recover"], undefined);
  assert.match(result.stdout, /merged source branch deleted and verified/);
});

test("cleanup cannot run from a non-default ref and rejects a branch change at the lease", async () => {
  const data = { prs: [pr(1, "feat/recover")], branches: { "feat/recover": a }, protected: [], dependent: [], open: [], race: true };
  const skipped = await run(data, "refs/heads/feature");
  assert.equal(skipped.result.status, 0, skipped.result.stderr);
  assert.deepEqual(skipped.state.details, []);
  assert.deepEqual(skipped.state.deleted, []);
  const raced = await run(data);
  assert.notEqual(raced.result.status, 0);
  assert.deepEqual(raced.state.deleted, []);
  assert.equal(raced.state.branches["feat/recover"], b);
});

test("one lost race fails the job but does not keep the other merged branches", async () => {
  const { result, state } = await run({ prs: [pr(1, "feat/raced"), pr(2, "fix/clean")], branches: { "feat/raced": a, "fix/clean": a },
    protected: [], dependent: [], open: [], race: "feat/raced" });
  assert.equal(result.status, 1);
  assert.deepEqual(state.details, [1, 2]);
  assert.deepEqual(state.deleted, ["fix/clean"]);
  assert.equal(state.branches["feat/raced"], b);
  assert.match(result.stdout, /PR #1: cleanup failed/);
});

test("a failed safety check never falls through to deletion", async () => {
  // The branch answer is unusable: the subshell must stop there, not go on.
  const { result, state } = await run({ prs: [pr(1, "feat/unknown")], branches: { "feat/unknown": a }, protected: null, dependent: [], open: [] });
  assert.equal(result.status, 1);
  assert.deepEqual(state.deleted, []);
});
