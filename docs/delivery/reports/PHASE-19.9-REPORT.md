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
| 12 | My workflows jumped on phones while it read what is stored (0.23 on a slow phone, limit 0.1) | P2 | Repaired, with a test: now 0 |
| 13 | The search closed again when it was opened right after closing | P3 | Repaired in `Dialog`, with a test |
| 14 | Field page at 768 px: lines break anew when the fonts come late (0.26) | P2 | **Open.** One width of several tried; see Speed |
| 15 | Slow phones wait over 4 seconds for the first text on two pages | P2 | **Open.** See Speed |
| 16 | Drawings of fields are cut at their edges | – | By design: the route goes on |
| 17 | Safe areas of phones with a notch | – | Nothing to do: the page does not ask for the area under the notch, so the browser keeps out of it. To confirm on a real phone |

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
| Chrome 159, Windows | Everything | 390 of 390 tests of the site, 172 of 172 of the design system and the map |
| Firefox 162, Windows, as installed | Layout, navigation, search, workspace, My workflows, home, collections; then by hand | Partly checked, see below |
| Chromium on Linux | CI | Read after the push; see CURRENT |
| Safari, real phones, screen readers | – | **Not checked.** Needs devices; stands before Phase 19.10 |

**Firefox.** The suite was written for Chrome, and its Firefox runs are not green. Each kind of failure that was followed up:

- Filling a field by the tool sends an event without the signs of typing, and the search did not hear it. Real typing, paste and cut were tried by hand and found the right results.
- The tool cannot switch scripts off or ask for reduced motion there: Firefox still says the opposite. With the real settings of Firefox both were tried and are right.
- The tool stood still for 5 to 11 seconds now and then, also on an empty page, while the page itself never paused. This explains time limits that were exceeded.
- `newCDPSession` exists only in Chromium.
- One real fault was among them: the lost focus, issue 2. Map, search, Back and the question before deleting were tried by hand after the repair.

The last run of layout, home and collections: 48 passed, 13 failed. Not followed up one by one, so **not checked** in Firefox: two tabs at the same time, axe, backup and import, and Explore in detail.

## Accessibility

Goal WCAG 2.2 AA; **no claim of conformance**.

- axe: no finding on all kinds of pages in both themes, at 390 and 1440 px. The reviewer once saw an empty table header on a field page that was still loading; it did not come again.
- Keyboard: order, visible focus, return of the focus from every dialog, no trap.
- Forced colors, text at 200%, 320 px and reduced motion were checked. Controls have 37.5 px with a mouse and 44 px with a finger.
- Contrast is measured on every kind of page in both themes.
- No screen reader and no person has tried it.

## Speed

In the laboratory, Chrome, worst of three cold visits. These are no numbers of real visits. A slow phone here has a processor four times slower and 1.5 Mbit/s with 560 ms delay.

| Slow phone, 390 px | Largest paint | Movement | Usable | Answer to a press |
| --- | ---: | ---: | ---: | ---: |
| Home | 3.9 s | 0 | 5.4 s | 432 ms |
| Explore | 3.1 s | 0.007 | 4.6 s | 152 ms |
| Workflow | 3.1 s | 0 | 4.9 s | **528 ms** |
| My workflows | **4.3 s** | 0 | 4.4 s | – |
| Limit of the project | 4.0 s | 0.1 | – | 500 ms |

Bold is over the limit. **6 of 12 measurements are over it**: these two, and at 1280 px Home (4.1 s), My workflows (4.3 s) and the start of a workflow in both languages (600 to 736 ms). On this computer without slowing down the
largest paint came after 0.3 to 1.1 s, and starting a workflow took 80 to 210 ms. The tool did not find the start button any more since Phase 19.7, so nobody had seen these numbers; it is repaired.

**What holds up the first text:** the page preloads its 6 to 8 font files, and Chrome waits for them. Tried and measured on Home:

| Way | First text | Movement |
| --- | ---: | --- |
| As it is: all faces, low priority, behind the style sheet | 3.7 s | 0 on Home |
| No preload | 1.4 s | up to 0.24 on a field page, 0.15 on a workflow at 320 px |
| All faces first in the head | 1.6 s | up to 0.29 on the English home page |

Text that jumps was judged worse than text that comes later, so nothing was changed. The way out is fewer faces or stand-in letters that fit better. That touches the approved typography and needs its own decision.

| gzip bytes unless told otherwise | Before | Now | Limit |
| --- | ---: | ---: | ---: |
| CSS of the largest page | – | 8,864 | 10,240 |
| CSS of the site | 34,067 | 33,537 | 40,960 |
| Script of Explore | 93,733 | 93,935 | 94,208 |
| Script of My workflows | 102,904 | 103,111 | 106,496 |
| Whole artifact, raw | 5,849,316 | 5,890,887 | 6,291,456 |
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
| Perceived performance | 8 | 7 | No layout shift; slow phones wait long for the first text. See Speed |
| Overall maturity | 6 | 8 | One product; trials with devices and users are missing |

## Review

An independent reviewer who built nothing of it: nothing in design or behavior blocks. Findings 7, 8, 10, 11 and the map in 5 come from there. Also repaired: a test that could pass on an empty list, and old sentences in comments and
documents. The reviewer has not seen the repairs.

## Tests

On Windows 11, Chrome 159, Node 24, on the final state unless told otherwise:

| Check | Result |
| --- | --- |
| Site in the browser | 390 passed |
| Design system and map in the browser | 172 passed. Four pictures were renewed after looking: the shade of code, and buttons that stand still with reduced motion |
| Unit tests | 900 passed outside the content pipeline. There, before the last repair of `Dialog`, 7 tests and one preparation failed as usual on this computer; nothing in it changed. Time limits, and Windows refuses symbolic links |
| 100, 300 and 2 x 100 workflows, with the browser at 300; also before that repair | Passed |
| Limits, manifest, secrets, licenses, SVG, content, types, lint | Passed |
| Test of the manifest | One failed: symbolic links on Windows |
| Rehearsal with public data | Passed |
| Private release and way back | **Not run** here: Linux only. CI runs them |

New: `polish.spec.ts` with widths, text at 200%, icon and letters, axe on the last two pages, reduced motion, phone lying down, code, quick closing and opening, and the calm of My workflows. Changed: tests that knew the old frame. The header of the
old pages had a link to the search of Home; its test now opens that address directly. On About and 404 controls are measured like everywhere with a mouse, 37.5 px instead of 44.

## Before the release (Phase 19.10)

Blocking:

- [ ] Order of the owner for Phase 19.10.
- [ ] Trial on a real phone, in Safari and with a screen reader, above all the map, search with a Vietnamese keyboard, and dialogs.
- [ ] CI and preview green on the commit that is released.
- [ ] Rehearsal of the release and of the way back, on Linux.

Advised:

- [ ] Look at the sharing images in a real message and at the icon in a light and a dark browser.
- [ ] Decide on a Linux baseline for pictures.
- [ ] Decide on fonts and the first text on slow phones (issues 14 and 15).
- [ ] More room in the limits before new content: 2 files and about 300 bytes of the Explore script are left.
- [ ] Measure speed on production after the release and compare with Phase 19.1.
- [ ] Read the production look once in both languages, then watch the address list of sharing services: they keep old images for days.
