# Workflow diagram: architecture

The site draws the map itself, with SVG lines and HTML names. React Flow and Dagre left in Phase 19.7 on `release/watlas-v2`; production on `main` keeps
them until Phase 19.10. Why, and what is still open: [ADR-023](../../decisions/ADR-023-diagram-architecture.md) and [below](#conditions-of-adr-023). How the
map looks: [diagram specification](../../design/mockups/docs/DIAGRAM_DESIGN_SPEC.md).

| | |
| --- | --- |
| Import | `@watlas/diagram/map`: `WorkflowMap`; `@watlas/diagram/states`: `routeStates`, without any component |
| Properties | `locale`, `workflow`, `session`, `view`, `onPreview`, `overview` (on a phone: zooming out ends in the whole map) |
| Size | It takes the width of its place and is never higher than the screen: 3.5rem less in a page, 7.5rem less in a dialog. The legend is part of that height |

## Structure

```
@watlas/workflow-core
        |
packages/diagram/src/state.ts            rules about sessions: graphState()
        |
   map/states.ts     names of the states for drawings: routeStates()
   map/rows.ts       joins state, places and words
   map/index.tsx     the map
   map/zoom.ts       zoom, pan, bring into view

packages/design-system/src/cartography
   graph.ts     what a drawing knows about a graph; no other package
   layout.ts    the one layout: row, rank and column of everything
   route.ts     lines between the places; counting of steps and ways
   figure, chain, cover, strand, strip, library-motif      flat drawings
   wide-route, large-route                                 across the page, with names
   marks, step-sign, route-line, route-key                 signs, lines, legend
```

- A drawing gets a graph, a field and, where state is shown, `RouteStates`: plain data from `routeStates(workflow, session)` in `@watlas/diagram/states`.
  That file imports no component, so a page with only a strip does not load the map.
- The map reads a session, calls `onPreview` and changes nothing. It imports no transition and no storage.
- Texts of the flat drawings come from the caller. A drawing without a `label` is hidden from screen readers.
- **What is drawn again:** the layout is made once for each graph. A ticked box changes nothing in the map, another step on screen only two rows, a finished
  step only the rows whose state changed.
- **What moves by itself:** only the canvas, only to bring the step on screen into sight. The scale belongs to the reader, also when the width changes.
- Static HTML has no `style` attribute. Only zoom sets a style, through the DOM, after the page has loaded.

## Layout

1. **Rank:** length of the longest way to a step. **Row:** rank, then the order of the branches. One row for each step and each branch without a step.
2. **Column:** a line holds a column that nothing else uses in its rows. It changes the column only between two rows. So no line meets a foreign step.
3. Flat drawings put a whole rank in one place. Steps of one rank never share a column, so the same columns serve them.
4. Where some branches join, the step stands at the mean of the ways, as in the approved drawings.

The mockup listed every way through the graph. That stops working with several choices: 32 in a row are 4,294,967,296 ways. The layout grows with rows and
lines. Lines that a flat drawing repeats are chosen so that few of them show every connection. For all 100 workflows, and the 13 in English, the lines are the
same as in the mockup, character by character; `cartography.test.tsx` compares them with a listing of the ways.

Branches stand in the order of `edges`, as in the mockup. In one workflow, `architecture-decision-record`, the order of `options` is different.

## Tests

| Runs | What | Where |
| --- | --- | --- |
| In CI, with `pnpm test` | State, words and lines of the finished HTML against the rules of the engine, written a second time inside the test: every reachable session of every workflow, both languages, saved, changed and damaged records | `map-state.test.ts` |
| | One small workflow with every state written out by hand | `state.test.ts` |
| | No overlap, no line through a foreign step, a free way for each connection; real and generated graphs up to 100 steps and 1,000 lines | `map-layout.test.ts` |
| | Scale, limits, zooming out ends in the whole map | `map-zoom.test.ts` |
| | One layout, equal to the approved drawings; names of drawings; no `style` | `design-system/tests/cartography.test.tsx` |
| In CI, own job | Real touches in a dialog of 390 × 664, wheel, keys, a press moves nothing, a new width, the open legend, forced colors, contrast, 200% text, 320 to 1,440 px | `tests/browser/map.browser.ts` |
| In CI, own job | axe, WCAG 2.2 AA: page and phone dialog, light and dark, both languages | `tests/browser/axe.browser.ts` |
| By hand | Deliberate errors that the tests in CI must find | `tests/can-fail.mjs` |

From the repository root, after `pnpm content:build`. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` names an installed Chrome; without it the Chromium of Playwright runs:

```
node packages/diagram/tests/browser/build.mjs
pnpm exec playwright test -c packages/design-system/playwright.design.config.ts --project=map
node packages/diagram/tests/can-fail.mjs
```

On a screen from 60rem with a mouse the root size is 15 px and a target 37.5 px. With a finger it stays 16 px and 44 px on every screen. The first view never makes
the map smaller, because the smallest words have 12.2 px there.

## Short HTML

Drawings stand in the HTML of every page, so they are written short: all lines of one state are one path, all shading is one path, all signs of one state
are one path, numbers have one decimal, and "open" is left out because it is the default. `cartography.test.tsx` reads the points back and compares them
with the pieces one by one.

| Average of a workflow page, bytes | Before | After |
| --- | ---: | ---: |
| Signs of steps, all | 4,489 | 2,038, 116 for each |
| Strip | 2,735 | 1,207 |
| Lines of the route across the page and its helpers | 3,583 | 1,837 |

## Measured in Phase 19.7

The largest real workflow (`article-performance-review`, 12 steps) and a generated one with 40, Chrome, processor slowed 4 times, medians in
milliseconds from three rounds of 25, old and new code in turn. **The computer was busy**, so only the relation counts.

| | 12 steps, before | 12 steps, now | 40 steps, before | 40 steps, now |
| --- | ---: | ---: | ---: | ---: |
| First drawing | 35–42 | 46–55 | 142–175 | 148–207 |
| Box ticked | 4.2–5.1 | 1.3–1.8 | 10.9–14.2 | 1.4–1.7 |
| Other step on screen | 6.0–7.0 | 3.4–4.4 | 13.3–15.8 | 4.0–6.8 |
| Step finished | 24–31 | 24–28 | 21–28 | 23–28 |

On the same computer without the brake the first drawing took 2.5 and 5.9 ms. "Before" is the new map at the start of the phase, not React Flow.

Styles of the map and of the drawings that a workflow page loads, minified, packed together with gzip: 1,803 bytes before the phase, 1,568 now. The scripts of a
workflow page: 113,764 bytes of 204,800, measured with the page half done.

## Measured in Phase 19.4

Real builds of the whole site in copies outside the repository, 30 December 2026, gzip bytes, with the functions of the release check.

| Workflow page | Before this phase | A: site now | B: React Flow loaded in an idle moment | C: new map |
| --- | ---: | ---: | ---: | ---: |
| JavaScript at start, limit 204,800 | 186,094 | 186,141 | 85,684 | 92,169 |
| JavaScript that the page fetches in all | 186,094 | 186,141 | 188,046 | 92,169 |
| CSS, limit 8,192 | 8,113 | 8,113 | 8,520, over the limit | 6,640 |
| JavaScript of the site | 215,640 | 215,687 | 216,835 | 121,618 |

- **The site did not change:** of 303 files only the script of the workspace has other content, 47 bytes more, because the state rules became a function of
  their own. HTML, but for the name of that script, and CSS are the same. Nothing of the new map is in it. Of the 142 browser
  tests of the site 139 pass; the same 3 fail before the change, because they build addresses with `\` on Windows.
- B asks for the map as soon as the browser is idle, so a reader should rarely wait (not timed). It still fetches the same bytes, and needs an answer for a part that fails to load.
- C is the new map on a page of the first version. Its colors come from the second version, so only the bytes are meaningful, not that page. They are 2,462
  more than for the prototype: legend, shading and the approved look.
- Own source: 13,811 bytes for today's map, 26,868 for the new one, 2,388 for the state that both share, and 29,867 for the drawings of the
  design system that the new map uses, which other pages use as well.

Time in milliseconds, median / slowest, processor slowed 4 times, both maps in random order, two passes, 12 runs for each workflow and 6 for each generated graph.
**The computer was busy to 95% with other work**, so only the relation of the two is meaningful. The loading of a whole page was not timed again.

| | Today, pass 1 | Today, pass 2 | New, pass 1 | New, pass 2 |
| --- | ---: | ---: | ---: | ---: |
| First: technical-blog | 464 / 792 | 161 / 290 | 54 / 147 | 31 / 47 |
| First: ai-assisted-development | 486 / 944 | 175 / 302 | 104 / 286 | 40 / 82 |
| First: slow-sql-query | 335 / 578 | 194 / 440 | 95 / 162 | 45 / 91 |
| First: article-performance-review | 252 / 449 | 275 / 650 | 46 / 168 | 67 / 95 |
| First: rag-design | 187 / 415 | 287 / 529 | 45 / 105 | 45 / 83 |
| First: generated, 30 steps | 1675 / 1981 | 983 / 1224 | 330 / 1056 | 276 / 342 |
| First: generated, 100 steps | 3576 / 3883 | 4799 / 6154 | 637 / 1527 | 959 / 2555 |
| First: all 100, once each | 285 / 938 | 454 / 1343 | 69 / 358 | 123 / 646 |
| Update: technical-blog | 89 / 304 | 34 / 70 | 34 / 255 | 15 / 48 |
| Update: ai-assisted-development | 136 / 437 | 50 / 85 | 105 / 281 | 18 / 37 |
| Update: slow-sql-query | 75 / 198 | 69 / 109 | 54 / 103 | 37 / 68 |
| Update: article-performance-review | 60 / 95 | 71 / 200 | 27 / 58 | 33 / 131 |
| Update: rag-design | 43 / 209 | 54 / 195 | 32 / 88 | 28 / 45 |

The first drawing of the new map is faster in every median of both passes. So are its updates, except that for some workflows the slowest single run is close.

## Conditions of ADR-023

Condition 1 is open and holds back the release in Phase 19.10, not this branch.

| # | Condition | State | Evidence or what is missing |
| --- | --- | --- | --- |
| 1 | Screen reader, real phone, Safari | **Open** | None of them was available. The spoken names are tested as text only. axe finds nothing against WCAG 2.2 AA on the new code; contrast of 7 : 1 (AAA) is only reported |
| 2 | Production code beside React Flow, properties of the prototype, approved look | Met in Phase 19.4 | `src/map`; compared with the mockup picture by picture, differences in the [specification](../../design/mockups/docs/DIAGRAM_DESIGN_SPEC.md#differences-from-this-mockup) |
| 3 | State parity in CI | Met | `map-state.test.ts` runs with `pnpm test` |
| 4 | Independent review of the code | Met | Reviewed on 30 December 2026: pass after repairs. The repairs are made: a space between name and state for voice control, sizes tested for mouse and finger, distance of the branches in the strip, readable first view |
| 5 | All browser tests of the site pass with it | **Open until the workspace is finished** | The workspace uses the map. Its tests name classes of React Flow; they are changed together with the workspace and test the same behavior |
| 6 | Built site inside every budget | In part | JavaScript 113,764 of 204,800. CSS of the whole page is measured when both views are finished |
| 7 | No cut without a sign, never held | Met in Chrome | Dialog of 390 × 664 with real touches; every finished workflow at 1280 × 720 and with 200% text. Not on a real phone |
| 8 | Checks that can fail run in CI | Met | State, geometry, walked lines and the three hidden errors: `can-fail.mjs` finds all 17 deliberate errors. Forced colors and the phone dialog run in the browser job of ADR-026 |
| 9 | One layout for every form | Met | `layout.ts`; the upright map takes its rows, flat drawings its ranks |

## Limits

- Branches that lead straight to the same step where more than 4 lines arrive share one column. In the upright map each has its own row and name; in the large
  map their names would lie on each other. No workflow does this: use the upright map for such a graph.
- In very large graphs the lines are wider than the names. Correct, not pleasant.
