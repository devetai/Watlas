# Workflow map: results of the prototype

> Phase 19.4: the map is built in production code, `packages/diagram/src/map`, with its own tests. This prototype stays as evidence and is not changed any more.
> State today: [diagram architecture](../../architecture/diagram/README.md).

29 December 2026, after the independent review. Judged against [ACCEPTANCE_CRITERIA](ACCEPTANCE_CRITERIA.md), which was not changed. Nothing here is
in the site.

**In short:** the custom map (C) meets the twelve criteria as far as they were tested. Criterion 8 rests on our own checks and axe: **no screen
reader and no real phone was used.** The first version failed criterion 5; the review found that, not our checks. C saves 94 KiB of JavaScript on a
workflow page and draws faster than today's map.

Look at it: open [compare.html](compare.html) after `node docs/design/diagram-prototype/build.mjs`.

## What the review refuted

The first version of this report said that zoom and pan pass. That was wrong.

| Finding | Repair | Proof now |
| --- | --- | --- |
| On a phone the enlarged map trapped the reader: a swipe moved nothing, the top and "Vừa khung" were out of reach | The canvas is never taller than the free room and scrolls like any part of a page. At its end the movement goes on to the page or dialog. Own code only changes the scale and handles two fingers and the mouse | Real dialog, 390×664 and 390×844, real touches, three sessions |
| On a wide screen rows grew during a session and were cut without a scroll bar: 85 of 100 finished workflows at 1280×720 | The same | All 100 finished workflows at 720 and 768 px height and with 200% text: first and last row reached by wheel. Real page at 1280×720 and 1366×768 |
| The buttons were off the screen when the dialog opened | They stand above the map | In view in each of these states |
| Five deliberate errors were not noticed by the checks | Checks made stronger; C is tested without the styles of today's map, which had hidden one error | `can-fail.mjs`: 20 deliberate errors, all found. The second review tried five new ones and three were missed, see below |

One of our own errors in that list was not found either at first. It needed a harder graph, which is now part of the generated set.

**Still missed by the checks**, found by the second review and to be added before production: a branch without a step loses "Nhánh không chọn"; the spoken
name gives the wrong question for a branch; zooming out on a phone no longer ends in the whole map. The review found the code itself right on the
last two, for the cases it looked at.

## The twelve criteria, candidate C

| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Layout | Pass | `layout.mjs`: 134 graphs (113 real, 21 generated) at 3 widths, 2,011 checks, 0 failed. Each connection is followed from step to step and must keep clear of every sign on its way |
| 2 | Branches | Pass | `parity.mjs`: each option is named at its step, or on a row of its own when it leads straight to a later step |
| 3 | Active and completed path | Pass | `parity.mjs`: 2,275 drawings of all 113 real workflows, 22,968 steps, 24,094 lines, read from the finished HTML with the words on the screen; 0 differ from `diagramModel` |
| 4 | Selection | Pass | One press, one call. A drag that begins on a step opens nothing. Saved progress unchanged |
| 5 | Zoom and pan | Pass after repair | `a11y.mjs --site`: 220 checks, 0 failed, for the whole script. Buttons, drag, double tap beside a name, two fingers, Ctrl and wheel, limits 0.004 and 2, zooming out ends in the whole map on a phone. Differences below |
| 6 | Responsive | Pass | 5 widths, 100% and 200% text, 3 graphs: no sideways scroll of the page, smallest words at least 12 px at the first view |
| 7 | Keyboard | Pass | Tab order, Enter, Space, ring visible and inside the canvas, also enlarged; Tab leaves the map |
| 8 | Accessibility | **Pass by our checks and axe; screen reader and real phone not run** | Contrast at least 6:1, targets of 44 px, forced colors, reduced motion. `axe-map.mjs`: no violation of C in 113 checks. axe leaves contrast and the match of visible and spoken words to a person in 108 runs |
| 9 | Execution semantics | Pass | The map imports only `diagramModel` and types; no transition, no storage |
| 10 | Progress | Pass | Saved, read again and changed choices drawn correctly. 100 workflows × 8 damaged records: same answer as today, also where today's map stops with an error |
| 11 | Content policy | Pass | No new dependency, no `style` in static HTML, no request; the site's CSP test passes on a real build |
| 12 | Scale | Pass | 100 steps and 1,000 connections draw. Calculation grows with the size, not with the ways. First drawing not slower than A (below). The 13 English texts were not timed |

## A, B and C

Real builds of the site (`size.mjs`), gzip bytes, measured with the functions of the release check.

| Workflow page | A today | B loaded when needed | C custom |
| --- | ---: | ---: | ---: |
| JavaScript at start | 186,094 | **85,726** | 89,707 |
| JavaScript after the map is shown | 186,094 | 188,039 | **89,707** |
| CSS (limit 8,192) | 8,113 | 8,520, over the limit | **6,101** |
| JavaScript of the whole site | 215,640 | 216,828 | **119,156** |
| Third-party packages in the scripts | 26 | 26 | **10** |
| **Own source of the map, bytes** | **15,693** | 15,693 and the loading part | **35,880** |

- **C means more than twice as much own source to look after.** This is its price.
- A reader on a phone who never opens the map loads 4 KB less with B than with C.
- **B was not built at its best.** Loading the map in an idle moment, or at the first touch, could hide much of its wait. Its CSS could be cut too.
  It would still send the same 188 KB, and it needs an answer for a late part that fails to load.

Calculation without drawing, milliseconds:

| Graph | Ways | C | A (Dagre) |
| --- | ---: | ---: | ---: |
| 10 choices in a row, 32 steps | 1,024 | 0.3 | 5 |
| 32 choices in a row, 98 steps | 4,294,967,296 | 0.5 | 14 |
| 100 steps, 258 lines | | 5 | 348 |
| 100 steps, 1,000 lines | | 55 | 4,465 |

First view of today's map at 560 px, 113 workflows: 111 show words under 12 px and steps outside the canvas, 14 have an option name over a step or
another name, 2 shorten a name. The list of steps under today's map repairs that; C needs no second list.

## Time to draw

`perf.mjs`, repeated after the repair. Processor slowed 4 times, candidates in random order, two passes. Another project was running: load before
each block 19% to 29%, median 22%. Milliseconds, **median / slowest run**, 15 runs for each workflow, 8 for each generated graph.

| | A pass 1 | A pass 2 | C pass 1 | C pass 2 |
| --- | ---: | ---: | ---: | ---: |
| First: technical-blog, no choice | 102 / 330 | 99 / 408 | 17 / 27 | 14 / 18 |
| First: ai-assisted-development, 2 ways | 96 / 142 | 86 / 298 | 15 / 42 | 14 / 19 |
| First: slow-sql-query, 3 ways | 96 / 314 | 82 / 110 | 16 / 31 | 13 / 19 |
| First: article-performance-review, 4 ways | 84 / 143 | 83 / 105 | 18 / 27 | 15 / 18 |
| First: rag-design | 91 / 167 | 71 / 327 | 13 / 37 | 13 / 21 |
| First: all 100 workflows, once each | 85 / 466 | 85 / 467 | 15 / 388 | 15 / 44 |
| First: generated, 30 steps | 251 / 383 | 180 / 306 | 46 / 80 | 51 / 87 |
| First: generated, 100 steps | 666 / 824 | 537 / 658 | 136 / 194 | 112 / 133 |
| Update: technical-blog | 17 / 118 | 10 / 76 | 11 / 64 | 5 / 44 |
| Update: ai-assisted-development | 20 / 55 | 12 / 36 | 11 / 40 | 8 / 18 |
| Update: slow-sql-query | 17 / 36 | 13 / 19 | 16 / 32 | 9 / 20 |
| Update: article-performance-review | 16 / 28 | 15 / 16 | 15 / 32 | 9 / 15 |
| Update: rag-design | 16 / 56 | 12 / 15 | 13 / 22 | 7 / 12 |

- First drawing: C is faster in every median. In the round over all workflows, C was slower once: ai-model-evaluation in pass 1. That workflow was
  then drawn 25 more times with each map: median 87 for A and 13 for C, C never slower.
- Updates: C has the lower medians, but the difference is small. For two workflows the passes disagree on the slowest run.

Real page of article-performance-review, files sent with gzip, empty cache, 9 Mbit/s, 165 ms, 6 visits for each pass. B is included because its
earlier numbers were taken without gzip.

| | A | B | C |
| --- | ---: | ---: | ---: |
| Workspace usable, wide screen | 1,467 / 1,911, then 1,570 / 1,709 | 1,236 / 1,442, then 1,487 / 1,562 | 1,406 / 1,590, then 1,421 / 1,866 |
| Map drawn, wide screen | 1,806 / 2,194, then 1,892 / 2,034 | 1,993 / 2,316, then 2,201 / 2,326 | **1,558 / 1,828, then 1,485 / 1,906** |
| Press to map, phone | 327 / 546, then 347 / 612 | 636 / 655, then 799 / 968 | **166 / 303, then 157 / 386** |

**The passes disagree on which candidate makes the workspace usable first** (B, then C). No winner is named there.

## What C does differently

- **On a phone the map opens at a readable size and scrolls**; "Vừa khung" shows all of it. Today it opens with everything visible, too small to read.
- A map taller than its canvas takes the wheel first and hands over to the page at its end. Today the wheel over the
  drawing scrolls the page, but on the wide page the list of steps takes 457 to 536 px first; C takes 125 to 322 px (measured by the review).
- The canvas is as tall as the map, up to the free room, so its height changes during a session and when the map is made smaller.
- Lines have no arrowheads. Everything runs downward.
- A double tap on a name opens the step; only beside a name it enlarges.
- Lines are not spoken one by one. A step says its branch, the choice it comes from, and its next step when that is not the next row.
- The active step is marked as active and, while it is on screen, also as pressed.
- The buttons stand above the map. The map cannot be pulled into empty space, and never starts above natural size (today up to 1.4).
- The part that all ways share is one line, a little heavier than a branch. It parts at the choice. Until 30 December 2026 two to four ways ran side by
  side there; the owner found that ugly. The checks were repeated after the change; sizes and times were not, and the code became shorter. The fine
  shading of the mockup is left out.
- A steep movement of the finger stays on one axis, as Chrome does on every page.
- In the largest graph the lines are about 1,400 px wide and the names begin beside them: correct, but not pleasant. No real workflow comes near it.

## Existing tests of the site against C

- Unchanged: 13 of 61 tests in the five files about the map fail. Three also fail with A on this Windows computer (they build addresses with `\`).
  Eight name classes of React Flow, one its roles, one the old order of the spoken name.
- **Three of the eight also check something that C does not do:** all steps visible at once when the phone dialog opens. In the adapted tests
  "Vừa khung" is pressed first. The owner should accept this knowingly.
- Adapted in the copy (`site-tests.mjs --adapt`): **all 142 tests of the site pass** on C. B: 139 of 142; the three are the Windows fault.

## Maintenance

- State rules stay in one place. `model.ts` imports Dagre at the top, so production must split it: state in one file, without layout. `size.mjs`
  makes this split by script, and the result passes lint and the package boundaries.
- To change: 5 browser test files, `packages/diagram/tests/model.test.ts` (tests about Dagre positions), ADR-006, the notices test, and the documents
  that name React Flow.
- Gone: updates of React Flow, Dagre and what they bring, and tests tied to foreign class names.
- New and ours to repair: 251 lines of layout and drawing, 117 lines of zoom.

## Risks

1. Touch was tested in Chrome only. Two fingers and double tap in Safari on a real iPhone are the largest unknown.
2. A screen reader has not read the map.
3. Future needs such as moving steps by hand would be new work. Nothing like it is planned.

## Repeat it

From the repository root, after `pnpm content:build`:

```
node docs/design/diagram-prototype/build.mjs
node docs/design/diagram-prototype/scripts/parity.mjs
node docs/design/diagram-prototype/scripts/layout.mjs --today
node docs/design/diagram-prototype/scripts/size.mjs <empty folder outside the repository>
node docs/design/diagram-prototype/scripts/a11y.mjs --site=<that folder>/C
node docs/design/diagram-prototype/scripts/axe-map.mjs --axe=<path>/axe.min.js
node docs/design/diagram-prototype/scripts/can-fail.mjs
node docs/design/diagram-prototype/scripts/site-tests.mjs <that folder> C --adapt
node docs/design/diagram-prototype/scripts/perf.mjs --runs=15 --pages=6 --builds=<that folder> --out=<file.json>
node docs/design/diagram-prototype/scripts/remove-copy.mjs <that folder>
```
