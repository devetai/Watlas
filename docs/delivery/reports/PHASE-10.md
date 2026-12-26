# Phase 10 — Content expansion and discovery

Date: 26 December 2026 (Asia/Saigon). Base: f9833861039f322e216fe357cd2a7f0c15d84bf8.
Reviewed local companion commit: `2b26e9b91baf2aa700e56e96b4fcc6a12891f4cb`.

## Scope and content

- 30 original Vietnamese workflows (10 per domain): 21 new graphs, 129 new
  restricted MDX files, 6 new collections (9 total), 15 focused taxonomy topics.
  Existing workflow JSON and MDX files are unchanged. The 1 existing guide remains.
- Homepage features nine workflows across the domains, with actual counts and
  the complete 30-workflow browse route. Domain-specific Explore pages receive
  only their domain's metadata. Filters still use URL state.
- Trusted content importer verifies exact Git objects, mirrored schemas and
  pinned files. The companion stays local; no new license or remote.
- Growth readiness and internal contribution acceptance documented; no
  tracking, backend, consent collection, indexing or new runtime dependency.

## Review and release checks

Independent content review: three separate reviewers approved the seven new
graphs in each domain (AI 45 MDX; Development 42 MDX; Creator 42 MDX).
All 42 new terminal paths examined, with required checkpoints, safe examples,
permission/privacy boundaries and concrete outputs. Scoped validation and
complete companion validator pass. Examples are not live-executed in external
services; no such claim is made.

- Platform, Phase 0 and independent companion dependency audit: no known
  vulnerabilities in all three at this check.
- Exact metadata, 50 HTML pages, static artifact budget: PASS. Original JS/CSS,
  ordinary HTML (18 KiB) and search (12 KiB) limits retained. Only the aggregate
  My Workflows page (23,179 B gzip) has a 24 KiB cap; it needs the complete
  workflow graphs to preserve offline validation of existing saved sessions.
  Raw aggregate cap increased from 1.5 to 2.5 MiB for 27 additional static
  pages; actual raw output 2,214,145 B. JS 193,860 B, CSS 6,997 B, largest
  ordinary page 14,730 B, search 11,641 B gzip.
- Public smoke uses up to three concurrent file checks, keeping fail-closed
  policy, exact-byte checks, per-request and overall timeout. Tests cover
  bounded concurrency. No configuration or production policy change.

Independent platform reviewer: PASS (navigation, manifest preservation,
scoped budget, bounded smoke, governance and no policy changes). Search is
at 94.7% of its cap; optimize before the next corpus increase.

- Local `pnpm check`: PASS; 176 unit tests, 45 browser E2E tests including all
  30 mobile workflow starts and all 9 collections, 17 infrastructure tests,
  artifact manifest round-trip, authenticated loopback TLS smoke and synthetic
  SEO rehearsal. No typecheck warnings/errors; existing informational lint
  suggestions remain. Local isolated Chromium 158.0.8127.0 with existing
  opt-in browser sandbox exception; CI uses standard Playwright.
- Phase 0 typecheck, build, 40 unit and 5 E2E tests: PASS. Dual SVG optimizer
  regression and 2 merged-branch cleanup tests PASS.

Integration remains pending PR CI, exact Vercel deployment verification,
merge, production smoke and branch cleanup.
