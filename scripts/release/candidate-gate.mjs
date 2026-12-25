// Verify that a manually requested private candidate is the current main
// revision and the latest Quality gates push run for that exact SHA succeeded.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const shaPattern = /^[a-f0-9]{40}$/;
const positiveInteger = value => Number.isSafeInteger(value) && value > 0;

export function validateDispatch(env) {
  if (env.GITHUB_EVENT_NAME !== "workflow_dispatch" || env.GITHUB_REF !== "refs/heads/main" ||
      env.REPOSITORY_PRIVATE !== "true" || !shaPattern.test(env.EXPECTED_SHA ?? "") ||
      env.EXPECTED_SHA !== env.GITHUB_SHA) {
    throw new Error("Only an explicitly requested private main SHA is eligible");
  }
  return env.GITHUB_SHA;
}

export function acceptedRun(payload, sha) {
  const runs = payload?.workflow_runs;
  if (!Array.isArray(runs) || !runs.length || payload.total_count !== runs.length ||
      !runs.every(run => run.head_sha === sha && run.head_branch === "main" && run.event === "push" &&
        positiveInteger(run.run_number) && positiveInteger(run.run_attempt) && positiveInteger(run.id))) {
    throw new Error("Missing, incomplete or unexpected Quality gates run records");
  }
  // Do not select an older green run after a newer run failed/is pending.
  const ordered = [...runs].sort((a, b) => b.run_number - a.run_number || b.run_attempt - a.run_attempt);
  const latest = ordered[0];
  if (ordered[1]?.run_number === latest.run_number && ordered[1]?.run_attempt === latest.run_attempt) {
    throw new Error("Ambiguous latest Quality gates run");
  }
  if (latest.status !== "completed" || latest.conclusion !== "success") {
    throw new Error("Latest exact-SHA main Quality gates run is not successful");
  }
  return { id: latest.id, attempt: latest.run_attempt };
}

export async function verifyCandidate(env, fetcher = fetch) {
  const sha = validateDispatch(env);
  const repository = env.GITHUB_REPOSITORY;
  if (env.GITHUB_API_URL !== "https://api.github.com" ||
      !/^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(repository ?? "") ||
      !env.GH_TOKEN) {
    throw new Error("Expected GitHub.com repository and short-lived workflow API token");
  }
  const base = `${env.GITHUB_API_URL}/repos/${repository}`;
  async function get(path) {
    const response = await fetcher(base + path, {
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${env.GH_TOKEN}`,
        "X-GitHub-Api-Version": "2022-11-28" },
      redirect: "error", signal: AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error(`GitHub API check failed (HTTP ${response.status})`);
    return response.json();
  }
  const repo = await get("");
  if (repo?.private !== true || repo.visibility !== "private" || repo.default_branch !== "main") {
    throw new Error("Live repository is not private with main as default");
  }
  const main = await get("/git/ref/heads/main");
  if (main?.ref !== "refs/heads/main" || main.object?.type !== "commit" || main.object?.sha !== sha) {
    throw new Error("Main has moved; dispatch again for the new accepted SHA");
  }
  const query = new URLSearchParams({ event: "push", branch: "main", head_sha: sha, per_page: "100" });
  const runs = await get(`/actions/workflows/quality.yml/runs?${query}`);
  return acceptedRun(runs, sha);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const run = await verifyCandidate(process.env);
  if (!process.env.GITHUB_OUTPUT) throw new Error("Expected workflow output path");
  appendFileSync(process.env.GITHUB_OUTPUT, `quality_run_id=${run.id}\nquality_run_attempt=${run.attempt}\n`);
  console.log(`Private candidate gate PASS: ${process.env.GITHUB_SHA}; Quality gates run ${run.id}, attempt ${run.attempt}.`);
}
