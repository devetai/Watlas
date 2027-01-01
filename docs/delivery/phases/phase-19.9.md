# Phase 19.9: Responsive, dark mode and motion polish

Owner authorized this phase on 1 January 2027. It goes to `release/watlas-v2`, not to `main` ([ADR-024](../../decisions/ADR-024-watlas-v2-branch.md)). Phase 19.10 is not authorized.

Goal: every screen is of one piece, at every width, in both themes and languages; nothing new to do for the reader.

- [x] WTL-P19.9-001 Audit of all screens: widths, themes, languages, styles in the code.
- [x] WTL-P19.9-002 The last pages in the new look: About and the page for a missing address; old styles deleted.
- [x] WTL-P19.9-003 Icon and sharing images with the approved mark.
- [x] WTL-P19.9-004 Answers of controls, motion, code blocks, a phone lying down.
- [x] WTL-P19.9-005 Tests in Chrome and Firefox, accessibility, performance, independent review, scorecard, report.

How the brief was read:

- **CSS:** the brief names 8 and 28 KB; the limits since ADR-027 are 10 and 40 KiB.
- **Merging:** without a pull request, as the owner said on 30 December 2026.
- **The approved design stays.** Where something already holds, it is checked and left alone.
- **Browsers:** Chrome and Firefox as installed on the computer of the owner. WebKit would need a download and is left to the trial on real devices before Phase 19.10.
- **Pictures:** compared on Windows with pictures made on Windows. CI takes pictures on Linux without comparing them.

Out of scope: engine, storage, content, search logic, security policy, production.

Results: [report](../reports/PHASE-19.9-REPORT.md).
