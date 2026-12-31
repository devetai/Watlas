# ADR-022: CSS total of 28 KiB, page limit unchanged

Status: Accepted by the project owner on 29 December 2026. In force on `release/watlas-v2` since Phase 19.5, by a decision of 30 December 2026; how CSS is counted is in
[ADR-025](ADR-025-css-accounting.md).

## Context

ADR-016 allows 8 KiB gzip of CSS on a page and 12 KiB for all files together. Today two files hold 8,113 bytes, and a workflow page loads both.

The design of Phase 19.3 gives each page type its own composition. Measured with
[css-split.mjs](../design/mockups/css-split.mjs), gzip, font rules included:

| Page type | Bytes |
| --- | ---: |
| Home | 7,005 |
| Explore | 7,106 |
| Collections | 6,465 |
| Guides | 5,117 |
| Workflow with map and workspace | 8,048 |
| My workflows | 5,406 |
| About | 4,718 |
| **All files together** | **23,673** |

Everything in one file would be 15,876 bytes: over the old total, and almost twice the page limit for every reader. So the old total and small
pages exclude each other for this design. The total does not slow down a visit; the page limit does.

## Decision

- CSS a page loads: **8 KiB gzip, unchanged**.
- All CSS files of the site: **28 KiB gzip**, before 12 KiB. Since 31 December 2026: **40 KiB**, and 10 KiB for a page, see [ADR-027](ADR-027-play-and-room.md).
- No other budget changes: HTML, JavaScript, search data, raw size, number of files and routes, build time.

Conditions before `cssGzipTotal` in `scripts/quality/scale-budgets.mjs` is changed:

1. The built site, not the mockup, is measured for rules that stand in more than one file, and each repetition has a reason.
2. Unused rules are removed; the check covers every page type and state.
3. Each page type loads only its own file and the shared one. Search, dialogs and the large map load when they are needed.
4. The results are added to this record.

State after Phase 19.4: **not met, so the number in the check stays 12 KiB.** No page has moved. All CSS of version 2 is 21,347 bytes, measured by the independent
reviewer. Real builds of test pages show that Astro writes small files into the HTML, where the check does not count them; counted in full, the workflow page
has 9,313 bytes without grouping and 7,838 in one file. The [migration plan](../design/DESIGN_SYSTEM_MIGRATION.md) names what must be decided first.

## Alternatives

- **Keep 12 KiB:** remove page types or states from the design. The reader gains nothing.
- **One file for all:** smaller in total, breaks the page limit on every page.
- **Raise the page limit:** slower first view. Refused.

## Consequences

About 5 KiB of room remains for later parts. A growing total no longer shows a growing page; the page limit alone guards that, so it must stay
strict. The workflow page has 144 bytes left and depends on [ADR-023](ADR-023-diagram-architecture.md): its number holds only without the CSS of
React Flow.
