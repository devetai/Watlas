# Phase 19.5: Homepage and global navigation

Owner authorized this phase on 30 December 2026. It goes to `release/watlas-v2`, not to `main` ([ADR-024](../../decisions/ADR-024-watlas-v2-branch.md)). Phase 19.6 is not authorized.

Goal: the two home pages in the approved design, with the header, search entry and footer that all pages will use.

- [x] WTL-P19.5-001 Integration branch, its CI and its cleanup.
- [x] WTL-P19.5-002 CSS inside HTML counted; 8 KiB for a page, 28 KiB for the site.
- [x] WTL-P19.5-003 Browser tests of design system and map in CI.
- [x] WTL-P19.5-004 Layout, header, phone menu, search dialog, theme, language, footer.
- [x] WTL-P19.5-005 Home: opening with a real route, featured, fields, paths, collections, guides.
- [x] WTL-P19.5-006 Fonts in the build: limits, release inventory, cache, security policy, notices.
- [x] WTL-P19.5-007 Tests for home, navigation and pages without script; nothing of today's tests is lost.
- [x] WTL-P19.5-008 Visual review, independent review, corrections, report.

How the brief was read:

- **Other pages keep the old look on the integration branch.** Old and new CSS share names, so a page has one of them. Each page gets the new header together with its own phase.
- **Recently updated** is left out: the content has versions but no dates.
- **Learning paths** exist in Vietnamese and are shown. English has none, so the section is absent there.
- **Shortcut** (owner, 30 December 2026): Ctrl+K, on macOS Cmd+K. Escape closes the search. It does not fire while somebody types in a field. No "/".
- **Security policy** (owner, 30 December 2026): `font-src 'self'` is added for the fonts of the site; every other directive stays.
- **Featured** is chosen in a data file of the app that the build checks. A field in the content contract would change the schema of the content repository.

Out of scope: the full search page (19.6), other pages, engine, ranking, storage, content, contracts, production.

Results: [report](../reports/PHASE-19.5-REPORT.md).
