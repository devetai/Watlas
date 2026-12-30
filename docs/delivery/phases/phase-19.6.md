# Phase 19.6: Explore, search, collections and guides

Owner authorized this phase on 30 December 2026. It goes to `release/watlas-v2`, not to `main` ([ADR-024](../../decisions/ADR-024-watlas-v2-branch.md)). Phase 19.7 is not authorized.

Goal: every page on which readers look for something gets the approved design; what they find, and where, does not change.

- [x] WTL-P19.6-001 Phase 19.5 is green on the integration branch.
- [x] WTL-P19.6-002 Room in the limits: one island loader for all pages, fewer script files.
- [x] WTL-P19.6-003 Explore, filters, list, pages, the three fields and their topics.
- [x] WTL-P19.6-004 Search panel: groups, keys, input methods, retry, no stale or incomplete result; ranking as before.
- [x] WTL-P19.6-005 Collections: list, detail, order, covers, related.
- [x] WTL-P19.6-006 Guides: list, detail, contents with anchors.
- [x] WTL-P19.6-007 Bookmarks in step everywhere; old saved data kept.
- [x] WTL-P19.6-008 Tests, 100 and 300 workflows, accessibility, visual review, independent review, report.

How the brief was read:

- **Filters on a computer** stand in one line above the list, as in the approved mockup. The brief of this phase names a sidebar. The mockup is its source of truth, and the list needs the width.
- **Number of steps and route** are left out of the list: the search data do not hold them, and their size has reached its limit.
- **Progress of a whole collection** is left out: no rule says what it means.
- **Guides** hold paragraphs and links. Code, tables and callouts exist as parts of the design system, but no guide has any.
- **Dates and reading time** are left out: nothing in the content states them.
- **Merging:** without a pull request, as the owner said on 30 December 2026; the checks run before the push and again on the branch.

Out of scope: workflow page and workspace, my workflows, about, engine, ranking, storage, content, contracts, production.

Results: [report](../reports/PHASE-19.6-REPORT.md).
