# Phase 19.8 report: My workflows

Status: **Ready for review by the owner.** The work goes to `release/watlas-v2`. Production keeps the old look until Phase 19.10. Phase 19.9 has not begun and needs its own authorization.

## Delivered

- **The workflow to go on with** stands first: title, the step where the reader is, what follows, the count, the real route with "bạn đang ở đây", one main action. It is the workflow under way that was opened last;
  the page has no dates, because the browser stores none.
- **Under way:** the others as rows with step, route and count. Left out when there is only one.
- **Saved:** field, time, level, and progress if there is any. Removing a bookmark never touches progress and can be undone.
- **Completed:** look again, or delete the progress.
- **States:** nothing yet, loading, damaged, incompatible, data not loaded, storage closed, no JavaScript. A damaged entry never hides the others, and nothing is deleted without a question.
- **Your data:** backup and import as before, with the dialog of the site instead of the one of the browser.
- **Long lists** start with 10 or 12 entries and grow with a button.

Pictures: [evidence](../../design/evidence/phase-19.8/).

## Data

The execution file of a workflow now names its steps in every language ([ADR-017](../../decisions/ADR-017-compact-wire-data.md)); the owner raised its limit from 0.5 to 1 KiB. The largest has 779 bytes, 942 with 300
workflows. The release check compares every name with its source. The engine does not see the names, and the signatures of the graphs are the same, so saved progress stays valid.
Storage keys, formats and versions are untouched.

## Review

An independent reviewer who built nothing of it: no blocking finding, look 8.5 of 10. Step, next step and count were compared with the engine at 1,373 positions in all 100 workflows: no difference. Opening, language,
theme, retry and every "no" left the other keys of the storage as they were. The reviewer has not seen the repairs.

| Finding | State |
| --- | --- |
| The result of a deletion stood out of sight | Repaired: a message where the reader is; with a test |
| Data that did not load the first time was not announced | Repaired, with a test |
| Progress finished in another tab was deleted by an older question | Repaired: nothing is deleted if it has changed; with a test. The old page had the same gap |
| Focus moved silently or was lost when another tab removed the first workflow | Repaired, with a test |
| Language mark in the message; signs of the rows too large at 1920 px; reading lines that stayed after a failure | Repaired |
| After deleting the first workflow the focus goes to "Đang thực hiện", below the new first one | Kept: the specification says so |

## Limits

Vietnamese build, gzip bytes unless told otherwise.

| | Before | Now | Limit |
| --- | ---: | ---: | ---: |
| Script of My workflows | 93,211 | 102,904 | 106,496 |
| CSS of My workflows | – | 7,450 | 10,240 |
| CSS of the site | 32,212 | 34,067 | 40,960 |
| Script of Explore | 94,174 | 93,733 | 94,208 |
| HTML of My workflows | – | 7,098 | 18,432 |
| Whole artifact, raw | 5,771,643 | 5,849,316 | 6,291,456 |
| Files | 294 | 297 | 300 |

**The limit of this script went from 92 to 104 KiB** with the consent of the owner on 31 December 2026 ([ADR-027](../../decisions/ADR-027-play-and-room.md)). The drawings (they load only for a reader with progress) are already apart. For a while the whole page was loaded by a second step: the check then
reported 79 KB, but every reader still loaded 110 KB. That was undone, so that the number is true.

## Tests

On Windows 11, Chrome, Node 24:

| Check | Result |
| --- | --- |
| Site in the browser, 364 tests | 356 passed in the full run. 8 still described the old page or did not block the second try of the loader; adapted, then passed |
| Design system and map in the browser, 172 tests | Passed |
| Unit tests outside the content pipeline | 900; one rule about names in layouts failed, repaired, and its 266 tests passed again |
| Content pipeline, unchanged in this phase | 151 passed, 20 skipped, 7 tests and one preparation failed on this computer: time limits, and Windows refuses symbolic links. Usually there are 6 |
| 100, 300 and 2 × 100 workflows | Inside the limits |
| 30, 100 and 300 entries of a reader | At most 6 requests at once, under 1,500 elements |
| Moving layout while progress loads | 0 to 0.02, limit 0.1 |
| Types, lint, secrets | Passed |
| Rehearsals of the private release and of the rollback | **Not run** here: they need Linux. CI runs them |

**Found by CI after the merge:** one browser test of the rehearsal with 300 workflows still looked for a part of the old page. It had not been run here with the browser. The test is adapted, and a new one opens
the page with 300 workflows of one reader.

Changed on purpose in older tests: the counts "(n)" in headings and the progress bar are gone, and saved entries need no catalog any more. No check of safety was removed.

## Not checked

- A real phone, Safari, Firefox and a screen reader. That trial stands before Phase 19.10 anyway.
