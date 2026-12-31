# Phase 19.7 report: workflow page and workspace

Status: **Ready for review by the owner.** The work goes to `release/watlas-v2`. Production keeps the old look until Phase 19.10. Phase 19.8 has not begun and needs its own authorization.

## Delivered

- **Workflow page:** what the reader will have, what to prepare, length, time, level, tools, one main action, the real graph with its question and branches, every step with its checklist and the targets of
  each choice, place in a learning path, related workflows. It reads completely without JavaScript.
- **Workspace:** map, step and what to do side by side; two columns on a tablet; on a phone one column with a bar that names the one next thing. The map is the navigation of the journey.
- **Checklist, choice, checkpoint, completion:** a locked button says what is missing and marks it. A change of an earlier choice asks first and says how many steps are lost. The end shows what to have in hand,
  the own choices and the ways to go on. No points, no percent.
- **Map:** the own map draws every workflow; React Flow and Dagre are gone, 22 packages less ([ADR-023](../../decisions/ADR-023-diagram-architecture.md)). The removal is a commit of its own.
- **Address:** `#workflow-workspace` shows the workspace, as old links do; `?step=` keeps the step on screen. Back works between steps, map and views.

Pictures: [evidence](../../design/evidence/phase-19.7/).

## What did not change, and how it was checked

An independent reviewer who built nothing of it ran all of this in the browser:

| | Compared | Result |
| --- | --- | --- |
| Engine | All 113 workflows (100 Vietnamese, 13 English), every branch to the end: 266 ways, 4,914 states against `workflow-core` | No difference |
| Saved progress | Six states made on production, opened in the new page | Same step and count; storage the same byte for byte |
| Reading ahead | Every step on the map by mouse, Enter and Space | Storage unchanged |
| Damaged, older, newer records | "No", Escape, previews; then "yes" | Kept until "yes" |
| Storage closed or full, two tabs with different work | Retry, both answers | Correct |
| Language and theme | Switched in the middle of a workflow | Step, progress and bookmark stay |

Engine, storage keys, content, contracts and addresses are untouched.

## Review

Verdict: pass after repairs; look 8.5 of 10. The reviewer has not seen the repairs.

| Finding | State |
| --- | --- |
| **Blocking:** the license notice of IBM Plex Mono was missing | Repaired; a test compares the font files with the notices |
| Code that scrolls was sometimes out of reach by keyboard | Repaired, with a test |
| On a slow line the workspace address showed the overview for a moment | Repaired on 31 December 2026 with the consent of the owner: the script of the page head names the view until the browser applies the fragment. Its hash in the security policy is renewed, nothing else in the policy changed; with a test |
| Records not finished | Repaired |
| A step in an address without the workspace; focus after "Giới thiệu và chuẩn bị"; header cut off after the start; count out of sight on a phone after a step; edge of the map dialog; dead texts | Repaired |
| With three branches the middle one looks thinner on screens of normal density | Open: the browser rounds a level line to one row of pixels |
| For outdated progress the overview gives the general reason, the workspace the exact one | Open, small |

## Limits

Vietnamese build, gzip bytes unless told otherwise.

| | Before | Now | Limit |
| --- | ---: | ---: | ---: |
| CSS of a workflow page | 8,060 (old look) | 8,191 | 8,192 |
| CSS of the site | 27,559 | 30,951 | 32,768 |
| Script of a workflow page | 186,141 | about 114,000 | 204,800 |
| Script of Explore | 93,955 | 94,174 | 94,208 |
| HTML of the largest page | 11,820 | 13,348 | 18,432 |
| Whole artifact, raw | 5,513,454 | 5,766,473 | 5,767,168 |
| Files | 289 | 290 | 290 |

**The site limit of CSS went from 28 to 32 KiB** with the consent of the owner on 31 December 2026 ([ADR-025](../../decisions/ADR-025-css-accounting.md#32-kib-for-the-site)). In two sheets the page needed
9,803 bytes, over its limit; as one sheet it fits. All other limits stay. To stay inside them the data in the page are packed more tightly and the drawings are shorter, with the same lines.

**There is almost no room left:** 1 byte of CSS on a workflow page, 34 of script on Explore, about 700 bytes for the whole artifact, no further file. The next new workflow or part needs room first.

## After the owner tried the preview

Width, pointers, selection and small answers to the hand, with new limits and `img-src 'self'`: [ADR-027](../../decisions/ADR-027-play-and-room.md). Now 8,664 of 10,240 bytes of CSS on a workflow page,
32,212 of 40,960 for the site, 5,771,643 of 6,291,456 bytes raw, 294 of 300 files. The table and the sentence above stand for the state before.

## Map

Processor slowed four times, medians, 12 and 40 steps: a ticked box 1.3 to 1.8 ms (before 4 to 14), another step shown 3.4 to 7 ms (before 6 to 16). The first drawing is not faster, perhaps slower: 46 to 55 ms
and 148 to 207 ms.

## Tests

On Windows 11, Chrome, Node 24:

| Check | Result |
| --- | --- |
| Site in the browser, 339 tests | 337 passed in the full run on this computer. One ran out of time while the computer was busy. The other found a real fault that CI found too, see below |
| Design system and map in the browser, 172 tests | All passed, with axe, keyboard and forced colors. 41 of 75 comparison pictures were renewed; a sample at every kind of width was compared by eye |
| Lint, types, secrets, content, licenses | Passed |
| Budgets, and again with 300 workflows | Passed. HTML of Explore 9,723 of 9,728 bytes at 300 |
| Unit tests | 918 passed outside the content pipeline. The content pipeline, unchanged in this phase: 130 passed, 20 skipped; 6 tests and one preparation failed on this computer (time limits, and Windows refuses symbolic links) |
| Tests of the scripts | 57 passed; 5 fail on Windows as before this phase |
| Rehearsal of the public release | Passed |
| Rehearsals of the private release and of the rollback | **Not run** here: they need Linux. CI runs them |

**Found by CI after the merge:** a reload while the page loads slowly could lose the reading position. The browser goes to the fragment on its own until the page is loaded, and that place was
then kept. In 24 slowed reloads the kept place was overwritten 5 times before the repair and never after it. The place is now held until the page is loaded or the reader moves; with a test. The 98 tests around the
workspace passed again.

CI on `release/watlas-v2`: see CURRENT.

## Different from the mockup

- No large map across the page and no keys J, K, X: see [the scope](../phases/phase-19.7.md).
- Notes ("Lưu ý", "Kết quả kỳ vọng") have their title above the text on every screen, not beside it on wide columns.
- Facts stand 24 px apart instead of 32, the button stands 24 px under the checklist instead of 16.
- Zoom buttons stand above the map, as the new map has them since Phase 19.4.

## Not checked

- **A person has not tried the map or the workspace on a real phone, in Safari or with a screen reader.** The release in Phase 19.10 waits for it (ADR-023, condition 1). Firefox is not tried either.
- Real line speed on the host.

## Open questions to the owner

1. **A small style block of Astro** (66 bytes as counted) stands in every page. Moving it into the style sheet would give room and make the security policy stricter by one entry. It touches the policy, so it needs a yes.
2. **Keys J, K and X** need a new key in storage for their switch.
