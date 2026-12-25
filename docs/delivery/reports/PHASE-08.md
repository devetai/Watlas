# Phase 8 — Infrastructure and staging readiness

Date: 25 December 2026 (Asia/Saigon).
Base: Phase 7 squash merge `bfb9e9601c031f0f59c01f58c0fb6e5c6da801cc`.
Owner selected Vercel. Canonical companion content revision unchanged:
`abb91b1691907e06cbe4dd0f6f35b13fa2a2a433`.

## Implementation

- Manual-only private release candidate GitHub workflow requires exact accepted
  current main SHA, live private repo/default main, and latest exact-SHA push
  Quality gates success. Rechecks before packaging and rejects changed CI
  attempt. Frozen installs, full platform/Phase 0 regression, both audits,
  private indexing and verified artifact. Least read permissions, credentials
  not persisted, no provider secrets, no deploy or automatic PR execution.
  Artifact contains 43 validated static files plus private manifest/provenance,
  named SHA/run/attempt with 14-day retention. Repository readers can download;
  this is not owner-only hosting or a signed attestation. Privacy/ref checks
  are not atomic with upload nor a barrier to malicious repository writers.
- Existing loopback static request handler extracted and reused without
  changing HTTP preview behavior. Private local staging smoke copies verified
  dist, uses ephemeral OpenSSL cert with CA/hostname verification, TLS >=1.2,
  random demo credentials and auth before all static/path resolution. Actual
  HTTPS verifies all 43 byte hashes, 23 HTML pages, directory/index aliases,
  MIME, exact CSP, noindex/no-store, robots/sitemap and true 404. Negative
  probes deny unauthenticated GET/HEAD, incorrect credentials, unknown host,
  unsafe method, private paths, plain HTTP and untrusted/wrong hostname TLS.
  Temporary copy/certificate removed; no persistent credentials.
- `pnpm release:vercel` generates Vercel Build Output API v3 (43 static files,
  66 explicit route rules) in a new ignored private directory. Uses reviewed
  manifest snapshot and exact copied bytes, private budget and per-page CSP
  hashes; canonical directory routes, direct file aliases, slash redirects,
  404 fallback, GET/HEAD method policy, noindex and private no-store. No
  functions, source, manifest or secrets inside output. Vercel edge runtime
  semantics are not tested by local rule matching.
- Local two-slot synthetic rollback verifies each slot and atomically replaces
  a pointer in a temporary directory. Restores previous exact bytes; corrupt
  candidate fails verification and leaves pointer unchanged. No actual
  provider rollback or cross-origin LocalStorage behavior claimed.
- [Vercel handoff](../../development/VERCEL_STAGING.md) records manual candidate,
  exact-byte packaging, All Deployments authentication before first upload,
  no Git integration/source upload, real provider smoke and rollback steps.
  First Vercel CLI deployment can target production even without --prod;
  no upload until target account/project and protection are verified.

## Independent review and verification

Three agents assigned pipeline, HTTPS staging, and independent threat-model/
architecture review; root implemented Vercel adapter/rollback and integration.
Reviewer inspected final diff, independently reran all 11 focused tests and
actual TLS smoke; suggested single manifest snapshot hardening (implemented
and reverified). No blocking findings. Pipeline author verified YAML structure
and shell syntax; no live dispatch yet.

- Fresh `pnpm security:audit` + companion audit: all three zero known advisories.
- `ASTRO_TELEMETRY_DISABLED=1 WATLAS_PUBLIC_INDEXING=0 WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium pnpm check`
  PASS: governance, boundaries, lint, typecheck 46 files zero errors/warnings/hints,
  154 unit, 42 E2E, 9 workflows/3 collections/1 guide validated, 23 HTML pages,
  SVG ESM guard, budget, artifact negative case, manifest and verification.
  New 11/11 candidate/gate/package, Vercel config/rollback and staging tests
  passed in aggregate; real private TLS smoke 43/23 passed.
- `WATLAS_SVG_TEST_PHASE0=1 pnpm security:svg` PASS 2/2.
- `pnpm release:vercel` PASS: actual generated 43 static files/66 route rules.
- Existing app source, lockfiles and content snapshot unchanged. Release
  43 files/1,244,401 raw bytes; JS gzip 193537/235520, CSS 6994/12288,
  max HTML 10269/18432, search 4802/12288. Private metadata and budget PASS.
- Local Chromium 158.0.8127.0, isolated sandbox opt-in only; CI standard
  sandboxed Chromium. OpenSSL CLI now a local prerequisite (3.5.10 tested);
  no new npm dependency. PR/main CI and cleanup evidenced in PR.

## Outstanding live gates

No actual deployment, Vercel account/project connection, edge/TLS/access/
cache/redirect validation, candidate workflow dispatch/upload, provider
performance/rollback, DNS, public origin, license, publication, human WCAG
review or launch approval claimed at this revision. Code readiness can be
accepted independently; live protected staging is blocked until access and
All Deployments authentication are confirmed. Retain private artifacts and
do not make repository public. Do not enable indexing or publish source.
