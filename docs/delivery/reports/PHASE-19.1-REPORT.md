# Phase 19.1 — Visual audit and UX research

Date: 29 December 2026. Base `c38bc8d`. [Scope](../phases/phase-19.1.md). Documents and screenshots only: no change to interface, CSS, logic,
content, schema, dependencies, saved data, SEO, security or privacy.

## Result

The owner's judgement is confirmed. Watlas is orderly, fast and accessible, and it has almost no visual identity. The cause is missing design
decisions, not poor construction. One finding cannot wait for a redesign:

**Vietnamese page titles are broken on Windows, on production.** "phần mềm" is drawn as "phâ\`n mê\`m"
([screenshot](../../design/evidence/phase-19.1/workflow-1440-light.webp)). 70 of 138 Vietnamese pages are affected, among them 60 of 100
workflow titles. The chosen typeface was never shipped, and its fallback, Georgia, has no ơ, ư or any letter of the Vietnamese
Unicode block (U+1EA0–1EF9): eight are drawn as a base letter with a detached accent, the rest come from Times New Roman. A tested interim repair needs one token
and no policy or budget change; it alters the look of every title, English included. It is not applied, because this phase may not change CSS.

Other main findings:

1. Watlas shows its one distinctive object, the workflow map, only after a workflow is opened, and there too small: labels of about 10 px in most workflows, 7.5 px on phones.
2. One blue has six jobs and one outline marks everything, so nothing leads. 22 collection cards share one design.
3. On phones the start button is at a median of 1,375 px, and the first action of the first step 1,423 px below its heading.
4. Search returns nothing for "sửa bug", although a debugging workflow exists.
5. A redesign has almost no room: 86 bytes of CSS on workflow pages, 385 bytes of HTML on Explore. The security policy blocks fonts and images.

## Documents

| Document | Content |
| --- | --- |
| [DESIGN_AUDIT](../../design/redesign/DESIGN_AUDIT.md) | Brand, type, color, layout, components, polish, symptoms and root causes |
| [UX_AUDIT](../../design/redesign/UX_AUDIT.md) | Three reader groups (hypotheses), eleven journeys, accessibility checks, states |
| [COMPETITIVE_RESEARCH](../../design/redesign/COMPETITIVE_RESEARCH.md) | Eleven products observed live; principles that fit and do not fit |
| [DESIGN_SCORECARD](../../design/redesign/DESIGN_SCORECARD.md) | Sixteen scores with reasons |
| [UI_ISSUES](../../design/redesign/UI_ISSUES.md) | 45 issues: 1 P0, 14 P1, 23 P2, 7 P3 |
| [COMPONENT_INVENTORY](../../design/redesign/COMPONENT_INVENTORY.md) | Every page, component and stylesheet, with coupling and risk |
| [FEATURE_PRESERVATION](../../design/redesign/FEATURE_PRESERVATION.md) | What must survive, what guards it, and what guards nothing |
| [REDESIGN_PRIORITIES](../../design/redesign/REDESIGN_PRIORITIES.md) | Direction, order of work, seven decisions for the owner |

## Method

- The built site was opened in Chrome in 25 states at five widths in light and dark: 246 combinations, since the map dialog exists only below 900 px. Each was
  captured and measured. The 43 screenshots that the documents cite are stored in `docs/design/evidence/phase-19.1/`.
- Production was checked for the title defect (Chrome and Edge), redirects and loading time.
- Four AI agents worked on separate areas: visual design, UX and accessibility, competitive research, frontend architecture. The lead agent took the
  captures, checked the claims that decide priorities, removed those that failed (listed at the end of UI_ISSUES) and wrote the scores and priorities.
- An earlier draft of this phase was made without a browser. It was not merged; its claims were kept only where the current build confirmed them.

## Coverage

| Screen | States captured |
| --- | --- |
| Home, search, navigation | Vietnamese, English, results, no results, failure |
| Explore, domain | List, domain, filters open, no results |
| Collections, guides, about, 404 | Index, collection, learning path, guide, about, not found |
| Workflow and workspace | Before start, loading, step, decision, changed choice in English, completed, map dialog |
| My workflows | Empty, with saved, active and completed work |

## Limits

- No real reader took part. Needs, feelings and trust are hypotheses, marked as such. Scores are judgement.
- One Windows computer; Chrome, with Edge for one check. No macOS, iOS, Android, Linux, Firefox or Safari, no physical phone, no screen reader. No WCAG
  conformance is claimed.
- Competitor sites were seen once, at 1440 px, without login. Read.cv has closed and could not be observed.
- Most stored screenshots are light; both themes were examined.
- Loading times are three laboratory runs per page, not field data.

## Verification

| Check | Result |
| --- | --- |
| Governance and Markdown links | Passed |
| Lint | Passed |
| Secret scan, whole history | Passed |
| Release budget on the audited build | Passed |
| Unit tests, local Windows | 733 passed, 20 skipped, **12 failed**. The failures are Git tests that hit their time limit and two symlink tests without the Windows permission. This branch changes no code; CI on Linux decides |
| Typecheck, end-to-end tests, full release check | Not run locally; left to CI |
| Independent review | A separate agent checked 34 claims, requested changes on four points and eleven details; all were corrected. Second verdict: Approve |

## Next

Phase 19.2 is not started and needs the owner's authorization and the seven decisions in
[REDESIGN_PRIORITIES](../../design/redesign/REDESIGN_PRIORITIES.md#decisions-needed-from-the-owner-before-phase-192).
