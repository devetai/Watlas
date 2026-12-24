# Phase 3 — Discovery and My Workflows

Status: Accepted by owner-delegated independent review; authorized for squash merge and source branch cleanup.

Scope: search-first discovery; locale-normalized weighted MiniSearch with static build-time
index and lazy browser load; Explore combined facets with URL state and static navigation;
collections, guides, About and related workflows; versioned local bookmarks and My Workflows
with validated session reads. Keep private demo content noindex, existing workflow IDs, schema
and session format. No backend or public content publication. Only existing two demo workflows;
private discovery metadata is a bounded bridge to the Phase 4 reviewed content contract.

Tasks:
- [WTL-P03-001](../tasks/WTL-P03-001.md): Search, facet model, discovery metadata and related ranking.
- [WTL-P03-002](../tasks/WTL-P03-002.md): Discover routes, navigation and search/facet interaction.
- [WTL-P03-003](../tasks/WTL-P03-003.md): Bookmarks and My Workflows.
- [WTL-P03-004](../tasks/WTL-P03-004.md): Cross-review, E2E, integration and CI.

Acceptance:
- Accented/unaccented Vietnamese and aliases; global search across workflows, collections, guides.
- Combined filters, shareable URL, history navigation, loading/error and empty states.
- All referenced IDs resolve; static no-JS browsing and accessible keyboard controls.
- Bookmark independent from progress; valid in-progress/completed sessions, explicit warnings on
  corrupt/unavailable storage, no unapproved writes or migration.
- Related results ranked by editorial link then metadata; only genuine available content.
- Local full checks plus independent review, hosted CI and verified cleanup after merge.

Out of scope: Phase 4 nine final workflows/three curated final collections, public release,
approved final metadata/licensing, deployment, backend, accounts and cloud sync.

[Completion report](../reports/PHASE-03.md).
