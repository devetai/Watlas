# Phase 0 — Technical Feasibility

Status: Accepted by owner-delegated independent review (PR #1). Purpose: isolated prototype, not production application.
Tasks: WTL-P00-001 Astro+React/static integration; WTL-P00-002 graph/transition and Restricted MDX
validation; WTL-P00-003 React Flow + Dagre and browser-local persistence; WTL-P00-004 MiniSearch
Vietnamese search and static build/browser verification.

Acceptance:
- Static overview exists in generated HTML; interactive island hydrates.
- Linear/branching fixture validates; cyclic/referentially invalid graph rejected.
- No arbitrary JS/JSX in restricted content; negative tests.
- One graph drives diagram and guide; choosing branch selects next step; safe branch switching.
- Required checklist/checkpoint enforced, progress restored after reload.
- MiniSearch query accent normalization includes đ/d; index uses same normalization.
- Static build produces distributable assets; actual browser smoke evidence.
- Report package versions, limits, and unresolved risks; do not claim production ready.

[Completion report](../reports/PHASE-00.md).

Authorized scope: experiments/phase-0 plus fixture content and delivery documentation.
No production packages, public deployment, or public publication. Private review-branch synchronization is separately authorized. Phase 1 requires evidence/review.
