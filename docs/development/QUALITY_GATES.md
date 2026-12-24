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
