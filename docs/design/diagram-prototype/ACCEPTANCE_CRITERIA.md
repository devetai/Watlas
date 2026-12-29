# Workflow map: acceptance criteria

Fixed on 29 December 2026, **before** the prototype was built or measured. A criterion may not be weakened afterwards; a change is recorded below
with its reason. The owner's order: replace React Flow only if the prototype passes every criterion and has a clear benefit.

## Candidates

| | Candidate |
| --- | --- |
| A | Today: React Flow 13.1.0 and Dagre 3.1.5, loaded with the workspace |
| B | The same, loaded only when the map is about to be seen |
| C | Custom map: SVG lines, HTML names, no new runtime dependency |

All three take the same input: `workflow`, `session`, `view`, `onPreview`, `locale`, `overview`.

## Must pass (candidate C)

| # | Criterion | Pass when |
| --- | --- | --- |
| 1 | Layout | Same input gives the same drawing. No step overlaps another, no line runs through a foreign step, no name is cut or covered. All real workflows, and the generated set below |
| 2 | Branches | Every option is visible with its name, also one that leads straight to a later step. Joins are visible |
| 3 | Active and completed path | State of every step and line equals `diagramModel` for every reachable session of every real workflow |
| 4 | Selection | A press on a step calls `onPreview` once with its ID and changes no progress |
| 5 | Zoom and pan | In, out, fit; drag when enlarged; the page still scrolls over the map; an overview returns to fit; the step on screen is brought into view. Limits as today |
| 6 | Responsive | 320, 390, 768, 1440 and 1920 px, and 200% text: no sideways scroll of the page, text at least 12 px at the first view or a readable alternative at once |
| 7 | Keyboard | Every step reachable with Tab, opened with Enter and Space, focus always visible and never outside the visible part. No trap |
| 8 | Accessibility | Name, kind, state and branch are spoken; active and shown step are marked; state without color; 4.5:1 text, 3:1 signs and lines; forced colors; reduced motion; no axe violation |
| 9 | Execution semantics | The map imports no transition and cannot change a session |
| 10 | Progress | Sessions saved by today's site draw correctly, also with a changed choice and with an unknown or incomplete record |
| 11 | Content policy | No runtime dependency, no inline style in static HTML, no request, works under today's CSP |
| 12 | Scale | 100 steps and 1,000 connections (the limit of the schema) draw without failure. Time to first drawing for real workflows not slower than A. Layout time grows with the size of the graph, not with the number of possible ways |

## Compared for all candidates

- JavaScript and CSS a workflow page loads, gzip, from a real build of the site; at start and after the map is shown.
- Time to first drawing and time of an update, median and 95th percentile, 4× slowed processor.
- Number of elements in the page.
- Maintenance: own lines of code, dependencies and their updates, tests tied to foreign class names, rules that must be known.

## Test graphs

1. All real workflows, in both languages.
2. Named real cases: no choice, two, three and four ways, an option without a step, joins at different places.
3. Generated from a fixed seed: 2, 12, 30, 60 and 100 steps; 2 to 10 options; choices one after another (10 choices are 1,024 ways); choices inside
   choices; long titles without spaces; the most connections the schema allows.

## Clear benefit

C must save at least 40 KB gzip of JavaScript on a workflow page compared with A, and must not be worse than B in any required criterion.
If B and C both pass, the owner prefers C.

## Not decided here

React Flow stays in the site until feature parity, independent review and regression tests are complete **in production code**. This prototype is
evidence for the decision, not its execution.

## Changes to these criteria

None.
