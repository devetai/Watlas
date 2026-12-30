# Phase 19.5 report: homepage and global navigation

Status: **On `release/watlas-v2` at 58a8492, CI green on 30 December 2026.** The owner decided to merge without a pull request. Production keeps the old look until Phase 19.10. Phase 19.6 has not begun and needs its own authorization.

## Delivered

- **Home**, `/` and `/en/`, in the approved design: headline, search, one real workflow of each field drawn as a route, featured workflows, fields with their topics, learning paths
  (Vietnamese), collections with drawn covers, guides. Unfinished work appears in the opening.
- **Frame** for version 2 pages: header, phone menu, search panel, theme, language, footer. The other pages keep the old look until their own phase.
- **Featured workflows** stand in `apps/web/src/content/home.json`; a test stops the build when an entry does not exist.
- **Fonts** Newsreader and Be Vietnam Pro from the site itself, with Vietnamese letters and their licenses in the notices.
- **Browser tests in CI**, CSS inside HTML counted, a safe command to remove a merged branch.
- Decisions: [ADR-024](../../decisions/ADR-024-watlas-v2-branch.md) branch, [ADR-025](../../decisions/ADR-025-css-accounting.md) CSS, [ADR-026](../../decisions/ADR-026-browser-tests.md) browser tests and axe-core.

Pictures of the final state: [evidence](../../design/evidence/phase-19.5/), for example [computer](../../design/evidence/phase-19.5/home-vi-1440-light.webp),
[phone](../../design/evidence/phase-19.5/home-vi-390-light.webp), [search panel](../../design/evidence/phase-19.5/search-vi-1440-light.webp).

## Decisions of the owner carried out

| Decision | Done |
| --- | --- |
| `font-src 'self'` | Added; every other directive is as before, and a test holds the exact list |
| axe-core 4.14.1 | Exact version, development only; a test refuses it in the site |
| Ctrl+K, on macOS Cmd+K, Escape closes | Done; not while typing in a field, no "/" |

## CSS and other limits

Gzip bytes of the Vietnamese build. CSS inside HTML is counted since this phase.

| | Before | Now | Limit |
| --- | ---: | ---: | ---: |
| CSS of Home | not the heaviest page | 8,154 | 8,192 |
| CSS of a workflow page, counted in full | 8,330 | 8,099 | 8,192 |
| CSS of the site | not counted in full | 17,193 | 28,672 |
| Script of Home | 84,357 | 89,021 | 94,208 |
| HTML, heaviest page | not listed | 14,985 | 18,432 |
| Size of the site, not packed | 5,606,342 | 5,715,021 | 5,767,168 |
| Files | 274 | 290 | 290 |

Of the CSS of Home, 8,088 bytes stand in one file and 66 inside the HTML. Nothing is loaded later and nothing was moved into scripts.

## Independent review

An agent that built nothing: **pass after repairs**, looks 8 of 10. One finding was blocking: Enter in the search panel could open a wrong page when nothing was found. Five should be
repaired: a notice out of view, lost focus in the panel, lost letters on a slow line, six fonts loaded ahead, two behaviors without a test. All are repaired with tests.
Of nine small ones, six are repaired; the others are the tight limits, the search on Enter and the shortcut that no button shows.
The reviewer has not seen the repairs.

In 58 of 60 pictures the old pages are equal to the last byte. The other two show the workflow diagram at a different start zoom, which the old build shows at times as well.

## Checks

On Windows with Chrome.

| Check | Result |
| --- | --- |
| Limits, release files, notices | Pass |
| Unit tests | 871 of 871 pass |
| Browser tests of the site | 212 of 212 pass |
| Browser tests of design system and map | 169 of 169 pass; 26 pictures were renewed after the reviewer had looked at each |
| 300 workflows, with browser tests | Pass before the review; CI repeats it |
| axe, WCAG 2.2 AA, both homes, light and dark | No fault |
| First paint on a slow line, phone, Vietnamese | 1.38 s; before the repair 1.65 s |
| Layout shift | 0.035 at most without work under way, 0.062 with it; limit 0.1 |

The first two runs in CI failed: the release checks did not know font files, and the browser tests waited for fonts of Windows that Linux does not have. Both were faults of the checks, not of the
site. Since then 212 tests of the site and 169 of the packages pass on Linux too.

## Different from the mockup

- Search runs on Enter, as today, not while typing. Results show no route and no number of steps: the search data do not hold them.
- Unfinished work shows how many steps are done, not the name of the step.
- Parts are smaller on computers, as the owner asked in Phase 19.4.
- "Recently updated" is absent: the content has no dates.

## Not tested

Screen reader, real phone, Safari, Firefox, real macOS. Visual regression is not enforced in CI: pictures are taken there for a person to look at until a Linux set is approved.

## Open points for the owner

1. **Hardly any room is left:** 38 bytes of CSS on Home and no further file. Phase 19.6 has to join files or remove old ones before it adds any.
2. **Slow lines:** the new fonts cost time. At 50 KB/s the reviewer measured 6.0 s until the search field can be used, 3.1 s in the old look.
3. **Shortcut:** no button shows "Ctrl K". It can be added.
