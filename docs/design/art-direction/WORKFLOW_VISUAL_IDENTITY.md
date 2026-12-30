# Workflow visual identity — Phase 19.2

How a step, its state and the way between steps look in each direction, and how that fits the engine and the diagram package.
See the boards of the prototypes for the full set of drawings, [palettes.html](prototypes/system/palettes.html) for the states
next to each other and [type.html](prototypes/system/type.html) for the labels.

## Rules shared by all three

1. **Shape says what kind of step it is.** It never changes with state.
2. **Fill and line say the state.** Color repeats it, words confirm it.
3. **What you read and what you do are two different things.** The step on screen has its own mark, apart from the active
   step.
4. The map is a view of the engine. It decides nothing, and nothing in it can be moved, connected, added or deleted.

## Shapes

| Type | Count in 100 | A | B, map | B, small | C |
| --- | ---: | --- | --- | --- | --- |
| Start | 100 | Circle | Circle | Circle | Cut-cornered plate pointing along the line |
| Action | 593 | Square | Rectangle with label inside | Square | Circle |
| Decision | 99 | Diamond | Long hexagon | Diamond | Diamond |
| Checkpoint | 103 | Triangle | Box with double lines above and below | Frame with long sides | Square |
| End | 100 | Circle with a dot | Circle with a dot | Same | Thick bar across the line |

C draws the common step as a circle and the check as a square; A and B draw the common step as a square. If ideas are mixed,
only one of these sets may survive. The checkpoint is the weakest shape in B at small size: a frame of 6 to 9 px looks like a
gate, and readers have to learn it (hypothesis). The triangle in A may be read as "warning" (hypothesis).

## States by type

"All" means the treatment is the same for every type apart from its shape.

| State | A | B | C |
| --- | --- | --- | --- |
| **Done**, all | Filled with ink; "đã xong" | Filled with ink, white label, check mark | Filled with line color, tick; "Đã xong" |
| Done, start | Filled circle | Filled circle, no check | Filled plate with tick |
| Done, end | Ring with a light core | Same as open, but filled; no check | Filled bar, no tick |
| **Active**, action, decision, checkpoint | Shape in ochre inside a ring; "bạn đang ở đây", bold | Yellow, 2 px edge, bold label | Larger, thick edge, red arrowhead inside; "Bạn ở đây", bold |
| Active, start | On the board only; opens with the first step active | Before the reader starts: "đang làm" | Before the reader starts: "Bạn ở đây" |
| Active, end | After the last step: "bạn đang ở đây" | After the last step: "đang làm" | After the last step: "Bạn ở đây" |
| **Open**, all | Outline, paper inside | 1 px outline, label inside | Outline in line color; kind of step in words |
| Open, end | Ring with a dot | Ring with a dot | Empty bar |
| **Skipped**, all | Small dashed outline in grey, italic name; "không đi nhánh này" | Dashed box, grey; "Bỏ qua" | 0.7 of the size, dashed, grey; "Không đi nhánh này" |
| **Preview**: on screen, not active | Name underlined 2 px; notice above the step | Corner marks around the node; notice with "Đang xem trước" | Line under the label, "Đang xem"; notice above the step |
| Preview of a skipped step | Same marks, notice alone does not say "other branch"; the line under the title does | Notice says that the step lies on the branch not chosen | Same notice as any preview; the map label says "Không đi nhánh này" |
| **Disabled, locked** | Not a state of a node: every step may be read. The boxes fade and cannot be ticked; the main button turns grey and says how many items are missing | Same; dashed button | Same; dashed button |

A step that was opened stays open to read. "Locked" belongs to the action, never to the node. Do not add a padlock to the map:
it would say that reading is forbidden.

## Connections

| Connection | A | B | C |
| --- | --- | --- | --- |
| Walked | 3 px ink | 2 px ink, drawn on top | 8 px solid in line color, 10 px in the large drawing |
| Ahead | 1 px ink | 1 px grey, small arrow | Two thin lines, hollow |
| Not chosen yet, all ways open | One line before the choice, one line for each way behind it (changed by the owner on 30 December 2026; before, the ways ran side by side) | Same as ahead | Hollow, one track for each way |
| Not taken | 1 px, dashed, grey | 1 px dashed | 2.5 px dashed, grey |
| Direction | From position: start at the top or left | Arrowhead | From position, and the start shape points |
| Branch name | Under the first step of the branch, after the state; on the Home plate above the step | At the wire, or above the rung | Above the first step of each way, also when that way has no step |
| Join | Lines close to one | Dot; an early join has its own rail | Lines meet at 45 degrees |

A leaves the names of the branches out of the workspace map. The current site shows them on the edges, B and C do too. They
must come back, because after a week "why am I on this branch?" is the question a returning reader has (hypothesis).

## Progress

| | A | B | C |
| --- | --- | --- | --- |
| Shown as | One segment for each step: thick, ring, thin; "2/5 bước đã xong" | Full-width bar in blocks: ink, yellow, empty; count above the map | The line itself; "2/5 bước đã xong" |
| On a phone | The route across, plus the count | Bar plus sticky route | Sticky route plus count |
| Before the decision | "0 bước đã xong, tổng 6 đến 7 bước"; the segments that may fall away are drawn apart | "0/6–7"; blocks for the longest way | "0/6–7"; the line shows all ways |

This now follows the engine, which gives `total: null` and a range while an open decision can still change the number of
steps, and production, which says "Tổng 5–7 bước". B still draws a fixed number of blocks, that of the longest way, and gives
them as `aria-valuemax`; the text beside it is right.

## Mapping to the real code

`packages/diagram/src/model.ts` gives each node one state and flags; `index.tsx` turns them into classes.

| Prototype | Class or field today | From the engine | Gap |
| --- | --- | --- | --- |
| done | `completed` | In `completedNodeIds`; the entry node once a session exists; the end when `status` is `completed` | None |
| active | `active` | `activeNodeId` of an unfinished session | None |
| open | `available` | Reachable with the decisions made so far | None |
| skipped | `inactive` | Not reachable any more | None |
| viewed | `preview` | `view` differs from the active step | None |
| start, end | `terminal` | Node type | One flag for two shapes; C and B need `start` and `end` apart |
| decision | `decision` in the model, no class | Node type | Add a class |
| checkpoint | **nothing** | Node type | The map does not know it today; add it to the model, its label and its spoken name |
| walked, ahead | `selected`, stroke 3 | `selected` marks the whole known way, walked or not | Add `walked`: source completed and target completed or active |
| not taken | `inactive` edge, dashed 6 6 | Not in `visibleEdges` | None |

What the engine rules out:

- **Start is never active, end is never active.** See the next section.
- A skipped step is never done: changing a decision removes all later progress, after a question.
- Only the active step accepts ticks and "complete". A past decision can be changed; a past action cannot be taken back alone.
- There is no failed step, no waiting step and no percentage inside a step. Do not draw them.

## Before the start and after the end

The engine knows no "active start" and no "active end". The prototypes show both, so the interface has to translate:

| Moment | Engine and package today | A | B and C | Rule for production |
| --- | --- | --- | --- | --- |
| Page opened, nothing begun | `session` is `null`; every node `available`; `view` is the entry node | Shows a run already begun: start done, first step active | Start active, button "Bắt đầu workflow" | Add a mark `ready` to the entry node when `session === null`. It is presentation only: not saved, not counted, not a `State` |
| "Bắt đầu" pressed | `start()`: entry node `completed`, first step `active` | – | Same result | As the engine |
| Last step completed | `status: completed`; end is `completed`, nothing is active | End marked "bạn đang ở đây" | End marked "đang làm", "Bạn ở đây" | Draw the end as done. The heading "Hoàn thành workflow" says where the reader is |
| Reset | Production removes the old session and begins a new one | First step active | Start active | Decide once: back to "nothing begun", or straight to the first step |

**Is "Bạn ở đây" at the start honest?** Yes as an answer to "where do I begin?", no as a state: nothing runs and nothing is
stored. The words should differ, for example "Bắt đầu từ đây", and progress must read "0", as it does. A's way hides the start
button that production has; if A is chosen, the moment before the start must still be designed.

**Choosing a branch.** `choose` completes the decision at once. B does the same and says so. A and C let the reader pick first
and confirm with a button, and already redraw the map. That is a draft of the interface: keep it out of the session, and
expect it to be gone after a reload.

## Interaction, keyboard, screen readers

| | A | B | C |
| --- | --- | --- | --- |
| Element | Button in an ordered list, one for each step | Button over the drawing | Button in an ordered list |
| Pointer target | 60 px high | 52 px; start and end only 24 px | From 46 px high |
| Keys | Tab, Enter, Space | Also J, K, X and `/`; one switch on every page | Tab, Enter, Space |
| Current step for assistive technology | `aria-current` marks the step on screen | `aria-current` marks the step on screen | `aria-current` marks the active step |
| State in words | In the visible text | Hidden text; "Bỏ qua" visible | In the visible text |

`aria-current="step"` should mark the active step, as in C, and the viewed one should be told by `aria-pressed`, as production
does. B's single-letter keys follow WCAG 2.1.4 because they can be turned off. B's start and end reach the minimum of 24 px
but should grow to 44. All three move the focus to the heading of the step after each change. A map must keep "skip the map",
because it can hold twelve stops; B has the link, A and C lack it.

## Phone

The map becomes a strip and opens on request. The strip carries state, never labels, and is hidden from screen readers because
the count says the same. The opened map is a list with a drawing beside it in all three, and no workflow makes the page scroll
sideways any more. Small faults remain: C's bar breaks into two lines when the count is a range, and B's strip is left out
when a step would get less than 12 px. Heights are in [VISUAL_LANGUAGE](VISUAL_LANGUAGE.md).

## Label size

No label under 13 px on screen. Built: A 17 and 13, B 14 and 13 (phone 15 and 13), C 16, 18 for the active step, and 14. All
are real text that wraps and follows browser zoom. Production sets 17 px inside a canvas that zooms down to 0.6, which gives
about 10 px. To keep 13 px the lowest zoom would be 0.77, and then long maps need scrolling. That is the main argument for a
map outside a zooming canvas.

## Forced colors

All three now turn their tokens into system colors. Chrome's forced-colors mode with one dark system theme was looked at on
the three workspaces: done, active, open and skipped stay apart, walked lines are the strongest, and progress keeps its
segments.

- A: links and secondary text appear in the system's grey and link colors, which look like states here. The locked button is
  framed.
- B: the active box takes the system highlight; labels stand on their own box. The cleanest of the three.
- C: line colors become one text color, so only the letter tells the field. The way not taken is a thin dashed grey line.

A light system theme, Windows' own themes and the other pages were not looked at. The existing test for the viewed step must
also cover done, active and walked.

## React Flow

Checked in the code of this repository (13.1.0) and the current React Flow documentation, which may differ from that version.

| Question | Answer |
| --- | --- |
| Own shapes | Yes. Custom nodes are React components with any HTML or SVG. The site uses default nodes and a custom edge today |
| Curves of A, wires of B, hollow lines of C | Yes, in a custom edge. A hollow line is two paths on top of each other |
| Labels beside the line, one text column | Possible if a node is as wide as the whole row. Dagre cannot be used for that; ranks and lanes are easy to compute |
| Different node sizes | Yes, but sizes must be known before layout. Today every node is 230 × 84 |
| Text that wraps and follows page zoom | Only at zoom 1. The canvas scales its text |
| Static HTML without script | The library can render on a server, but writes inline styles for sizes. Our policy and release check refuse them |
| Keyboard | Nodes take focus and answer to Enter and Space. Edges are switched off here |
| Bytes | `base.css` alone is 2,772 bytes gzip, `style.css` 3,324, of 8,192 for a page. The script share was not measured |
| Attribution | Must stay visible while the library is used |

**Three ways forward.** (1) Keep React Flow and restyle: cheapest in risk, keeps ADR-006, gives B most of its look, A and C
part of it. (2) Keep it only for the overview dialog and draw the main map as a static list with SVG. (3) Remove it. The
prototypes show that a fixed layout of at most twelve nodes needs no canvas. This saves script and CSS and allows a map
without JavaScript, but changes ADR-006, and four test files name React Flow's classes. Recommended: decide with a spike on
`article-performance-review`, `memory-leak-heap` and `local-model-trial`, the graphs that broke the first prototypes.

## It must not become an editor

No handles, grid of dots, minimap, selection box, zoom percentage, toolbar, drag cursor, snapping or node menus. No plus sign
on a line. Production shows a dotted background and three zoom buttons; both belong to editors and should go if the map fits
without zoom. The verbs are "read", "choose" and "complete", and the last two never happen on the map.
