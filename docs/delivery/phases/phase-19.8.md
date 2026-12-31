# Phase 19.8: My workflows

Owner authorized this phase on 31 December 2026. It goes to `release/watlas-v2`, not to `main` ([ADR-024](../../decisions/ADR-024-watlas-v2-branch.md)). Phase 19.9 is not authorized.

Goal: whoever comes back goes on at the right step with one press, and finds what is saved and completed; nothing that is stored changes.

- [x] WTL-P19.8-001 Phase 19.7 is green on the integration branch.
- [x] WTL-P19.8-002 The names of the steps in the execution files, checked on release.
- [x] WTL-P19.8-003 The workflow to go on with; the others under way.
- [x] WTL-P19.8-004 Saved and completed, with their actions.
- [x] WTL-P19.8-005 Empty, loading, damaged, closed and unavailable states; the data of the reader.
- [ ] WTL-P19.8-006 Tests, 0 to 300 workflows, accessibility, visual review, independent review, report.

How the brief was read:

- **What stands first:** the workflow under way that was opened last, from the existing record of visits (`watlas:recent:v1`). That record holds an order and no dates, so the page shows no dates. Without the record the order of the library decides.
- **Names of steps:** the page may not load whole workflows, and the execution files held no text. The owner agreed on 31 December 2026 that such a file may have 1 KiB instead of 0.5. The names travel beside the graph;
  the engine never sees them and the signature of a graph stays the same.
- **No search, filter or sorting:** the approved mockup has none. Long lists grow with a button.
- **No percent and no bar:** the length of a workflow with branches is not known before the choice. The page says a range then.
- **CSS:** the brief names 8 and 28 KB; the limits since ADR-027 are 10 and 40 KiB. The page still aims below 8 KB.
- **Merging:** without a pull request, as the owner said on 30 December 2026.

Out of scope: engine, storage keys and formats, content, about, production.

Results: [report](../reports/PHASE-19.8-REPORT.md).
