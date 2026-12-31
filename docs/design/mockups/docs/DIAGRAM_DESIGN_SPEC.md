# Workflow map specification — Phase 19.3

One drawing of the graph in several sizes, all from `src/map.tsx` and `src/styles/map.css`; the geometry comes from `src/route.ts`. The map shows
what the engine knows and decides nothing. The only thing that leaves it is "open this step".

## Forms

| Form | Used | Names | Interactive |
| --- | --- | --- | --- |
| `RouteMap`, upright | Workspace from 1,200 px; dialog on tablets and phones | Every step, every branch | Every step is a button |
| `WideMap names="all"` | Large map of the workspace | Every step, every branch | Every step is a button |
| `WideMap names="choice"` | Workflow detail | The question and its branches; all steps if nothing divides | No, one image with a name |
| `WideMap names="here"` | My workflows, first entry | "bạn đang ở đây" | No |
| `Strip` | Phone, tablet, rows of My workflows | None | No; in the workspace the button around it opens the map |

## Reading the graph

1. **One trunk, then branches.** Where all ways share the steps there is one line. It parts at the diamond into one line for each way and closes again to
   one. The owner refused parallel lines in the shared part on 30 December 2026: they looked heavier than the choice itself.
2. **Rank:** the place of a step on the longest way to it. Steps after a join therefore stand below every branch.
3. **Lane:** ways are spread evenly from −1 to 1. A step of all ways is in the middle; a step of several ways stands at their mean.
4. **Upright order:** by rank, then lane. Branches stand one under another, so the width does not depend on their number.
5. **A branch without a step** (nine workflows, for example "Đơn giản" in `ai-assisted-development`) gets a row of its own: a dot on its line,
   its name and "đi thẳng đến “Triển khai”". It cannot be pressed, because there is nothing to open.

| Case | Test |
| --- | --- |
| No choice | `technical-blog` |
| Two branches, one without a step | `ai-assisted-development` |
| Three | `slow-sql-query` |
| Four | `article-performance-review` |
| Joins at different places | `local-model-trial` |

All 100 graphs were opened by script at 1,440 px, upright and under way; no page scrolled sideways, and the tallest map measured 851 px (`local-model-trial`, completed; 807 under way). The large map (99 graphs, 1,280 and
1,440 px) and the preview (100 graphs, same widths) were measured too: **no name overlaps another and no name lies on a line of the route.** Fine shading may pass behind a name. To
keep this true, the large map is left out for four ways, names beside a join are moved aside, and below 1,280 px the preview becomes the strip.

## Measures

| | Upright | Large map | Preview | Strip |
| --- | --- | --- | --- | --- |
| Drawing | 96 px wide, branches up to 34 px from the middle | Full width; 124 px between branches | Full width; 88, 70 or 62 px | 350 or 700 units, scales with the page; 18 between branches |
| Row or column | At least 48 px, as high as its text | 0.8 to 2.3 parts, branches widest | A branch gets 3.6 parts | Even |
| Trunk, not walked yet | 2.5 px | 2.5 | 2.5 | 2.5 |
| Text | Name 17 px serif 500, note 13 px | Name 15.5 px, note 13 px | Question 22 px italic, branch 16 px italic, on one line | – |
| Target | Whole row, 48 px and more | Column, at least 44 px high | – | Whole strip |

Lines are SVG stretched to the height of a row or the width of the page, with `vector-effect: non-scaling-stroke`. Shapes are separate and never
stretched. Text is HTML and wraps. So the map follows browser zoom and a text size of 200%.

## Steps: the shape is the kind

| Kind | Shape | Said aloud |
| --- | --- | --- |
| Start | Circle, 12 px | Bắt đầu / Start |
| Action | Square, 11.5 px, corners 3 | Thực hiện / Action |
| Decision | Diamond, 17 px | Quyết định / Decision |
| Checkpoint | Triangle, 17 px | Điểm kiểm tra / Checkpoint |
| End | Ring, 15 px, with a core | Kết thúc / End |

## Steps: fill, line and words are the state

`F` is the field color. Light: AI `#843c80`, Development `#0b6759`, Content Creation `#855c00`. Dark: `#dba0d5`, `#5cc7b0`, `#e3b552`.

| State | From the engine | Fill | Line | Name | Words |
| --- | --- | --- | --- | --- | --- |
| Open | Reachable with the choices so far | Ground | 2 px `F` | 500 | Name of the branch that it begins |
| Active | `activeNodeId` of an unfinished session | Red, `#c8102e` / `#ff5964` | Red ring, 25 px wide, 1.5 px | 600 | "bạn đang ở đây", red, 600 |
| Done | In `completedNodeIds`; the start once there is a session; the end when completed | `F` | 2 px `F` | 500 | "đã xong" |
| Skipped | No longer reachable | Ground | 1.25 px dashed, `--muted` | Italic 400, `--muted` | "không đi", name of the branch |
| Begin here | `session === null`, entry node | Ground | `F` and a red ring | 500 | "bắt đầu từ đây". **Display only**, never saved |
| On screen | The step in the panel; joins any other state | – | – | Underlined 2 px, row in `--surface`, corners 10 | `aria-pressed="true"` |

There is no "locked" step: every step may be read. Do not draw a padlock.

## Lines

| State | Rule | Width | Style |
| --- | --- | ---: | --- |
| Completed | Source done, target done or active | 6 px | `F`; one line, also while several ways are open ahead |
| Active | Leaves the active step; before a session, the start. At a choice one for each branch | 3 px | `F` |
| Default | Reachable, further ahead | 1.5 px, trunk 2.5 | `F`; one line for each open branch, one line for the shared part |
| Alternative | First piece of a branch not chosen; the choice can still be changed | 1.5 px | `--muted`, dashed 6 4 |
| Unavailable | Behind it; not reachable with this choice | 1.25 px | `--muted`, dotted 1.5 4 |
| Shading | Between open ways; carries no data | 0.8 px, 45% | `F` |

"Cách đọc sơ đồ" under the upright map explains shapes and lines in words. It is closed at first.

**Forced colors.** Field colors become `CanvasText`, red becomes `Highlight`, lines of branches not chosen `GrayText`. Fill, dash and width still tell the
state. The row on screen gets an outline in `Highlight`, because its ground disappears. Seen in Chrome with a dark and a light forced theme; not in
the themes of Windows.

## For assistive technology and keys

- An `ol` named "Sơ đồ các bước và nhánh". Each step is one `button` with name, kind (hidden text), state and branch, for example "Thu nhỏ ca
  tái hiện, Thực hiện, bạn đang ở đây · nhánh “Lỗi lặp ổn định”". The drawings are hidden.
- `aria-current="step"` marks the active step, `aria-pressed` the one on screen. They can be on different rows.
- In the large map the order in the markup is the order of the workflow data, not the place in the drawing.
- Tab, Enter and Space. No arrow keys. "Bỏ qua sơ đồ" comes first. Zoom and pan: see [below](#zoom-and-pan).
- A map higher than the window scrolls inside its column and brings the step on screen into view, without moving the page.

## In production

Built in Phase 19.4: the drawings in `packages/design-system/src/cartography`, the map in `packages/diagram/src/map`. The workspace uses them from Phase 19.7.
Structure, tests and the open conditions: [diagram architecture](../../../architecture/diagram/README.md). There is one model of the state and one
layout for every form. `mapModel()` and `route.ts` of this mockup are history.

### Names of the states

The same state had several names. The engine decides which states exist; the drawings add none.

| Asked for | `diagramModel` | Drawings | What it is |
| --- | --- | --- | --- |
| Step: default, available | `available` | `open` | One state. Every step may be read, so "available" is the default |
| Step: active | `active` | `active` | Where the reader is |
| Step: completed | `completed` | `done` | |
| Step: inactive, unavailable | `inactive` | `skipped` | One state: not reachable with the choices made. There is no locked step |
| Step: selected | – | `aria-pressed` | Not of the engine: the step in the panel. Joins any state |
| Step: focused | – | `:focus-visible` | Of the browser |
| Before a session | `session === null` | `begin` | A ring at the entry step. Never saved |
| Line: default | neither selected nor inactive | `ahead` | Can be reached, further on |
| Line: active | follows from the step before it | `next` | Leaves the active step |
| Line: completed | `selected`, both ends done or active | `done` | |
| Line: alternative | `inactive`, its choice is made | `alternative` | First piece of a branch not chosen |
| Line: unavailable | `inactive` | `unavailable` | What lies behind it |

No state has a color token of its own: `--route`, `--here`, `--muted`, `--edge`, `--surface` and `--on` cover them.

### Differences from this mockup

- Buttons for zoom above the map. The map scrolls inside its room, and a soft edge shows where it goes on.
- Large map: on the upper branch "bạn đang ở đây" stands above the sign. In the mockup it covered the line and pushed the sign off it.
- Names and places have no `style` attribute: columns share the width by class, heights are SVG attributes. Signs may sit 1 px higher.
- A step also says its question ("từ “…”"), and its next step when that is not the next row.
- Strip: branches stand 25 units apart at full size, not 18, because the ring of the active step lay on the sign beside it.
- On a computer everything is a little smaller: root 15 px, targets 37.5 px. With a finger 16 px and 44 px.
- Several choices one after another work. With more than 8 branches side by side the fine shading is left out.

## React Flow (ADR-006)

What the library can do is taken from [WORKFLOW_VISUAL_IDENTITY](../../art-direction/WORKFLOW_VISUAL_IDENTITY.md#react-flow), where it was checked
for version 13.1.0. It was not tried again for this document.

| This map needs | With React Flow |
| --- | --- |
| Own shapes, weights, dashes, one trunk that parts | Yes: custom nodes and edges |
| Rows as high as their text | Only if sizes are known before the layout. Today every node is 230 × 84 |
| Labels of 13 px and more, browser zoom | Only at zoom 1; its canvas scales text |
| One text column beside the line | Not with Dagre. Ranks and lanes must be computed, as `route.ts` does |
| A row for a branch without a step | Only as a false node or an edge label |
| Static HTML without script | It writes inline styles, which our policy refuses |
| One list of buttons | Today it is built twice: canvas and step list |
| Pan and zoom | Yes, today's behavior. Drag of steps and minimap are not wanted |

**Direction: draw the map as HTML and SVG**, without React Flow and Dagre. The owner allowed a prototype on 29 December 2026 and set the conditions. Criteria,
evidence and open points: [prototype](../../diagram-prototype/RESULTS.md) and [ADR-023](../../../decisions/ADR-023-diagram-architecture.md). Until those conditions
are met in production code, React Flow stays.

**What speaks against it.** Many more steps are correct but not pleasant to read. The library has 99 workflows with one choice and one with none.

## Zoom and pan

The mockup does not show it. The map in production has "Phóng to", "Thu nhỏ" and "Vừa khung", always in view. It is never higher than its room and scrolls
inside. On a phone it opens at a readable size and zooming out ends in the whole map.
