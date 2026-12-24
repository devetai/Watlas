# Phase 2 — Core workflow experience

Status: Accepted by owner-delegated independent review, authorized for squash merge and source branch cleanup.

Scope: deterministic reusable Workflow Core and validated LocalStorage sessions;
read-only diagram and synchronized guided workspace; content rendering, branch change
consent, gates, terminal state, explicit reset and incompatible progress recovery;
desktop/mobile/dark/keyboard behavior. Use already pinned Phase 0 React Flow/Dagre
versions in the production diagram package. Preserve Phase 1 static overview and
safe build-time ingestion. Continue using the two reviewed demo workflows.

Tasks:
- [WTL-P02-001](../tasks/WTL-P02-001.md): Core transitions, path summaries and review-safe session restoration.
- [WTL-P02-002](../tasks/WTL-P02-002.md): Diagram package, semantic view states and keyboard navigation.
- [WTL-P02-003](../tasks/WTL-P02-003.md): Guided workspace, storage integration and Restricted MDX blocks.
- [WTL-P02-004](../tasks/WTL-P02-004.md): Integration, independent review, E2E regression and CI.

Acceptance:
- Reuse the contracts definition without shipping schema compilation to browser JS.
- Required checklist and manual checkpoint gate completion; decision branch switching
  invalidates only downstream state and requires explicit confirmation when progress would be lost.
- Restore compatible text-only versions; reject invalid or incompatible progress without overwriting.
- Preview has no side effect; diagram and guide show the same execution state.
- Progress counts selected path; unknown denominator until unresolved decision is selected.
- Mobile guided-first diagram opens on demand and fits. Keyboard node interaction and list alternative.
- Static overview remains available without JS, prompt/code copy has feedback, theme is respected.
- Full local check and independent reviews, hosted CI and verified feature branch cleanup.

Out of scope: search, bookmarks, My Workflows, production content, release, backend and accounts.

[Completion report](../reports/PHASE-02.md).
