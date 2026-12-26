# Scaling the static library

The published corpus is 30 reviewed workflows. The platform is measured and budgeted up to
300 ([ADR-016](../decisions/ADR-016-scalability-budgets.md)). A larger corpus has no tier:
the release check fails until new limits are measured and reviewed.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm release:budget` | Checks `apps/web/dist` against the tier of the published catalog: 30, 100 or 300, the smallest that fits. |
| `pnpm scale:rehearse` | Builds and measures 30, 100 and 300 workflows. Pass one size to run only that one. |
| `pnpm scale:rehearse --browser` | Also tests the 300 build in Chromium (port 4330). Runs in PR and main CI. |

Both use the same limits (`scripts/quality/scale-budgets.mjs`) and the same content checks
(`scripts/quality/release-contract.mjs`). Set `WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1` only
where a local container cannot run the Chromium sandbox; CI ignores it.

## How the lab works

- Each size is imported from a temporary Git repository by the reviewed importer, then built
  by the real Astro build. 30 is the published corpus, unchanged.
- Larger sizes reuse the reviewed graphs and step content, but titles, summaries and aliases
  are drawn from the words of the reviewed corpus. Phase 11 repeated the original text.
  Repetition compresses unusually well, so it reported a 42.7 KB index at 300 where
  non-repeating text gives about 70 KB.
- Temporary directories are always removed. The lab fails if `content-release`,
  `release.json` or `generated/catalog.json` changed.
- Lab IDs start with `lab-workflow-`. The release check rejects that text in the catalog and
  in every built file; the manifest rejects it in every path.

## Per visit (gzip level 9, bytes)

Measured on 26 December 2026 with the Phase 12 search, dashboard and Explore changes combined.

| Budget | 30: measured / limit | 100: measured / limit | 300: measured / limit |
| --- | ---: | ---: | ---: |
| Largest HTML, except dashboard | 9,889 / 18,432 | 9,938 / 18,432 | 9,958 / 18,432 |
| My Workflows HTML | 5,171 / 18,432 | 7,399 / 18,432 | 13,355 / 18,432 |
| Largest Explore HTML | 7,378 / 9,728 | 8,033 / 9,728 | 8,092 / 9,728 |
| JavaScript: home | 73,680 / 94,208 | same | same |
| JavaScript: Explore | 77,228 / 94,208 | same | same |
| JavaScript: workflow | 178,893 / 204,800 | same | same |
| JavaScript: My Workflows | 79,698 / 94,208 | same | same |
| CSS, largest page | 7,075 / 8,192 | same | same |
| First search: catalog + core | 9,032 / 12,288 | 21,921 / 26,624 | 33,395 / 40,960 |
| Largest search shard | none / 0 | none / 2,560 | 2,096 / 2,560 |
| First search + every shard | 9,032 / 12,288 | 21,921 / 26,624 | 57,494 / 69,632 |
| Catalog | 4,064 / 4,864 | 10,706 / 12,800 | 28,466 / 34,816 |
| Largest execution file | 421 / 512 | 425 / 512 | 427 / 512 |

JavaScript counts what the built HTML loads: islands, their renderer and module scripts, with
all static imports. Chunks behind `import()` are reported separately (7–9.5 KB, mostly the
search engine) and have no limit of their own; the JavaScript total covers them.

## Per build

| Budget | 30: measured / limit | 100: measured / limit | 300: measured / limit |
| --- | ---: | ---: | ---: |
| All JavaScript, gzip bytes | 197,044 / 235,520 | same | same |
| All CSS, gzip bytes | 7,075 / 12,288 | same | same |
| Raw bytes | 1,992,415 / 2,621,440 | 4,769,488 / 5,767,168 | 12,660,546 / 15,360,000 |
| Files | 104 / 120 | 249 / 290 | 677 / 800 |
| Deployment routes | 154 / 180 | 374 / 440 | 1,015 / 1,200 |
| Astro build time, lab only | 1.1 s / 60 s | 1.4 s / 90 s | 2.1 s / 120 s |

The 30 columns come from the lab build; the published build can differ by a few bytes. My
Workflows also downloads the catalog when it shows a bookmark or a workflow with a problem.

## Why these limits

- **Kept, never raised:** 18 KiB HTML, 230 KiB JavaScript and 12 KiB CSS in total, 2,560 KiB raw
  at 30, and 12 KiB for the first search at 30 (the cap of the former single index).
- **New limits:** about 15–25% above the measurement, rounded. Pages, JavaScript, CSS and
  execution files get one limit for all tiers because they should not grow with the library.
- **Shards:** 0 at 30 means the index must stay in one file. At 100 it still does; the limit
  only matters if a real corpus crosses the threshold in ADR-013.
- **Routes:** counted by the code that generates the deployment. Vercel documents 2,048 routes
  per deployment, so 300 workflows use about half.
- **Build time:** a coarse ceiling that catches a hang, not a performance target.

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

Search time from submit to rendered results was 30 ms p50 and 42 ms p95 on a cold page, and
6 ms and 15 ms once data was in memory. This is one local run over loopback; the catalog and
core start loading when the field gets focus. Only a 1,500 ms ceiling is enforced.

## Not measured

- Real networks, slower devices, and browsers other than Chromium.
- A real Vercel deployment of 100 or 300 workflows, its upload time or its smoke test. The
  production smoke has a 120-second limit in total and needs review before a larger release.
- Independently written content at 100 or 300. Step content and graphs repeat in the lab. That
  hardly affects per-visit figures, but real raw totals can differ.

## Before publishing more than 30 workflows

1. Import only reviewed content; keep graph, MDX, ID and progress compatibility checks.
2. Run `pnpm check` and `pnpm scale:rehearse --browser`. The lab stops when the published
   corpus is no longer 30, so its sizes and limits must be reviewed first.
3. Compare the real figures with the tier. Change a limit only with new measurements.
4. If the first search is too large at 300, split the catalog next: it is most of the download.
