import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptedRun, validateDispatch, verifyCandidate } from "./candidate-gate.mjs";

const sha = "a".repeat(40);
const env = {
  GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_REF: "refs/heads/main",
  REPOSITORY_PRIVATE: "true", EXPECTED_SHA: sha, GITHUB_SHA: sha,
  GITHUB_API_URL: "https://api.github.com", GITHUB_REPOSITORY: "owner/repo", GH_TOKEN: "fixture"
};
const green = { head_sha: sha, head_branch: "main", event: "push", id: 1,
  run_number: 1, run_attempt: 1, status: "completed", conclusion: "success" };
const payload = (...runs) => ({ total_count: runs.length, workflow_runs: runs });

test("dispatch is restricted to private main and exact full SHA", () => {
  assert.equal(validateDispatch(env), sha);
  for (const override of [
    { GITHUB_EVENT_NAME: "pull_request_target" }, { GITHUB_REF: "refs/heads/staging" },
    { REPOSITORY_PRIVATE: "false" }, { EXPECTED_SHA: "a".repeat(7) },
    { EXPECTED_SHA: "b".repeat(40) }, { GITHUB_SHA: "b".repeat(40) }
  ]) assert.throws(() => validateDispatch({ ...env, ...override }), /private main SHA/);
});

test("requires latest completed successful exact-SHA main push run", () => {
  assert.deepEqual(acceptedRun(payload(green), sha), { id: 1, attempt: 1 });
  const newer = { ...green, id: 2, run_number: 2 };
  assert.deepEqual(acceptedRun(payload(green, newer), sha), { id: 2, attempt: 1 });
  for (const override of [
    { status: "in_progress", conclusion: null }, { conclusion: "failure" },
    { conclusion: "cancelled" }, { conclusion: "skipped" }, { conclusion: "neutral" }
  ]) assert.throws(() => acceptedRun(payload(green, { ...newer, ...override }), sha), /not successful/);
  for (const bad of [
    payload(), { ...payload(green), total_count: 101 },
    payload({ ...green, head_sha: "b".repeat(40) }),
    payload({ ...green, head_branch: "feature" }),
    payload({ ...green, event: "pull_request" }),
    payload({ ...green, run_attempt: undefined })
  ]) assert.throws(() => acceptedRun(bad, sha), /run records/);
  assert.throws(() => acceptedRun(payload(green, green), sha), /Ambiguous/);
});

function fixture(overrides = {}) {
  const calls = [];
  const responses = [
    overrides.repo ?? { private: true, visibility: "private", default_branch: "main" },
    overrides.ref ?? { ref: "refs/heads/main", object: { type: "commit", sha } },
    overrides.runs ?? payload(green)
  ];
  const fetcher = async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, "Bearer fixture");
    if (overrides.httpStatus) return new Response("", { status: overrides.httpStatus });
    return Response.json(responses.shift());
  };
  return { calls, fetcher };
}

test("live gate checks repository visibility, main ref and exact Quality gates endpoint", async () => {
  const { calls, fetcher } = fixture();
  assert.deepEqual(await verifyCandidate(env, fetcher), { id: 1, attempt: 1 });
  assert.deepEqual(calls, [
    "https://api.github.com/repos/owner/repo",
    "https://api.github.com/repos/owner/repo/git/ref/heads/main",
    `https://api.github.com/repos/owner/repo/actions/workflows/quality.yml/runs?event=push&branch=main&head_sha=${sha}&per_page=100`
  ]);
});

test("live gate fails closed on changed visibility/default branch/ref or API failure", async () => {
  for (const repo of [
    { private: false, visibility: "public", default_branch: "main" },
    { private: true, visibility: "internal", default_branch: "main" },
    { private: true, visibility: "private", default_branch: "develop" }
  ]) await assert.rejects(verifyCandidate(env, fixture({ repo }).fetcher), /Live repository/);
  await assert.rejects(verifyCandidate(env, fixture({ ref: { ref: "refs/heads/main", object: { type: "commit", sha: "b".repeat(40) } } }).fetcher), /Main has moved/);
  await assert.rejects(verifyCandidate(env, fixture({ httpStatus: 403 }).fetcher), /HTTP 403/);
  await assert.rejects(verifyCandidate({ ...env, GITHUB_API_URL: "https://invalid.example" }, fixture().fetcher), /GitHub.com/);
});
