# Phase 14 — UX and product polish

Date: 27 December 2026. Base `1b2aeda`. [Scope and criteria](../phases/phase-14.md),
[audit with priorities and open points](../../design/UX_AUDIT.md).
No content change, new dependency, lockfile change, backend, indexing, analytics or web font.
Workflow contract, stable IDs and existing storage keys and formats are unchanged.

## Changes

- **Progress is safe across tabs.** An old tab or a page kept for Back can no longer overwrite
  newer progress. Unsaved work is announced beside the step; if another tab stored something else
  meanwhile, the reader chooses. [Storage](../../specifications/PROGRESS_STORAGE.md).
- **Workflow.** Sticky progress, previous and next step, decisions that name the next step, a map
  that is readable at first sight on desktop and follows the step, a useful completion panel.
- **Discovery.** Topics on the home page, search kept in the address, ten results first, removable
  filters, empty states with a way on, numbered learning paths with "next workflow".
- **My Workflows.** Last used first, one main resume button, delete progress, undo for a removed
  bookmark, backup file with version and validation.
- **Design system.** One `.button` with variants replaces five local styles; dark map; breakpoints.
- **Accessibility.** Focus, live messages, forced colors, 200% text, map skip control.

`progressSummary` in Workflow Core also returns the shortest and longest possible path. Diagram
nodes are taller, for two-line labels.

## Evidence

Before (top) and after (bottom): [desktop](../../design/evidence/phase-14/desktop.webp),
[phone](../../design/evidence/phase-14/mobile.webp). In the dark desktop pair the old page is shown
before the start and the new one after it.

Layout shift, median of three loads, local server (limit 0.1):

| Width | Home | Workflow | Resume a workflow |
| --- | ---: | ---: | ---: |
| 320 | 0.272 → 0.000 | 0.137 → 0.004 | 0.944 → 0.077 |
| 390 | 0.063 → 0.000 | 0.017 → 0.020 | 0.936 → 0.000 |
| 820 | 0.059 → 0.000 | 0.000 → **0.093** | 0.000 → 0.000 |
| 1440 | 0.063 → 0.000 | 0.004 → 0.000 | 0.000 → 0.000 |

The workflow page at 820 px got worse and is close to the limit; it stays under it.

Transfer size at 100 workflows (gzip bytes). No limit was raised:

| | Before | After | Limit |
| --- | ---: | ---: | ---: |
| CSS per page | 7,075 | 8,083 | 8,192 |
| Explore HTML | 8,970 | 9,055 | 9,728 |
| JavaScript, home | 73,983 | 81,341 | 94,208 |
| JavaScript, workflow | 179,269 | 183,089 | 204,800 |
| JavaScript, total | 198,536 | 207,091 | 235,520 |

CSS has about 1.3% left: the next visual change must remove rules or split the file. JavaScript and
other totals can differ by some bytes in the released build.

## Verification

| Check | Result |
| --- | --- |
| Lint, governance, boundaries, typecheck | Passed |
| Unit tests | 611 passed |
| End-to-end, journeys, five widths, accessibility rules | 106 passed |
| Scale rehearsal at 100 and 300 workflows, with browser | Passed, 11 browser tests |
| Release budget, manifest, staging and public rehearsal, Vercel build | Passed |
| Dependency audit | No known vulnerability |
| Phase 0 experiment | Passed |
| Browser performance, four routes, two sizes | Passed |

Existing end-to-end tests were changed only where behaviour changed on purpose: button names and
classes, six featured entries instead of nine, ten results first, new progress wording. The old
rule that every button needs a 3:1 outline now excludes `quiet` buttons, whose text identifies them.

## Independent review

Agents that did not write the code reviewed it in four rounds. Counts are per report, so a defect
found by two reviewers counts twice.

| Round | Blocker | Major | Minor |
| --- | ---: | ---: | ---: |
| First | 0 | 7 | 15 |
| Second, on the fixes | 0 | 1 | 8 |
| Third, on those fixes | 0 | 1 | 1 |
| Fourth, on the last two: approved | 0 | 0 | 1 |

Notable: a tab opened before a release offered to delete progress of a newer workflow; at 200% text
the sticky bar covered the step; a locked button lost its label under the pointer. All are fixed and
tested, except the scroll position after Back to a result list, recorded as open in the audit.

The first CI run failed on one new test: CI's default headless shell never keeps a page for Back, which
that test needs. The test now starts the full Chromium that CI also installs; its checks are unchanged.

## Limits of the evidence

- No real readers, screen reader or physical device. Chromium only; Firefox and Safari Not run.
- WCAG 2.2 AA is the direction, not a conformance claim.
- On phones the start button is still about 1,385 px down, because the overview comes first.
- localStorage has no transactions; two writes in the same instant can still collide.
