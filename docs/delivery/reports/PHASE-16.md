# Phase 16 — SEO and growth

Date: 27 December 2026. Base `7fb9782`. [Scope](../phases/phase-16.md). The site is still noindex.
No measurement, data collection, new dependency, raised budget, license or host setting changed.

## Findings and changes

| Found | Now |
| --- | --- |
| The indexing switch was not usable: the host output always sent `noindex`, and CI and production check assumed it | One committed switch, tested open and closed; still closed |
| Collections were a title, a sentence and a list; workflows did not link to them | Eight pillar pages, links in both directions and between collections |
| Nine collections had English names | Vietnamese names; the English ones still find them |
| Shared links had no image, and no way to copy a clean address | Four images; a copy button without query or tracking parts |
| Uniqueness was exact text only; nothing checked links or `h1` | Page contract covers near duplicates, links, orphans, `h1`, social data, JSON-LD |
| `/vi/` and `/vi/workflows/` were errors | Permanent redirects, with rules for future address changes |
| A missing featured workflow would leave a silent gap | The build stops |

The save button now keeps its place while the page loads, which removes a jump on phones.

Pillar texts were written from the full workflows and then checked sentence by sentence by a second
reviewer. Workflow texts, IDs, graphs and saved progress did not change.

Documents: [architecture](../../architecture/SEO.md),
[launch gate, checklist, monitoring, options](../../development/SEARCH_LAUNCH.md).

## Evidence

| Check | Result |
| --- | --- |
| Unit tests; browser tests | 635 passed; 123 passed |
| Indexed variant on synthetic `example.com`: build, contract, budgets, host output, smoke | Pass |
| Page contract, noindex and indexed | 139 pages each |
| Budgets, unchanged limits | Workflow scripts 180 of 200 KiB, CSS 8,087 of 8,192 bytes, search 26,388 of 26,624, catalog 12,582 of 12,800, files 275 of 290 |
| Scale rehearsal at 100 and 300 workflows | Pass; largest Explore page 9,302 and 9,724 of 9,728 bytes |
| Rollback rehearsal from and to v0.15.1 | Pass, saved progress kept |
| Whole release gate, host build and reproducible build in a copy with the switch open | Pass, 123 browser tests |
| Secret scan | None |

An Explore page grew by the image metadata. The space came from simpler markup of the list, not from a
higher limit. Four bytes are left at 300 workflows.

## Independent review

Three reviewers looked at the switch, at what readers get, and at content and documents, in their own
copies. None would have merged the first version. Corrected:

- A variable set at Vercel could have opened the site without a commit. It now stops the build
  ([ADR-019](../../decisions/ADR-019-committed-indexing-policy.md)).
- With the switch open, tests of the closed parts failed. They now run on a closed build. The whole release
  gate was run once in a copy with the switch open.
- The copy button lacked its styles on collections, showed without JavaScript, and stayed silent when used
  twice.
- Rebuilding an indexed release for the production check, the release record and the reproducibility check lacked the host setting
  that indexing needs. Found by the gate run with the switch open and by a second review; a test now covers every
  workflow.
- One launch instruction promised too much about going back; one pillar page left out two links.

## Limits

- No search result, ranking or click can be predicted or measured before the site is indexed.
- Google's Rich Results Test and the previews of social networks were not run: they need an indexable or
  crawlable page. `robots.txt` blocks networks that obey it.
- One image per domain, not per workflow, because of the file limit. Search data stands at 99% and
  catalog data at 98% of the reviewed limits.
- The owner's companion repository was not reachable. The changed `discovery.json` was committed in a
  local copy rebuilt from the pinned snapshot, as in Phase 13, so that revision exists only there. The
  owner's copy needs this file and the optional `sections` field.
- The browser test "retries by itself when the connection returns" failed once and then passed 85 times in
  a row. This phase changed neither that test nor the code it covers; the cause was not found.
- Not tested on real phones, Safari or Firefox.

## Waiting for the owner

Indexing and rights, Search Console, a feedback channel, measurement.
