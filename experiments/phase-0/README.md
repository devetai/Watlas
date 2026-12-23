# Phase 0 — Watlas technical feasibility prototype

This is an isolated experiment, not production code or the final content schema.
It uses two local test-only fixtures shipped with the prototype so this private
review branch builds standalone. The production source will be the separately
reviewed/pinned public content repository.

## Run
Use Node 24 and pnpm 11 for this tested prototype.

```sh
cd experiments/phase-0
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
pnpm dev
```

For systems with a preinstalled Chromium, optionally set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its trusted executable before `pnpm test:e2e`.
Only for a constrained, isolated local test environment that cannot launch a sandboxed browser,
explicitly set `WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1`; do not use this opt-in
for untrusted web browsing or production. The browser tests serve the built static distribution on localhost:4321 using
a small test-only Node server. Do not expose that server to the public internet.

Open the local development URL printed by Astro. Routes: /,
 /vi/workflows/ai-assisted-development/, /vi/workflows/technical-blog/.

## What is tested
- Validated JSON DAG and deterministic transitions with checklist, branching and checkpoints.
- Restricted Markdown/MDX AST allowlist; no MDX code execution.
- React Flow and Dagre render the same graph used by the engine.
- Browser-local storage, version checking and restoration.
- MiniSearch build-time serialized search index with Vietnamese accent normalization.
- Static HTML and hydrated React islands.

## Boundaries
Test fixtures, basic styles and experimental schema only; no production content,
account, backend, public release, deployment or final Design System. Public content
ingestion and full compatibility/security/accessibility audits are Phase 1+ work.
