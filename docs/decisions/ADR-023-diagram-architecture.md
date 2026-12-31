# ADR-023: Custom workflow map in place of React Flow

Status: **Accepted; React Flow is removed in Phase 19.7** (owner, 31 December 2026, see [the change of condition 1](#change-of-31-december-2026)). Before that: direction accepted, removal postponed. The owner approved the research on 29 December 2026 and prefers the custom map if both ways pass. On
30 December 2026 the owner accepted how it opens on a phone. Phase 19.4 built it in production code beside React Flow; React Flow (ADR-006) stays in the site
until every condition below is met.

## Context

The map is a read-only drawing of a small graph: at most 12 steps today, one choice or none. It is drawn by React Flow 13.1.0 and laid out by
Dagre 3.1.5. The chunk that holds them is the largest script of the site, and a workflow page loads 186,094 of 204,800 allowed bytes.

The design of Phase 19.3 needs one line that parts into branches, names in a readable column, rows as high as their text, and a map without script. ADR-022
leaves the workflow page 144 bytes of CSS, counted without React Flow.

[Criteria](../design/diagram-prototype/ACCEPTANCE_CRITERIA.md) were fixed before the prototype was built.
[Results](../design/diagram-prototype/RESULTS.md) hold the evidence and its limits.

## Options, measured in real builds of the site (gzip bytes)

| Workflow page | A: today | B: React Flow loaded when needed | C: custom map |
| --- | ---: | ---: | ---: |
| JavaScript at start | 186,094 | 85,726 | 89,707 |
| JavaScript with the map shown | 186,094 | 188,039 | 89,707 |
| CSS, limit 8,192, look of today | 8,113 | 8,520 | 6,101 |
| Map drawn, wide screen, two passes | 1.81 / 1.89 s | 1.99 / 2.20 s | 1.56 / 1.49 s |
| Press to map, phone, two passes | 0.33 / 0.35 s | 0.64 / 0.80 s | 0.17 / 0.16 s |
| Workspace usable, two passes | 1.47 / 1.57 s | 1.24 / 1.49 s | 1.41 / 1.42 s |
| Own source of the map | 15,693 bytes | the same and a loading part | 35,880 bytes |

Times are medians of 6 visits for each pass, with a processor slowed four times, on a computer that was not quiet. B was not built at its best: loading the
map in an idle moment could hide much of its wait.

- **B** is the smallest change and the best for a reader who never opens the map. On a wide screen the map is always seen, so it saves nothing
  there, shows the map later, and passes the CSS limit only after cuts.
- **C** saves 96,387 bytes of JavaScript on every workflow page and draws the map fastest. For the time until the workspace can be used the passes
  disagree, so no gain is claimed. Its price is own code.

## Decision (proposed)

Take C: an own map of SVG lines and HTML names in `packages/diagram`, called with the same properties as today and with no new
runtime dependency. It differs from today in these points: on a phone it opens readable and scrolls, and "Vừa khung" shows all of it; lines have no
arrowheads and are not spoken one by one; a map taller than its room takes the wheel before the page.

- State comes from one model, `diagramModel`. It is split from the layout so that it no longer imports Dagre.
- Layout grows with the graph, not with the number of ways through it.
- Zoom, pan, fit, reveal of the shown step and the overview on phones stay.
- The map cannot change a session.

## Conditions before React Flow is removed

1. A screen reader has read the map, and it was used on a real phone, with two fingers and double tap in Safari. axe still finds no violation.
2. The map is built in production code beside React Flow, with all properties of the prototype and the look of the approved design.
3. State parity for all workflows and languages runs as a test in CI.
4. Independent review of that code.
5. All browser tests pass. A test that names React Flow is changed to test the same behavior, never dropped.
6. JavaScript and CSS are measured in the built site and stay inside every budget.
7. No step is cut without a sign and the reader is never held in the map: shown in the real dialog on a phone and at 1280 × 720.
8. Checks that are proven to fail run in CI: state, geometry, walked lines, forced colors, phone dialog. Among them the three errors that
   the second review could still hide.
9. Every form of the map uses one layout.

Removal is a change of its own, so it can be reverted alone. Then ADR-006 is marked as replaced.

State after Phase 19.4, with evidence in [the diagram record](../architecture/diagram/README.md):

| Condition | State |
| --- | --- |
| 2, 3, 9 | Met |
| 4 | Reviewed on 30 December 2026 by an agent that built nothing: pass after repairs. Repairs made |
| 6 | Measured in a copy of the site; again when the new page exists |
| 7 | Met in Chrome |
| 8 | State, geometry and walked lines run in CI. Forced colors and the phone dialog run by hand: more in CI needs the owner's consent |
| 1 | Open: screen reader, real phone, Safari |
| 5 | Open: the site's tests have not run against the new map; eight name classes of React Flow |

Measured in real builds in Phase 19.4 (gzip bytes, workflow page): React Flow today 186,141 of script; loaded late 85,684 at the start and 188,046 in all;
custom map 92,169. CSS 8,113, 8,520 (over the limit) and 6,640.

### Change of 31 December 2026

The new workflow page and React Flow do not fit into 8,192 bytes of CSS together: the old look with React Flow needs 8,520, the approved design without it about 8,048. The owner agreed that
the custom map is used on `release/watlas-v2` from Phase 19.7. **Condition 1 is not dropped:** screen reader, real phone and Safari are tried by a person
before the release in Phase 19.10, and that release waits for it. Production keeps React Flow until then. All other conditions are met in Phase 19.7.

| Condition | State in Phase 19.7 |
| --- | --- |
| 1 | **Open.** Nobody has tried a screen reader, a real phone or Safari yet |
| 2, 3, 4, 7, 9 | Met before. State parity no longer needs the old model: the test holds the rules a second time |
| 5 | The workspace uses the map; the tests of the site are changed together with it |
| 6 | JavaScript of a workflow page 113,764 of 204,800 bytes. CSS is measured when the whole page is finished |
| 8 | Forced colors and the phone dialog run in CI ([ADR-026](ADR-026-browser-tests.md)); all 17 deliberate errors are found |

React Flow and Dagre are removed as a change of its own: 22 packages leave the lockfile, none is added or changed.

## Independent review of the prototype

The reviewer accepted C as the direction and refused it as finished: after a double tap on a phone the reader was held in the enlarged map, on a wide
screen rows were cut without a sign, and some checks could not fail. State, layout, selection, keyboard, policy and scale were confirmed with the
reviewer's own code; the saving of about 94 KiB too. A second review confirmed the repair: criterion 5
passes, criterion 8 stays open until a screen reader and a real phone were used.

Loading C late was considered: it saves 4 KB and adds a request and a failure state, so only the large map loads late.

## Consequences

More than twice as much own source as today. The code for zoom and touch is the part most likely to fail. No more updates of React Flow, Dagre and
what they bring; third-party packages in the scripts fall from 26 to 10. Moving steps by hand or graphs far beyond 100 steps would need a new
decision.
