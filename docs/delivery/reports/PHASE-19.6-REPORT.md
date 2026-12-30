# Phase 19.6 report: Explore, search, collections and guides

Status: **Ready for review by the owner.** The work goes to `release/watlas-v2`. Production keeps the old look until Phase 19.10. Phase 19.7 has not begun and needs its own authorization.

## Delivered

- **Explore** and the three fields: title, search, fields with counts, five filters in one line (a disclosure on phones), conditions that can be removed one by one, sort, list, pages. A field also has facts, a cover
  drawn from its own workflows, its topics, workflows to see first and collections.
- **Search panel** (Ctrl+K, on macOS Cmd+K): workflows, collections and guides in groups, keys, retry. A list never stands under other words, and an incomplete result is never called complete.
- **Collections:** a path is a line with an order, a collection has a cover. Each path shows the route of every workflow beside its number.
- **Guides:** a drawing that teaches the signs, sections as links, a page for reading with contents and anchors.
- **Bookmarks** work the same way in all lists and between tabs.
- **Room:** Astro's loader is one file instead of a copy in each page, style sheets are packed by area ([ADR-017](../../decisions/ADR-017-compact-wire-data.md), [ADR-025](../../decisions/ADR-025-css-accounting.md)).

Pictures: [evidence](../../design/evidence/phase-19.6/), for example [Explore](../../design/evidence/phase-19.6/explore-vi-1440-light.webp), [a field](../../design/evidence/phase-19.6/field-vi-1440-light.webp),
[a path](../../design/evidence/phase-19.6/path-vi-1440-light.webp), [Explore on a phone](../../design/evidence/phase-19.6/explore-vi-390-dark.webp).

## What did not change, and how it was checked

The independent reviewer compared with production:

| | Compared | Result |
| --- | --- | --- |
| Filters and addresses | 330 addresses in both languages: each filter alone, random mixes, unknown values, pages | Same workflows, order, count and final address |
| Ranking | 90 queries with and without accents, typos, several words | Same order |
| Collections | 26 | Same order |
| Bookmarks | A list saved by the old site | Shown everywhere, in step between tabs |

Taxonomy, content, contracts, storage and search ranking are untouched. New in the address is only `sort`.

## Limits

Vietnamese build, gzip bytes unless told otherwise.

| | After 19.5 | Now | Limit |
| --- | ---: | ---: | ---: |
| CSS of Explore | 3,300 | 8,096 | 8,192 |
| CSS of Home | 8,154 | 7,883 | 8,192 |
| CSS of the site | 17,193 | 27,559 | 28,672 |
| HTML of Explore | 9,332 | 9,508 | 9,728 |
| Script of Explore | 80,456 | 93,955 | 94,208 |
| Size of the site, not packed | 5,715,021 | 5,513,454 | 5,767,168 |
| Files | 290 | 289 | 290 |

## Independent review

An agent that built nothing: **pass after repairs**, nothing blocking, looks 8 of 10. Seven findings should be repaired and ten were small. All that should be repaired is repaired except the first open point below; the reviewer has not seen
the repairs. Among them: focus after a third press on a column, conditions of 44 px for a finger, seven behaviors without a test, two weak places in the packing of style sheets. Two tests that had failed
once each were repeated 30 times under load and did not fail again.

**Slow lines.** The fonts were loaded before the scripts, so the filters came late. Scripts go first now. Vietnamese pages at 390 px, median of three runs on a local server that follows the priorities of the browser:

| Field usable after | 19.5 | Before this repair | Now |
| --- | ---: | ---: | ---: |
| Explore, 50 KB/s | 2.9 s (old look) | 4.9 s | 3.0 s |
| Explore, 1.6 Mbit/s | 1.0 s (old look) | 1.4 s | 1.1 s |
| Home, 50 KB/s | 6.0 s | 5.7 s | 3.0 s |

A server that ignores priorities gains almost nothing. Whether the host follows them has not been measured.

## Checks

On Windows with Chrome.

| Check | Result |
| --- | --- |
| CI on Linux, first run | One test ran out of its 60 seconds: it scanned 45 pages in one go. It scans 16 now, still every page |
| Limits, release files, notices | Pass |
| Unit tests of packages and site | 883 of 883 pass |
| Browser tests of the site | 264 of 265 in the full run. The other test stopped its clock before the list stood; it waits now and passed with its three neighbors in 32 of 32 repeated runs |
| Browser tests of design system and map | 169 of 169 pass; 27 pictures were renewed after the reviewer or the lead had looked at each group |
| 300 workflows with browser tests | 11 of 11 pass |
| axe, WCAG 2.2 AA, new pages, light and dark, 390 and 1440 px | No fault |

## Different from the mockup

- No number of steps and no route in the list of Explore: the search data do not hold them. A summary stands there, as the brief asks.
- No view "Theo chủ đề": its CSS does not fit into the limit.
- Filters stand above the list and not in a sidebar: the approved mockup and the brief differ, the mockup was followed.
- No progress of a whole collection: nothing defines what it means.

## Not tested

Screen reader, real phone, Safari, Firefox, real macOS, a real Vietnamese input method (its events are simulated).

## Open points for the owner

1. **A missing loader file is silent.** If the shared script file does not arrive, a link such as `/vi/explore/?q=api` shows the whole library and "100 workflow" without a word. The repair is a few characters in the
   script of the page head, which changes its hash in the security policy. The owner has been asked.
2. **Little room is left** on Explore: 253 bytes of script, 96 of CSS, 220 of HTML, and one file for the site. My workflows has 213 bytes of script left.
3. **Density:** the summary takes two lines, so about seven workflows stand on the first screen at 1440 px instead of nine. One rule brings the short form back.
4. **Shortcut:** no button shows "Ctrl K".
