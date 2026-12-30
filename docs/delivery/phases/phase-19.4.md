# Phase 19.4: Design System 2.0

Owner authorized this phase on 30 December 2026. The design of Phase 19.3 is approved and is the reference. Phase 19.5 is not authorized.

Goal: the approved design as tokens, parts, drawings and layouts in `@watlas/design-system`, ready for pages to move over in groups. **The site does not
change its look in this phase.**

- [x] WTL-P19.4-001 Audit of today's package, classes and CSS; migration plan.
- [x] WTL-P19.4-002 Tokens in three layers, themes, type, space, layout patterns, motion.
- [x] WTL-P19.4-003 Primitives and product components with typed properties.
- [x] WTL-P19.4-004 Cartographic drawings and the diagram states.
- [x] WTL-P19.4-005 Custom map in production code beside React Flow, not used by the site; decision in ADR-023.
- [x] WTL-P19.4-006 Showcase that opens from a file; light, dark, Vietnamese, English, all states.
- [x] WTL-P19.4-007 Tests: contrast, accessibility, package direction, CSS size, visual regression.
- [x] WTL-P19.4-008 Independent review, corrections, report.

How the brief was read:

- **Colors.** The brief names ivory, forest green and amber, and also says that exact values come from the approved mockup. The mockup decides.
- **Structure.** One package. Today's `tokens.css` and `primitives.css` stay as they are, because the site uses them; version 2 has its own exports.
- **Parts that the design does not have** (switch, drawer, textarea, tag beside chip) are not built. The brief asks only for what Watlas needs.
- **React Flow** stays unless every condition of ADR-023 is met. A real phone and a screen reader are among them.
- **CSS limit.** The number in the release check changes when pages move over, as ADR-022 says. This phase measures the parts.
- **Publication.** Finished work goes to `main` as AGENTS says. A branch is pushed first, so that the Vercel preview can be checked.

Out of scope: moving pages, workflow engine, search logic, content, storage keys, SEO, security, privacy, new dependencies, CI.

Results: [report](../reports/PHASE-19.4-REPORT.md), [design system](../../design/DESIGN_SYSTEM.md), [migration](../../design/DESIGN_SYSTEM_MIGRATION.md).
