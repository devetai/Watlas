# Phase 12 — Scalable data architecture

Owner authorized this phase on 26 December 2026, including implementation, delegated
independent review, merge, deployment verification and branch cleanup. No later phase.

Goal: keep the static-first site correct and fast from 30 to 300 workflows, without a
backend or new runtime dependency. The published corpus stays at the 30 reviewed workflows.

## Decisions

- [ADR-013](../../decisions/ADR-013-partitioned-search.md): term-partitioned search data.
- [ADR-014](../../decisions/ADR-014-dashboard-execution-data.md): dashboard metadata and
  execution data are separate; graphs are fetched per workflow with saved progress.
- [ADR-015](../../decisions/ADR-015-static-explore-pages.md): static Explore pages.
- [ADR-016](../../decisions/ADR-016-scalability-budgets.md): per-visit and per-build budgets.

## Tasks and acceptance criteria

### WTL-P12-001 Search data

- [x] Same results in the same order as the frozen Phase 11 index at 30, 100 and 300
      workflows, for exact, prefix, fuzzy, accented/unaccented, AND and no-match queries.
- [x] Nothing is downloaded before search intent; a query loads only the shards it needs.
- [x] No result is shown until every required shard is present; any missing, malformed or
      mixed-deployment file is an error with a retry, never a shorter list.
- [x] Concurrent use shares requests; failures are not cached.

### WTL-P12-002 Dashboard data

- [x] The page embeds display metadata only. Execution data is requested only for
      workflows that have a stored session; a visitor without progress requests none.
- [x] Existing sessions, keys, graph signatures and bookmarks keep working byte for byte.
- [x] Missing, malformed or offline execution data is reported as unavailable, separately
      from corrupt progress, never offers a reset and never writes storage. Retry works.
- [x] Counts are not claimed while progress is incomplete.

### WTL-P12-003 Explore pages

- [x] Static pages of 30 at `/vi/explore/page/N/` and `/vi/explore/<domain>/page/N/`,
      navigable without JavaScript, together listing every workflow exactly once.
- [x] Entries are not repeated in hydration props; the full catalog loads only for filters.
- [x] Filter URLs, reload, back/forward, deep links and the Phase 11 `?page=N` links work.

### WTL-P12-004 Scalability gates

- [x] The isolated lab builds and measures 30, 100 and 300 workflows with non-repeating
      text, checks budgets, and verifies the real 300-workflow build in a browser.
- [x] Budgets separate what one visit downloads from what one build contains. No existing
      limit for the published corpus is raised.
- [x] No synthetic workflow can enter the release catalog, manifest or deployment.

### WTL-P12-005 Integration

- [ ] Full regression, both dependency audits, independent review with no open blocker,
      PR and main CI, Vercel preview, production smoke, branch deletion, report.

## Out of scope

New content, indexing, analytics, license, cache-policy changes, cross-tab session merging,
backend, new dependencies, English content.
