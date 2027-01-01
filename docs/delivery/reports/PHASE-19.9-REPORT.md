# Phase 19.9 report: responsive, dark mode and motion polish

Status: **Ready for review by the owner.** The work goes to `release/watlas-v2`. Production keeps the old look until Phase 19.10, which has not begun and needs its own authorization.

## Delivered

- **One look everywhere.** About and the page for a missing address were the last old pages. `Shell.astro`, `site.css`, `Theme`, `Metadata`, `DiscoveryList` and the tokens and primitives of version 1 are deleted.
- **Icon and sharing images** with the mark and the route. There was no icon before. The icon is a plain W in the outline of the mark, because the cuts of the mark fill in at 16 px.
- **Answers of controls:** press, hover, progress; dialogs and messages rise for 240 ms. No library. With reduced motion nothing moves.
- **Code blocks** show a shade where a line goes on.
- **A phone lying down** gives search and map the whole screen.
- **Firefox** keeps the keyboard focus after the map or the search closes.

Pictures: [evidence](../../design/evidence/phase-19.9/). Rules: [Motion](../../design/DESIGN_SYSTEM.md#motion).

## Issues

P1 is a fault for readers, P2 an inconsistency or lesser fault, P3 polish.

| # | Issue | Level | State |
| --- | --- | --- | --- |
| 1 | About and 404 in the old look ([before](../../design/evidence/phase-19.1/notfound-1440-light.webp), [now](../../design/evidence/phase-19.9/404-1440-light.webp)) | P1 | Repaired |
| 2 | Firefox: closing the map or the search left the focus at the top of the page when the address had a `#` | P1 | Repaired in `lib/step-back.ts` |
| 3 | No icon; sharing images with the old mark (W19-21) | P2 | Repaired |
| 4 | Long code lines were cut without a sign ([now](../../design/evidence/phase-19.9/workspace-1280-light.webp)) | P2 | Repaired |
| 5 | Phone lying down: search showed two results, the map three steps ([now](../../design/evidence/phase-19.9/search-844-dark.webp)) | P2 | Repaired |
| 6 | English on 404 was one line at the end (W19-17) | P2 | Repaired: a section of its own |
| 7 | A press and a hover still jumped with reduced motion | P2 | Repaired, with a test |
| 8 | Two closes of the search in the same moment left the page. Only a script could do it | P3 | Repaired, with a test |
| 9 | Dialogs, messages and presses had no answer (W19-41) | P3 | Repaired |
| 10 | Forced colors: a code block has no shade | P3 | Kept: cut letters are the sign there |
| 11 | English pages share the image with Vietnamese words | P3 | Kept: two or more files, and two are left in the limit |
| 12 | Drawings of fields are cut at their edges | – | By design: the route goes on |
| 13 | Safe areas of phones with a notch | – | Nothing to do: the page does not ask for the area under the notch, so the browser keeps out of it. To confirm on a real phone |

The code names colors only in the files of tokens, and all durations are tokens.

## Visual check

| Screen | Widths by script | Seen by eye |
| --- | --- | --- |
| Home, search, Explore, fields, collections, guides, workflow, workspace, My workflows, About, 404; 14 Vietnamese and 10 English addresses | 26 widths from 300 to 2560 px: nothing wider than the screen, no cut text | 390, 768, 1440, 2560, 844 x 390; light and dark |
| The same, in the tests from now on | 23 widths for 16 addresses, and text at 200% at 390 px | |

States seen: loading, empty, error, damaged, storage closed, no JavaScript (Phases 19.6 to 19.8), and search, menu, filters, questions and messages.

## Browsers

| Browser | What ran | Result |
| --- | --- | --- |
| Chrome 159, Windows | Everything | @CHROME@ |
| Firefox 162, Windows, as installed | @FF@ | |
| Chromium on Linux | CI | @CI@ |
| Safari, real phones, screen readers | – | **Not checked.** Needs devices; stands before Phase 19.10 |

**Firefox.** The suite was written for Chrome, and its Firefox runs are not green. Each kind of failure that was followed up:

- Filling a field by the tool sends an event without the signs of typing, and the search did not hear it. Real typing, paste and cut were tried by hand and found the right results.
- With scripts switched off by the tool, Firefox still says that scripts are on. The look without scripts is therefore not proved there.
- The tool stood still for 5 to 11 seconds now and then, also on an empty page, while the page itself never paused. This explains time limits that were exceeded.
- `newCDPSession` exists only in Chromium.
- @FOCUS@

What was not followed up one by one counts as not checked: the details of backup and import, and collections, home and discovery in Firefox.

## Accessibility

Goal WCAG 2.2 AA; **no claim of conformance**.

- axe: no finding on all kinds of pages in both themes, at 390 and 1440 px.
- Keyboard: order, visible focus, return of the focus from every dialog, no trap.
- Forced colors, text at 200%, 320 px and reduced motion were checked. Controls have 37.5 px with a mouse and 44 px with a finger.
- Contrast is measured on every kind of page in both themes.
- No screen reader and no person has tried it.

## Speed

@SPEED@

| gzip bytes unless told otherwise | Before | Now | Limit |
| --- | ---: | ---: | ---: |
| CSS of the largest page | @ | 8,864 | 10,240 |
| CSS of the site | 34,067 | 33,484 | 40,960 |
| Script of Explore | 93,733 | 93,899 | 94,208 |
| Script of My workflows | 102,904 | 103,060 | 106,496 |
| Whole artifact, raw | 5,849,316 | 5,899,455 | 6,291,456 |
| Files | 297 | 298 | 300 |

## Pictures to compare with

The pictures of the design system are compared on Windows with pictures made on Windows. **There is no approved Linux baseline**, so CI takes pictures and compares nothing. This is not counted as passed. Whole pages are
checked by measurements and by eye, not by pictures.

## Scorecard

The same 16 areas and the same scale as in [Phase 19.1](../../design/redesign/DESIGN_SCORECARD.md). The scores are those of the independent reviewer, not of the makers. 9 and 10 need a study with users.

| Area | 19.1 | Now | Evidence |
| --- | ---: | ---: | --- |
| Brand identity | 3 | 8 | Route and mark run through pages, images and icon; the icon is simplified |
| Visual aesthetics | 4 | 8 | Calm and distinctive at every width seen |
| Typography | 3 | 8 | Own fonts, accents intact, clear roles |
| Color system | 5 | 8 | Three field colors, red only for "here"; no contrast finding |
| Layout | 5 | 8 | Nothing past the edge at 10 sizes; 2560 px is roomy |
| Visual hierarchy | 4 | 8 | One main action per screen; the Explore list is dense |
| Component consistency | 6 | 8 | Same frame, buttons and sheets everywhere |
| Content readability | 6 | 8 | Lines of about 41rem, generous line height |
| Navigation | 6 | 8 | Current page is clear; focus and Back behave |
| Workflow experience | 7 | 8 | Map, step and checklist together; the map is cramped on a phone lying down |
| Search experience | 5 | 8 | Groups, shareable address, full screen on phones |
| Mobile experience | 5 | 7 | Sound at 320 and 390 px; long pages, no real device tried |
| Dark mode | 7 | 8 | Own layers and field colors, no flash |
| Accessibility | 7 | 8 | axe and keyboard good; no screen reader |
| Perceived performance | 8 | 7 | No layout shift; the reviewer measured beside a running test. See Speed |
| Overall maturity | 6 | 8 | One product; trials with devices and users are missing |

## Review

An independent reviewer who built nothing of it: nothing in design or behavior blocks. Findings 7, 8, 10, 11 and the map in 5 come from there. Also repaired: a test that could pass on an empty list, and old sentences in comments and
documents. The reviewer has not seen the repairs.

## Tests

@TESTS@

## Before the release (Phase 19.10)

Blocking:

- [ ] Order of the owner for Phase 19.10.
- [ ] Trial on a real phone, in Safari and with a screen reader, above all the map, search with a Vietnamese keyboard, and dialogs.
- [ ] CI and preview green on the commit that is released.
- [ ] Rehearsal of the release and of the way back, on Linux.

Advised:

- [ ] Look at the sharing images in a real message and at the icon in a light and a dark browser.
- [ ] Decide on a Linux baseline for pictures.
- [ ] More room in the limits before new content: 2 files and about 300 bytes of the Explore script are left.
- [ ] Measure speed on production after the release and compare with Phase 19.1.
- [ ] Read the production look once in both languages, then watch the address list of sharing services: they keep old images for days.
