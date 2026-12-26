# Phase 12 — Scalable data architecture

Date: 26 December 2026. Base `5807f26` (Phase 11). [Scope and criteria](../phases/phase-12.md).
The published corpus is still the 30 reviewed workflows. No backend, new dependency, lockfile
change, content change, license, indexing, analytics or cache-policy change.

## Changes

- **Search** ([ADR-013](../../decisions/ADR-013-partitioned-search.md)): one index file became a
  shared catalog, a core with all terms and, above a size threshold, postings split by term.
  A query runs only when every shard it needs is present. At 30 workflows there are no shards.
- **My Workflows** ([ADR-014](../../decisions/ADR-014-dashboard-execution-data.md)): the page holds
  titles only; execution data is fetched for workflows with saved progress. Missing data is
  shown as unavailable with a retry, never as corrupt progress.
- **Explore** ([ADR-015](../../decisions/ADR-015-static-explore-pages.md)): static pages of 30 that
  work without JavaScript. The catalog loads only when a filter or keyword is used.
- **Gates** ([ADR-016](../../decisions/ADR-016-scalability-budgets.md)): separate per-visit and
  per-build budgets for 30, 100 and 300 workflows, and a browser test of the 300 build in CI.

## Published site, before and after (gzip level 9, bytes)

| 30 workflows | Phase 11 | Phase 12 |
| --- | ---: | ---: |
| My Workflows HTML | 12,677 | 5,171 |
| Explore HTML | 8,700 | 7,378 |
| Home HTML | 5,331 | 5,334 |
| First search data | 9,571 | 9,032 |
| JavaScript: home | 72,661 | 73,680 |
| JavaScript: Explore | 83,373 | 77,228 |
| JavaScript: My Workflows | 75,951 | 79,698 |
| JavaScript: workflow | 178,228 | 178,893 |
| Raw build | 2,077,764 | 1,992,419 |
| Files | 70 | 104 |

My Workflows loads 3.7 KB more JavaScript and 7.5 KB less HTML. A reader with progress also
fetches about 0.4 KB per started workflow. A reader with bookmarks also downloads the catalog for
card summaries (4.1 KB at 30 workflows, 28.5 KB at 300), so at 30 workflows their total is about
the same as before: 88.9 KB against 88.6 KB. Local Chromium runs (three per route and viewport,
unthrottled loopback) show no visible change: worst LCP 80 ms before and 72 ms after, worst CLS
0.080 for both. Those figures are laboratory values, not field data.

## At 300 workflows

| | Phase 11 design | Phase 12 |
| --- | ---: | ---: |
| My Workflows HTML | 81,869 | 13,355 |
| Explore HTML | 17,462 | 8,092 |
| First search, before shards | about 70,100 | 33,395 |
| First search with every shard | about 70,100 | 57,494 |

The Phase 11 HTML figures come from its lab, which repeated text and so understates them. The
search figure was measured again with non-repeating text. All tiers, limits and what was not
measured: [SCALE_READINESS](../../development/SCALE_READINESS.md).

## Independent review

Four reviewers who wrote none of the code each took one area; another reviewer then tried to
refute each report. No blocker was found. Confirmed findings:

| Severity | Finding | Resolution |
| --- | --- | --- |
| Major | The data revision covered content only. Two partitions of the same content could be mixed and return wrong results. Not reachable at 30 workflows, which have no shards. | The revision is derived from the generated files; tests added. |
| Major | No browser test covered Phase 11 `?page=N` links after the redirect moved. | Added to the 300-workflow browser suite. |
| Minor | A connection returning during a failing request was ignored. | The request is repeated once. |
| Minor | A first failure could be announced as a repeated one. | Fixed. |
| Minor | A failed graph was not requested again when its session was recreated. | Fixed. |
| Minor | Focus skipped a problem that a retry uncovered. | Focus moves to that section. |
| Minor | Graph validation accepted two shapes the contract forbids. | Rejected. |
| Minor | A restored filtered Explore page lost focus. | Fixed. |
| Minor | The release gate accepted data files a browser could not read. | The gate opens them with the browser code. |
| Minor | SEARCH.md described the removed index. | Updated. |

Reviewer evidence: 60,000 random queries at 30, 100 and 300 workflows gave no difference in
results or order from the Phase 11 code; 1,500 random storage states were classified as before;
400 runs with random network failures and deployments never returned a partial result; 33
Explore URLs at two sizes were consistent; axe reported no violations in light and dark.

Two reviewers then checked the fixes: **PASS**, no open blocker or major. They reverted each fix
and confirmed that a test fails. They raised two minor points. The release gate now also compares
data values with the release catalog. Accepted as is: a filtered Explore page that failed to load
and is later restored with Back keeps showing the error until "Thử lại" is pressed.

A final independent review of the later changes and of this report: **PASS**, no blocker or major.
Its two documentation corrections are included.

## Commands and outcomes

Local, Node 24.24.0, Chromium. All exit 0.

| Command | Outcome |
| --- | --- |
| `pnpm check` | Lint, types, 286 unit tests, content, SVG, 64 browser tests, budgets, manifest, staging and public rehearsals: PASS |
| `pnpm scale:rehearse --browser` | 30, 100 and 300 workflows within budget; 11 browser tests at 300: PASS |
| `pnpm build:vercel` | 104 files, 154 routes, noindex |
| `pnpm security:audit` | No known vulnerabilities in either lockfile |
| Branch cleanup tests, Phase 0 suite | 2 tests; 40 unit and 5 browser tests, types, build, SVG: PASS |

Pull request CI, main CI, Vercel deployment, production smoke and branch deletion happen after
this file is written; their evidence is recorded in the pull request.

## Acceptance

All criteria in the phase specification are met by the evidence above, except the remote steps of
WTL-P12-005, which are recorded in the pull request.

## Limitations

- Two tabs working on the same workflow can still overwrite each other's progress. This existed
  before Phase 12 and is the main known risk to reader data.
- Every response is still `no-store`, so data is downloaded again on each page. Long-lived
  caching of hashed files needs an owner decision because it changes the Phase 9 policy.
- A page left open since before this release must be reloaded before search works.
- At 300 workflows the catalog (28 KB) is most of the first search and is the next thing to split.
- Not tested: real networks, other browsers, screen readers, or a real deployment above 30.
