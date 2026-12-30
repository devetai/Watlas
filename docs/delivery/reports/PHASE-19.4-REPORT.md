# Phase 19.4 report: Design System 2.0

Status: **Ready for review by the owner.** Phase 19.5 has not begun and needs its own authorization. The site looks and behaves as before.

Open [the showcase](../../../packages/design-system/showcase/index.html) from a local copy, after `pnpm design:showcase`.

## Delivered

- `@watlas/design-system` version 2 beside version 1: tokens in three layers, two themes, cut fonts, seven page layouts, 25 primitives, 28 product components, the drawings
  of the map. [Specification](../../design/DESIGN_SYSTEM.md), [rules](../../../packages/design-system/AGENTS.md).
- `@watlas/diagram/map`: the custom map in production code beside React Flow. The site does not use it. [Record](../../architecture/diagram/README.md).
- A showcase that opens from a file, with every part and state, light and dark, Vietnamese and English.
- [Migration plan](../../design/DESIGN_SYSTEM_MIGRATION.md): what stays, changes and goes, six groups of pages, what the release checks need.
- [ADR-022](../../decisions/ADR-022-css-budget.md) and [ADR-023](../../decisions/ADR-023-diagram-architecture.md) with the state of their conditions.

## Decisions of the owner during the phase

- The fonts were cut with a tool that is not part of the project: 243,048 to 150,948 bytes.
- The search field and the select were redrawn, and parts are smaller on computers than in the mockup. Before that, 45 parts and states were equal to the
  mockup in 132 comparisons.

## React Flow stays

Three of nine conditions are met. Open are a screen reader, a real phone and Safari, the site's own tests against the new map, and checks in CI.

| Workflow page, gzip | React Flow today | Loaded late | Custom map |
| --- | ---: | ---: | ---: |
| Script at the start | 186,141 | 85,684 | 92,169 |
| Script in all | 186,141 | 188,046 | 92,169 |
| CSS, limit 8,192 | 8,113 | 8,520 | 6,640 |

## Independent review

An agent that built nothing: **pass after repairs**, with 3 blocking findings, 8 that should be repaired and 14 small ones. Blocking were a dialog that closed on a press
inside it, two map tests broken by the new sizes, and names of map steps that voice control may miss.

A second round confirmed all repairs with the reviewer's own cases and named one more fault: a toast broke into rows. It is repaired too. The five small points
of that round are repaired, except the short sample text of the large search field, which real pages must not copy.
The reviewer did not see the repairs of the second round.

## Checks

On Windows with Chrome 159.

| Check | Result |
| --- | --- |
| Unit tests of both packages, with contrast, structure, fonts and geometry | Pass |
| Browser tests of the design system: axe in both themes at 390 and 1440 px, keyboard, 320 to 1920 px, 200% text, forced colors, reduced motion, no script | 58 pass. In the last run Chrome crashed in one of two parts; the two tests it hit passed when repeated four times each |
| Browser tests of the map, with axe and the phone dialog | 29 pass |
| Deliberate errors | Map 16, components 20, structure 6: all found |
| Pictures: 75, made after the review | Stable in repeated runs; one letter may move by a part of a pixel, so 30 pixels are allowed. A part 1 px higher is found |
| Built site against the commit before | 189 of 303 files identical, 113 pages differ only in the name of one script; that script grew by 45 bytes |

## Not tested

Screen reader, real phone, Safari, Firefox, a laptop with a touch screen, real readers.

## Open points for the owner

1. **CSS inside the HTML.** Astro writes small CSS files into the page, where the release check does not count them. Counted in full, the new workflow page has 9,313
   bytes, and 7,838 when grouped into one file. To be decided before pages move.
2. **One publication or several** when pages move: recommended is one branch, published once.
3. **Browser tests in CI.** The tests of the new package and map run by hand. CI is changed only with the owner's consent.
4. **Room.** With the fonts about 10,000 bytes remain in the limit of the whole site, and ten more files bring it close to the limit of 290.
