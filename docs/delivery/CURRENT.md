# Current delivery state

- G0 and Phase 0 accepted and merged (PR #1).
- Phase 1 accepted and merged (PR #2). CI and branch cleanup succeeded.
- Phase 2 accepted and merged (PR #3). CI and branch cleanup succeeded.
- [Phase 2 specification](phases/phase-02.md) and [completion report](reports/PHASE-02.md).
- Accepted tasks: WTL-P02-001 through WTL-P02-004.
- [Phase 1 report](reports/PHASE-01.md), [Phase 0 report](reports/PHASE-00.md).
- Phase 3 accepted and merged (PR #4). CI and branch cleanup succeeded.
- [Phase 3 specification](phases/phase-03.md) and [completion report](reports/PHASE-03.md).
- Accepted tasks: WTL-P03-001 through WTL-P03-004.
- Phase 4 accepted and merged (PR #5). CI and branch cleanup succeeded.
- [Phase 4 specification](phases/phase-04.md) and [completion report](reports/PHASE-04.md).
- Phase 5 technical release preparation accepted and merged (PR #6); PR CI, main CI and branch cleanup succeeded. Public release remained blocked by dependency advisories and outstanding owner decisions.
- [Phase 5 specification](phases/phase-05.md) and [completion report](reports/PHASE-05.md).
- Phase 6 dependency remediation accepted and merged (PR #7); PR CI, main CI and branch cleanup succeeded. Audit blocker resolved at tested revision; remaining launch prerequisites still open.
- [Phase 6 specification](phases/phase-06.md) and [report](reports/PHASE-06.md).
- [Release and rollback runbook](../development/RELEASE_RUNBOOK.md).
- [Open decisions](../development/OPEN_DECISIONS.md).
- Phase 7 product and UX review accepted and merged (PR #8); PR CI, main CI and branch cleanup succeeded. [Specification](phases/phase-07.md) and [evidence](reports/PHASE-07.md).
- Phase 8 infrastructure/staging preparation independently reviewed and locally accepted; Vercel selected, live deployment pending access and confirmed protection. [Specification](phases/phase-08.md), [report](reports/PHASE-08.md), [Vercel staging handoff](../development/VERCEL_STAGING.md). Integration pending.
- Phase 8 PR #9 merged; exact main CI passed. Branch cleanup remains blocked.
  Owner deployed a READY Vercel production build; read-only check found public
  production routes, Public repository and absent security headers. Phase 8
  live acceptance remains blocked. Phase 9 preparations are local only:
  [scope](phases/phase-09.md), [preliminary evidence](reports/PHASE-09.md).
- 26 December 2026: owner confirmed website and platform repository may remain
  public, with PRs/pushes authorized. Phase 9 public-access hardening in progress;
  indexing and companion license/publication remain separate decisions.
- Phase 9 PR #10 merged; exact PR/main CI passed. Vercel public deployment
  READY and anonymous exact-artifact 94-request smoke PASS on watlas.devet.dev.
  Indexing remains disabled, no new license/publication. Branch cleanup
  recovery pending due to startup_failure before cleanup job.
- Phase 9 recovery PR #11 merged at f983386; main quality and cleanup runs
  51885953173 and 51885953237 passed. PR #9/#10/#11 source branches verified
  absent; exact live 94-request smoke passed again.
- Owner authorized Phase 10 content expansion in the existing public site/repo:
  [scope](phases/phase-10.md), [report](reports/PHASE-10.md). Local review and
  quality gates passed; remote integration and live checks pending.
- Phase 10 PR #12 merged at 2c6e291; PR/main CI passed (51917769516 /
  51918063888), cleanup 51918063910 passed, branch verified absent. Production
  READY, exact 70-file/175-request noindex smoke PASS. Evidence in PR #12.
- Phase 11 authorized: [scope](phases/phase-11.md). Local review and gates PASS; [report](reports/PHASE-11.md). Remote integration and live checks pending.
- Phase 11 PR #13 merged at 5807f26; main CI and branch cleanup passed; production READY.
- Phase 12 authorized: [scope](phases/phase-12.md), [report](reports/PHASE-12.md).
- Phase 12 PR #14 merged; main CI, branch cleanup, production and public smoke passed.
- Phase 13 authorized: [scope](phases/phase-13.md), [report](reports/PHASE-13.md).
- Phase 13 PR #15 merged at 1b2aeda; main CI, branch cleanup, production and public smoke passed.
- Phase 14 authorized: [scope](phases/phase-14.md), [report](reports/PHASE-14.md).
- Phase 14 PR #16 merged at 46d2729; main CI, branch cleanup, production and public smoke passed.
- Phase 15 authorized: [scope](phases/phase-15.md), [report](reports/PHASE-15.md).
- Phase 15 PR #17 merged at 8ffcb6e; main CI, branch cleanup and production check passed; first recorded release v0.15.0.
- After Phase 15 the owner approved the browser cache for hashed files; PR #18 merged at 7fb9782, release v0.15.1.
- Phase 16 authorized: [scope](phases/phase-16.md), [report](reports/PHASE-16.md). PR #19 merged at 9773a5a, release v0.16.0.
- After Phase 16 the owner approved indexing: [launch](../development/SEARCH_LAUNCH.md), PR #20 merged at 5922871, release v1.0.0.
- Phase 17 authorized: [scope](phases/phase-17.md), [report](reports/PHASE-17.md). PR #21 merged at c9722d2, release v1.1.0.
- After Phase 17 the owner approved the [licenses](../community/LICENSING_PROPOSAL.md) and DCO sign-off. Companion publication remains open.
- Phase 18 authorized: [scope](phases/phase-18.md), [report](reports/PHASE-18.md). Platform PR #23 merged at 5ca3c13, release v1.2.0; PR #25 merged at ad665d9; English pilot PR #24 merged at a6476be, release v1.2.2; main CI, branch cleanup and production check passed.
- After Phase 18 the owner approved a private GitHub repository for the content: devetai/watlas-workflows.
- Phase 19.1 authorized: [scope](phases/phase-19.1.md), [report](reports/PHASE-19.1-REPORT.md). Documents only, pushed to `main` at 795e1c3 without a pull request, as the owner decided. Phase 19.2 needs its own authorization.
- 29 December 2026: the owner decided that finished work goes to `main` without a pull request; conditions in [AGENTS](../../AGENTS.md).
- 29 December 2026: the owner approved the interim repair of Vietnamese titles on Windows (W19-01 in
  [UI issues](../design/redesign/UI_ISSUES.md)): one fallback font and a browser test. The final typeface stays open for Phase 19.2.
- Phase 19.2 authorized: [scope](phases/phase-19.2.md), [report](reports/PHASE-19.2-REPORT.md). Documents and prototypes only,
  releases v1.2.9 and v1.2.10. Accepted on 29 December 2026: the owner chose [direction D](../design/art-direction/ART_DIRECTION.md), the Plate logo and
  self-hosted fonts after a cut. Phase 19.3 needs its own authorization.
- Phase 19.3 authorized: [scope](phases/phase-19.3.md), [report](reports/PHASE-19.3-REPORT.md). Accepted on 30 December 2026.
  Documents, mockups and a map prototype only. Owner's decisions: CSS total of 28 KiB under conditions
  ([ADR-022](../decisions/ADR-022-css-budget.md)); a custom map is researched, React Flow stays
  ([ADR-023](../decisions/ADR-023-diagram-architecture.md), proposed). Phase 19.4 needs its own authorization.
- Phase 19.4 authorized: [scope](phases/phase-19.4.md), [report](reports/PHASE-19.4-REPORT.md). Design System 2.0 and a custom map stand beside what the site uses;
  no page had moved. Accepted with the order for Phase 19.5. React Flow stays until all conditions of ADR-023 are met.
- Phase 19.5 authorized on 30 December 2026: [scope](phases/phase-19.5.md), [report](reports/PHASE-19.5-REPORT.md). New homepage and navigation on `release/watlas-v2`
  ([ADR-024](../decisions/ADR-024-watlas-v2-branch.md)); production keeps the old look until Phase 19.10. CI green at 58a8492.
- Phase 19.6 authorized on 30 December 2026: [scope](phases/phase-19.6.md), [report](reports/PHASE-19.6-REPORT.md). Explore, search, collections and guides in the new look on `release/watlas-v2`,
  merged without a pull request as the owner decided. CI green at 894bd36.
- Phase 19.7 authorized on 31 December 2026: [scope](phases/phase-19.7.md), [report](reports/PHASE-19.7-REPORT.md). Workflow page and workspace in the new look, with the custom map
  ([ADR-023](../decisions/ADR-023-diagram-architecture.md)); a person tries the map on a real phone, in Safari and with a screen reader before Phase 19.10.
  Merged into `release/watlas-v2` without a pull request. Afterwards width, pointers and small answers to the hand, with new limits ([ADR-027](../decisions/ADR-027-play-and-room.md)). CI green at 089dec6.
- Phase 19.8 authorized on 31 December 2026: [scope](phases/phase-19.8.md), [report](reports/PHASE-19.8-REPORT.md). My workflows in the new look, merged into `release/watlas-v2` without a pull request, CI green at 82b61c7.
- Phase 19.9 authorized on 1 January 2027: [scope](phases/phase-19.9.md), [report](reports/PHASE-19.9-REPORT.md). The last pages in the new look, icon, motion, repairs at all widths and in Firefox. Merged into
  `release/watlas-v2` without a pull request, ready for review by the owner. Phase 19.10 needs its own authorization.
