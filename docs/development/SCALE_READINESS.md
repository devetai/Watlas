# Scaling the static library

The published corpus is 100 reviewed workflows. The platform is measured and budgeted up to
300 ([ADR-016](../decisions/ADR-016-scalability-budgets.md)). A larger corpus has no tier:
the release check fails until new limits are measured and reviewed.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm release:budget` | Checks `apps/web/dist` against the tier of the published catalog: 30, 100 or 300, the smallest that fits. |
| `pnpm scale:rehearse` | Builds and measures the published library and every larger tier. Pass one size to run only that one. |
| `pnpm scale:rehearse --browser` | Also tests the 300 build in Chromium (port 4330). Runs in PR and main CI. |

Both use the same limits (`scripts/quality/scale-budgets.mjs`) and the same content checks
(`scripts/quality/release-contract.mjs`). Set `WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1` only
where a local container cannot run the Chromium sandbox; CI ignores it.

## How the lab works

- Each size is imported from a temporary Git repository by the reviewed importer, then built
  by the real Astro build. The smallest size is the published corpus, unchanged.
- Larger sizes reuse the reviewed graphs and step content, but titles, summaries and aliases
  are drawn from the words of the reviewed corpus. Phase 11 repeated the original text.
  Repetition compresses unusually well, so it reported a 42.7 KB index at 300 where
  non-repeating text gives about 70 KB.
- Temporary directories are always removed. The lab fails if `content-release`,
  `release.json` or `generated/catalog.json` changed.
- Lab IDs start with `lab-workflow-`. The release check rejects that text in the catalog and
  in every built file; the manifest rejects it in every path.

## Per visit (gzip level 9, bytes)

Measured on 27 December 2026 with the compact formats of
[ADR-017](../decisions/ADR-017-compact-wire-data.md). 100 is the real library; 300 is synthetic. The 30
limits still apply to a library of that size; its last measurement is in the
[Phase 12 report](../delivery/reports/PHASE-12.md).

| Budget | 30: limit | 100: measured / limit | 300: measured / limit |
| --- | ---: | ---: | ---: |
| Largest HTML, except dashboard | 18,432 | 13,048 / 18,432 | 13,169 / 18,432 |
| My Workflows HTML | 18,432 | 8,076 / 18,432 | 15,189 / 18,432 |
| Largest Explore HTML | 9,728 | 8,970 / 9,728 | 9,402 / 9,728 |
| JavaScript: home | 94,208 | 73,983 / 94,208 | same |
| JavaScript: Explore | 94,208 | 78,095 / 94,208 | same |
| JavaScript: workflow | 204,800 | 179,269 / 204,800 | same |
| JavaScript: My Workflows | 94,208 | 80,166 / 94,208 | same |
| CSS, largest page | 8,192 | 7,075 / 8,192 | same |
| First search: catalog + core | 12,288 | 16,312 / 26,624 | 39,907 / 40,960 |
| Largest search shard | 0 | 1,953 / 2,560 | 1,955 / 2,560 |
| First search + every shard | 12,288 | 26,329 / 26,624 | 67,583 / 69,632 |
| Catalog | 4,864 | 12,557 / 12,800 | 33,628 / 34,816 |
| Largest execution file | 512 | 454 / 512 | 461 / 512 |

JavaScript counts what the built HTML loads: islands, their renderer and module scripts, with
all static imports. Chunks behind `import()` are reported separately (7–10 KB, mostly the
search engine) and have no limit of their own; the JavaScript total covers them.

## Per build

| Budget | 30: limit | 100: measured / limit | 300: measured / limit |
| --- | ---: | ---: | ---: |
| All JavaScript, gzip bytes | 235,520 | 198,536 / 235,520 | same |
| All CSS, gzip bytes | 12,288 | 7,075 / 12,288 | same |
| Raw bytes | 2,621,440 | 4,895,325 / 5,767,168 | 12,683,357 / 15,360,000 |
| Files | 120 | 269 / 290 | 691 / 800 |
| Deployment routes | 180 | 408 / 440 | 1,042 / 1,200 |
| Astro build time, lab only | 60 s | 1.5 s / 90 s | 2.8 s / 120 s |

My Workflows also downloads the catalog when it shows a bookmark or a workflow with a problem.

## Why these limits

- **Kept, never raised:** 18 KiB HTML, 230 KiB JavaScript and 12 KiB CSS in total, 2,560 KiB raw
  at 30, and 12 KiB for the first search at 30 (the cap of the former single index).
- **New limits:** about 15–25% above the Phase 12 lab measurement, rounded. The real library
  now uses 98% of the catalog limit and 99% of the search limit at 100. Pages, JavaScript, CSS and
  execution files get one limit for all tiers because they should not grow with the library.
- **Shards:** 0 at 30 means the index must stay in one file. The real 100 library has six.
- **Routes:** counted by the code that generates the deployment. Vercel documents 2,048 routes
  per deployment, so 300 workflows use about half.
- **Build time:** a coarse ceiling that catches a hang, not a performance target.

## Languages

Every language is measured on its own against the tier of its own number of workflows; shared JavaScript and CSS count
in full for each ([ADR-021](../decisions/ADR-021-languages.md)). `pnpm scale:rehearse languages` builds 100 workflows in
two languages, with a synthetic second one, and applies the same checks:

| 28 December 2026 | Vietnamese only | 13 in English (real pilot) | 100 in English (synthetic) |
| --- | ---: | ---: | ---: |
| Pages | 139 | 166 | 277 |
| Files | 278 | 307 | 423 |
| Raw bytes, whole artifact | 5,597,389 | 6,270,976 | 9,423,093 |
| Deployment routes, documented limit 2,048 | 419 | 475 | 702 |
| English: first search, gzip | – | 3,994 | 14,499 |
| English: catalog, gzip | – | 1,937 | 10,839 |

The second language costs every reader about 3.5 KB of gzip JavaScript, because both dictionaries are bundled, and adds no
other data to a Vietnamese visit. A shared file for React and the small texts of every page won back part of it, with
four files and preload links less:

| gzip | Before Phase 18 | Now | Limit |
| --- | ---: | ---: | ---: |
| JavaScript, home | 81,892 | 84,284 | 94,208 |
| JavaScript, My Workflows | 85,240 | 87,784 | 94,208 |
| All JavaScript | 208,494 | 215,583 | 235,520 |
| Largest Explore HTML at 300 | 9,724 | 9,694 | 9,728 |

My Workflows has room for one more language at this rate; then the dictionaries must be split. A library of 300 with a second
language adds about 36 bytes of `hreflang` to Explore pages, slightly more than is left there: review that page before then.

## Browser check at 300

- Without JavaScript, following "Trang sau" visits every workflow exactly once, in the whole
  library and in each domain.
- Phase 11 `?page=N` links and filters added to a static page reach the right route.
- Opening Explore requests no search or catalog data.
- 18 queries (accents, typos, single letters, no match) return the same links in the same order
  as a frozen Phase 11 index, and request only the catalog, the core and the shards they need.
- A blocked shard shows an error and no results; retry recovers.
- Filters, pagination, reload, back and forward agree with the catalog.
- My Workflows requests no execution file without progress and exactly three for three sessions.

Search time from submit to rendered results was 28 ms p50 and 43 ms p95 on a cold page, and
6 ms and 15 ms once data was in memory. This is one local run over loopback; the catalog and
core start loading when the field gets focus. Only a 1,500 ms ceiling is enforced.

## Not measured

- Real networks, slower devices, and browsers other than Chromium.
- A real Vercel deployment of 300 workflows, its upload time or its smoke test. The production
  smoke has a 120-second limit in total and needs review before a larger release.
- Independently written content at 300. The step to 100 showed why it matters: real entries
  were richer than the lab assumed and three limits failed until ADR-017.

## Before publishing more than 100 workflows

1. Import only reviewed content; keep graph, MDX, ID and progress compatibility checks.
2. Run `pnpm check` and `pnpm scale:rehearse --browser`.
3. The 101st workflow selects the 300 tier. Review whether readers should pay more for the
   first search, or split the catalog, which is most of that download.
4. Compare the real figures with the tier. Change a limit only with new measurements.
