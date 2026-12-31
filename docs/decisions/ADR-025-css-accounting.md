# ADR-025: CSS inside HTML counts

Status: Accepted by the project owner on 30 December 2026. Completes [ADR-022](ADR-022-css-budget.md).

## Context

Astro writes small style sheets into the HTML. The release check counted linked files only. A page could pass a limit of 8 KiB and send more.

## Decision

Limits: **8 KiB gzip for each page, 28 KiB for the site** (32 since 31 December 2026, [below](#32-kib-for-the-site)). All other limits stay, and CSS inside HTML also stays part of the HTML limit.

What `scripts/quality/scale-budgets.mjs` counts for one page, each file once:

| Part | How it is packed |
| --- | --- |
| Linked style sheets | gzip level 9, each file by itself, as it travels |
| Style sheets that the scripts of the page name | the same. Those that come after an act of the reader, for example with the search dialog, are shown apart and count too |
| Style blocks and style attributes in the HTML | joined into one text, then gzip level 9 |

The site total is the sum of all CSS files and of all different style blocks. Style attributes do not count there, because the security policy forbids them.

Packing inline CSS by itself gives more than its real share of a packed page. It is the careful side, and it does not depend on the words around it.

The check stops at `@import` in a built style sheet and at a style sheet that no page or script names: both would hide CSS from the count.

CSS is not moved into scripts to pass the limit. The report prints one line for each kind of page.

## Result at the start

The workflow page of today has 8,330 bytes: 8,113 in files and 217 inside the HTML. It was over the limit before anybody could see it.

Measured before Phase 19.5: moving the rules of the old Home out of the shared file brings it back below the limit; the number stands in the report of the phase.

**Build setting:** `build.inlineStylesheets` is `"never"`. Astro then writes no style sheet into the HTML, and the parts of a page are packed in one file.

**Two sheets for a page (Phase 19.6).** The bundler makes one sheet for each group of parts that the same pages share: 14 files, and pages load parts of others. A build step
(`apps/web/pack-styles.mjs`) packs them into the frame, which many pages share, and one sheet for each area; Home is one whole sheet. No rule is lost or added, and each page keeps the order of its sheets. Where the bundler gives two pages of an area opposite orders, the first decides: parts must not depend on the order of files. One whole sheet for every
area would need less per page but about 39 KB for the site.

The same step gives custom properties short names, the same in every sheet, except those that a script or a page names. The source keeps the long names; about 4% of the packed size.

- *First view:* the style sheet is in the head and blocks the first paint as before. A page has one or two such files.
- *Security policy:* fewer style hashes. The only block left is the one Astro writes for its islands.
- *Cache:* a style sheet is kept for a year under a name that holds its content. In the HTML it was sent again with each page.
- *Look, hydration, pages without script:* the same rules in the same order; the browser tests compare the old pages.

## 32 KiB for the site

Accepted by the project owner on 31 December 2026, in Phase 19.7. Later the same day [ADR-027](ADR-027-play-and-room.md) set 40 KiB for the site and 10 KiB for a page.

The page of a workflow holds two views, the description and the workspace, and the frame. In two sheets it needs about 1,000 bytes more than in one, because sheets are
packed apart. As one whole sheet, like Home, it fits; but then it repeats the frame, and the site total passes 28 KiB. No reader downloads that total.
Measured numbers stand in the [report of the phase](../delivery/reports/PHASE-19.7-REPORT.md).

When the last pages of the old look have moved, about 3 KB of old rules go. The total is then measured again, and a lower limit is proposed if the site fits it.

## Alternatives

- **Count the difference of the packed page with and without its CSS:** nearer to the truth, but the number of a page changes with its text.
- **One text of all CSS of a page:** smaller numbers than a reader downloads, because files are packed apart.
