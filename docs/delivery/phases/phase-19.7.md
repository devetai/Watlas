# Phase 19.7: Workflow page and workspace

Owner authorized this phase on 31 December 2026. It goes to `release/watlas-v2`, not to `main` ([ADR-024](../../decisions/ADR-024-watlas-v2-branch.md)). Phase 19.8 is not authorized.

Goal: a reader can judge a workflow before starting it, and can do it step by step with text and map; what the engine decides and what is saved does not change.

- [x] WTL-P19.7-001 Phase 19.6 is green on the integration branch.
- [x] WTL-P19.7-002 Workflow page: what it gives, what it needs, how long it is, one main action, the real graph, every step.
- [x] WTL-P19.7-003 Workspace: map, step, what to do; three columns, two, or one with a bar.
- [x] WTL-P19.7-004 Checklist, choice, checkpoint, completion, and every state of saved data.
- [x] WTL-P19.7-005 The custom map in the site; every browser test passes with it.
- [x] WTL-P19.7-006 React Flow and Dagre removed, as a commit of its own.
- [x] WTL-P19.7-007 Tests, 100 and 300 workflows, accessibility, visual review, independent review, report.

How the brief was read:

- **Journey navigation and diagram are one thing.** The brief names three areas: journey at the left, text, diagram at the right. In the approved mockup, its source of truth, the map at the left is
  the journey: every step with its state, every branch, and a press opens the step. At the right stands what to do.
- **The custom map comes now.** With React Flow the page cannot stay under 8 KB of CSS. The owner agreed on 31 December 2026; see ADR-023.
- **Large map** across the page is left out. The mockup calls it the first thing to drop, and there is no room for its CSS.
- **Keys J, K and X** are left out: the switch that turns them off needs a new key in storage, which is a decision of the owner.
- **The hint under the map** of the mockup is left out: the start text and the notice of a preview say the same.
- **Zoom, pan and fit** stay, as the new map has them.
- **Copy button of code** exists today and stays. No colors for code: they would need a library.
- **Merging:** without a pull request, as the owner said on 30 December 2026; the checks run before the push and again on the branch.

Out of scope: engine, storage, content, contracts, My workflows, about, production.

Results: [report](../reports/PHASE-19.7-REPORT.md).
