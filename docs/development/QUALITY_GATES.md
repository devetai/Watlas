# Quality gates

G0: documentation integrity, source-of-truth links, module boundaries, phase scope,
repo separation and no fabricated remote/license. Run node scripts/quality/check-governance.mjs; add --require-peer in the local two-repository workspace.

Phase 0: isolated spike actual Astro build, React island, valid/invalid graph constraints,
restricted-content negative tests, layout, persistence, searchable accent normalization and browser
smoke. Record dependency versions and environment blockers.
Phase 1+: planned commands pnpm lint/typecheck/test/content:validate/build/test:e2e/check.
Implement actual scripts before claiming run. Mandatory engine regression/negative tests;
test state restore and branching in browser. Validate dependency boundaries, security, accessibility
and production build. Record Pass/Fail/Not run/Blocked and evidence.

Phase 5: aggregate checks include static budget, artifact inventory write/verify and integrity
negative tests. Separately audit dependencies using `pnpm audit --audit-level high`; unresolved high
findings block public launch even when code integration is independently accepted. Verify actual
provider security headers, real origin and rollback before go-live.

Phase 6: run `pnpm security:audit` for the complete platform and independent
Phase 0 lockfile; no severity suppression or registry-error bypass. Both are
required in PR/main CI, in addition to the normal build/regression gates.
Audit the separate companion independently before content release. Require
the reviewed SVG optimizer ESM regression and bundle exclusion. A failed or
unavailable audit blocks release, regardless of green functional tests.

Phase 8: aggregate gate also verifies private candidate dispatch/provenance and
artifact copying, Vercel exact route/CSP/static packaging and synthetic rollback,
real authenticated loopback HTTPS and negative access/transport/header cases.
Require actual protected Vercel deployment smoke before any launch; local tests
are not provider verification. Never auto-deploy PR code or publish source.

Phase 11: `pnpm scale:rehearse` builds isolated local Git fixtures at 100 and 300
workflow definitions, validates/imports via the real pipeline, builds Astro and
counts exact static output routes. Run in PR/main CI; no fixture can enter the
production manifest, output, repository or deployment. This is a capacity lab,
not an approval to publish a larger corpus. Preserve real release budgets,
including the restored 18 KiB dashboard cap. Report larger-corpus bottlenecks.

Phase 12: `pnpm release:budget` separates what one visit downloads from what one build
contains, using the tier (30, 100 or 300) of the published catalog; more than 300 fails.
It also requires exactly the expected routes and data files, one revision across catalog,
search core and shards, and no lab workflow. `pnpm scale:rehearse --browser` applies the
same limits to isolated builds of 30, 100 and 300 workflows and tests the 300 build in
Chromium. Run in PR/main CI. This replaces the Phase 11 rehearsal. Limits and measurements:
[SCALE_READINESS](SCALE_READINESS.md). Never raise a limit without new measurements.

Phase 13: `pnpm content:lint` is part of `pnpm check`. It applies the
[editorial standard](../content/EDITORIAL_HANDBOOK.md) to the published snapshot and requires a
technical and an editorial review record whose digest matches the content. Run
`pnpm content:links` before an import; it needs the network and is not in CI. The rehearsal now
builds the published library and the larger tiers.

Phase 15: `Quality gates` runs three parallel jobs; `verify` sums them up and is the only check to require.
New gates: `pnpm security:secrets` (every file version in the history), registry signatures in
`pnpm security:audit`, `pnpm release:reproduce`, `pnpm release:rehearse-rollback <revision>`, reviewed
inline scripts and no style attributes in `pnpm release:budget`, and the workflow rules in
`scripts/quality/workflow-policy.test.mjs`. After a merge, `Production` compares the public site with the
revision. See [RELEASE_RUNBOOK](RELEASE_RUNBOOK.md) and [OPERATIONS](OPERATIONS.md).

Phase 17: `pnpm content:gate --base=<revision>` runs first in CI and judges every change of published text as data.
Before merging content, a maintainer repeats it from `main` with `--source=<content repository>`.
`build:vercel` starts with `content:lint`, so the host refuses text without a valid review record. `pnpm security:licenses`
refuses a dependency with a license nobody decided on. The build writes the notices of bundled software and fails when
one is missing. `pnpm security:audit` covers the lockfile of the content workspace too.
