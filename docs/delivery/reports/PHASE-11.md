# Phase 11 — Scalability and performance

Date: 26 December 2026 (Asia/Saigon).
Base `2c6e2912e51f3810b74143d0d190e837dcbe0375`.
30 real workflows; content release and pinned source revision unchanged.
Companion validation-only commit: `a2a8094df77f723a8acbf942bb3bf63d9056ae04`.

## Changes and measurements

- Search retains indexed fields, weights, Vietnamese normalization, filters and
  lazy loading. Stores typed result cards only, not duplicate aliases/taxonomy.
  Exact search rank/score parity tests and deterministic related top-K fallback;
  editorial explicit order retained. Malformed hit retry re-fetches safely.
- Dashboard uses typed execution projection, not a fake full workflow. All
  runtime semantics and v1 session key, graph signature bytes, replay and
  corrupted/unavailable storage handling unchanged. Still offline.
- Explore sends only display and facet fields; hydrated results are paginated
  30 at a time, URL/history and no-script links preserved; focus moved to
  results heading on page changes. Tests cover 100/300 and generic domain
  query deep links.
- Current production-size build before → after (gzip level 9):
  search 11,641 → 9,571 B (-17.8%), Explore 14,730 → 8,696 B (-41.0%),
  My Workflows 23,179 → 12,677 B (-45.3%). Dashboard cap restored to 18 KiB;
  all other production budgets unchanged. Raw total 2,214,145 → 2,077,764 B
  (-6.2%). JS 194,487 B, CSS 7,057 B, largest ordinary page 9,843 B.
- 100/300 synthetic content import and build PASS. CI lab uses isolated Git
  fixture and actual Astro build. 300 input: 2,171 files, 320 pages, 660
  routes, 42,690 B search, 81,869 B dashboard gzip; these and larger raw
  artifact sizes exceed real production budget, so do not release them.
  [Scale readiness and next bottlenecks](../../development/SCALE_READINESS.md).
- Explicit bounded workflow/file/sidecar limits, same graph/MDX and aggregate
  byte caps; companion and platform mirrors audited. Prior content hashes
  unchanged; no license, backend, dependencies, analytics or indexing change.

Independent reviewer verdicts: dashboard projection PASS (all current graph
paths and prior golden signatures); Explore PASS after generic route fix;
search retry and content limits/isolated scale lab PASS after malformed query
retry correction. All blockers resolved and re-reviewed. One initial E2E test
collection error from Node JSON import fixed by reading the generated test
fixture via FS; scoped large Explore E2E 3/3 PASS.

Local acceptance: full `pnpm check` PASS (226 unit, 49 E2E, 17 infrastructure,
SVG optimizer, artifact integrity and policy rehearsals); Phase 0 regression
PASS (40 unit, 5 E2E, typecheck/build and dual SVG checks). Dependency audits
for platform, Phase 0 and companion passed; companion validation passed.
Vercel Build Output API PASS (70 static files, 120 routes; noindex).
Remote integration, exact-SHA CI, live smoke and cleanup evidence to be
recorded in the PR after verification.
