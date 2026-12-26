# Phase 9 — Production and launch readiness: preliminary evidence

Date: 25 December 2026 (Asia/Saigon).

## Existing deployment — read-only review

- Vercel project was recreated; latest deployment is READY, targets Production,
  and corresponds to Phase 8 main commit `9f83b951845995775e36a887bc83dcce7792775e`.
- Anonymous unique deployment URL and team alias redirect to Vercel SSO (302).
  Anonymous production aliases and custom domain serve actual HTML and
  search index (200); staging privacy gate FAIL. No share URLs created.
- HTTPS and missing route 404 PASS; both slash variants of an explore route
  return 200 (expected canonical redirect absent).
- Private metadata PASS: root noindex,nofollow, robots disallow all, empty sitemap.
  Indexing metadata is not access control.
- Production responses lack CSP, X-Content-Type-Options, Referrer-Policy,
  Permissions-Policy, X-Frame-Options and X-Robots-Tag. HSTS present; cache
  is public,max-age=0,must-revalidate instead of the private no-store policy.
  The direct Astro Git build does not include the reviewed prebuilt routing
  and security configuration. Authenticated browser flow and exact artifact
  comparison remain unverified. Node 26.x differs from pinned Node 24.x.
- GitHub repository reports Public. PR #9 and exact main quality gates
  succeeded (runs 51753252672 and 51753607304). The merged source branch still
  exists at reviewed SHA; cleanup run 51753608748 failed to start; safe deletion
  remains outstanding. No GitHub settings or provider changes made.

## Local readiness preparation

`pnpm release:rehearse-public` builds an ignored temporary output using a fixed
synthetic HTTPS origin (example.com), checks all page metadata, robots and
sitemap policy, and applies the existing release budgets. It does not generate
provider configuration, upload, deploy or persist the public output. It does not
modify the existing private dist or manifest. Catalog and Astro generated caches
may be refreshed as in a regular build. The temporary output is deleted on
normal completion or catchable failure.

Local rehearsal PASS (Node 24.24.0, pnpm 11.25.0): 23 pages, 1,249,088 bytes
raw; JS gzip 193,537, CSS gzip 6,994, max HTML gzip 10,267, search gzip 4,802,
all under existing caps. Private artifact verify after rehearsal PASS
(43 files, 1,244,401 bytes). Existing Vite third-party module directive warning
observed; no runtime dependency change. No real public-mode deployment.

## Blocking decisions and actions

1. Owner confirms whether already-public site is intended, and restores private
   source repository. Review possible past exposure before relying on privacy.
2. For private staging, verify all-deployment protection (provider plan may
   constrain protection scope) and choose a protected staging project; no
   auto-deploy from source. Verify actual staging artifact as specified in
   [Vercel staging handoff](../../development/VERCEL_STAGING.md).
3. Owner separately approves public workflow content remote and license,
   canonical HTTPS production origin, production security/cache policy and
   launch timing. No indexing change until approval.
4. Re-run current exact-release quality and security checks, independent
   companion audit, live authenticated browser journeys and real provider
   rollback rehearsal. Resolve findings before production launch.
5. Delete PR #9 task branch only after confirming safe current ref and branch
   protection status; verify removal. No public code push or new deployment
   initiated by this preparation.

Status: local readiness work; no claim of Phase 8 live acceptance or Phase 9
launch acceptance. No remote integration attempted while source is public.

## 26 December continuation — owner-approved public access

The owner explicitly authorized retaining both the already-public website and
the Public platform GitHub repository, including further push/PR integration.
The private-only assumptions in the preliminary gate above are historical.
The private candidate workflow remains fail-closed; no license or indexing
authorization inferred. No new workflow content or runtime dependency added.

- New explicit `public-access` Vercel output profile: 43 verified files,
  66 exact routes, per-page CSP, nosniff, framing, referrer and permissions
  policy, no-store and noindex headers. Default private mode unchanged.
- App-root Git build handoff (`apps/web/vercel.json`, `pnpm build:vercel`)
  creates verified Build Output API v3 and fails closed if the legacy static
  fallback would be used. No source/manifest is included. Vercel project Node
  24.x verified after setting change; app package pins 24.x as well.
- Public smoke verifies canonical and direct static routes, exact SHA-256
  content, TLS-protected HTTPS, header equality, MIME, 308, true 404 including
  internal/config/static paths and HEAD. Anonymous GET/HEAD only, bounded
  requests, no token or redirect following. Fixture tests pass; live verification
  must use the exact deployment artifact.
- Fresh platform, Phase 0 and companion audits: no known vulnerabilities.
- Independent agent reviews: provider builder source/docs and output/smoke
  code reviewed; fail-closed fallback, app engine, symlink rejection and
  negative legacy static path requests added from review.
- Local release checks: 16/16 infrastructure tests and authenticated
  loopback TLS smoke (43 files/23 HTML) PASS; synthetic public metadata
  rehearsal and private artifact verification PASS. This is not proof of
  Vercel runtime routing or real-domain DNS.

Pending: final aggregate verification, PR/main CI and provider preview/live
tests, merged branch cleanup, production origin verification, separate
content licensing and search indexing decisions. Existing live site untouched
by local packaging; no claim of successful hardened deployment before evidence.
