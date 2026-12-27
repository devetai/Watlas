# Accessibility

Target WCAG 2.2 AA, not a claim of conformance until reviewed. Verify keyboard, focus,
semantic controls, screen reader labels, logical reading order, contrast light/dark,
reduced motion, accessible diagram step list, mobile touch targets (aim >=44px),
code horizontal scroll without page overflow. Check empty/error/success states.

## Rules in force since Phase 14

- After start, complete, choose, preview and a link into the workspace, focus is on the step
  heading. After removing something it is on the heading of the section it left.
- A locked "Hoàn thành bước này" stays focusable (`aria-disabled`) and names its reason.
- Live regions exist before they are needed; only their text changes.
- The map has a skip control. Every node is also a button in the step list.
- Selection never depends on color alone, including in forced colors.
- Text hidden for layout uses `.sr-only`; a shortened label has its full text elsewhere.
- Layout shift stays under 0.1 on every page type, also when returning to work in progress.

Checked by `apps/web/e2e/accessibility.spec.ts` and `ux-journeys.spec.ts`. Not covered: a real
screen reader, voice control and physical devices.
