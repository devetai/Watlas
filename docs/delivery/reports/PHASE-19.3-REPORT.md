# Phase 19.3 report: high-fidelity mockups

Status: **Accepted by the owner on 30 December 2026.** Phase 19.4 has not begun and needs its own authorization.

Open [the review page](../../design/mockups/index.html) from a local copy. Start with
[HIGH_FIDELITY_DESIGN](../../design/mockups/docs/HIGH_FIDELITY_DESIGN.md).

## Delivered

- A clickable mockup of every main screen with the real content of 100 workflows, the real engine, search and rules for saved data.
- 28 screens and states as 67 pictures: 1440, 768 and 390 px, light and dark, Vietnamese and English; the site of today beside the new design.
- Page, workspace, map, component, interaction and responsive specifications, and the [review record](../../design/mockups/docs/DESIGN_REVIEW.md).
- [ADR-022](../../decisions/ADR-022-css-budget.md): 8 KiB of CSS a page stays, 28 KiB in total. Accepted by the owner with conditions; the release
  check is not changed yet.
- [ADR-023](../../decisions/ADR-023-diagram-architecture.md), **proposed**, with a measured [prototype](../../design/diagram-prototype/RESULTS.md) of a custom map beside
  React Flow and beside React Flow loaded late.

## Independent review of the design

Three rounds by an agent that built nothing: 7.7, 8.2, **8.5 of 10** (target 8.5). It is a judgment with evidence and does not replace the owner's.
Later axe found two faults that all three rounds had missed; both are fixed.

## Checks of the mockup

| Check | Result |
| --- | --- |
| Journeys in both languages at 1440 and 390 px (`flows.mjs`) | 48 of 48 pass on the final source |
| Pictures with measurement of overflow, contrast, names, size of targets (`capture.mjs`) | No fault reported |
| axe-core 4.14.1 on 56 pages, without its contrast rule | 54 clean; the component board repeats one navigation on purpose |
| CSS for the build phase (`css-split.mjs`) | Pages 4,718 to 8,048 of 8,192 bytes; all files 23,673 of 28,672 |
| Types (`tsc -p docs/design/mockups`) | Pass |

Repository, on Windows: quick checks, site build and budgets passed on `4d6479f`; lint and secret scan on `42f618f`, which changed only documents. Some
browser and unit tests fail on this computer in the same way on `main`. CI was green for both commits. (This paragraph was missing until Phase 19.4.)

## Not tested

Screen reader, real phone, Safari, Firefox, and real readers. "Clear within five seconds" is a hypothesis.

## Open points

1. Decided on 30 December 2026: the design is approved, with one change that the owner asked for: the shared part of a route is one line and parts only at
   the choice. On a phone the map opens readable and scrolls; "Vừa khung" shows all of it. The independent review was not repeated after that change.
2. The workflow page has 144 bytes of CSS left, counted without React Flow. Rules for pages without JavaScript and for zoom are not in that number.
3. React Flow stays until all nine conditions of ADR-023 are met in production code.
4. Today's map in production has a naming fault that axe finds (WCAG 2.5.3): the spoken name of a step differs from its visible words.
5. Reload with the search open loses the typed words. Minor.
6. The mockup replaces the button "Áp dụng" of the filters: a choice works at once.

## Scope

Everything is in `docs/`. Interface, engine, search, content, storage, dependencies, SEO, security and privacy of the site are unchanged. The brief asks for a
pull request; the owner's later rule sends finished work to `main` directly, and the mockups are not part of the site.
