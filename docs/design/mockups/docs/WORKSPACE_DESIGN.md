# Workspace design — Phase 19.3

The page where a reader does the work. Source: `src/pages/workspace.tsx`, `src/styles/workspace.css`, `src/samples.ts` (demo states).
The map has its own document, [DIAGRAM_DESIGN_SPEC](DIAGRAM_DESIGN_SPEC.md). Pixel values assume 16 px text; type and color roles are in
[PAGE_DESIGN_SPECIFICATIONS](PAGE_DESIGN_SPECIFICATIONS.md#type-roles).

**The test for every state:** within five seconds a reader can say where they are, what to do now, what is done, which branches exist and
how to go on. That the design passes it is a hypothesis until readers have tried it.

| Question | Answer on screen |
| --- | --- |
| Where am I? | The only red: ring on the map, "bạn đang ở đây", the open piece of the progress line. The step title is the largest text |
| What now? | The column at the right: checklist, choice or confirmation, then one button |
| What is done? | Thick line and filled shapes, "đã xong", "3/6 bước" |
| Which branches? | Every branch is a line with its real name, also one without a step of its own |
| How on? | The button "Hoàn thành bước này"; while it is locked, the line under it says what is missing |

## One address, two views

The mockup has `#/vi/workflows/<id>` and `#/vi/workflows/<id>/work`. Production keeps **one** page, `/vi/workflows/<id>/`, without a new route:

1. The static HTML holds the detail part with the list of steps. Without JavaScript this is the whole page, as today.
2. The workspace island stays in `#workflow-workspace`. The address decides the view: no fragment shows the detail part, `#workflow-workspace`
   the workspace. "Đọc trước" and "Tiếp tục" are links to that fragment; "Bắt đầu" also begins. Old links, Back and the links of My workflows keep working.
3. In the workspace view the script sets `hidden` on the detail part, except the `h1`, which gets the compact style from a class on the
   article. So there is still one `h1`. "Giới thiệu và chuẩn bị" removes the fragment.
4. `?step=<node id>` holds the step on screen, `?map=open` the map over a small screen. They do not change the canonical
   address. The language switch must keep `?step=` and the fragment. A picked step is an entry of the history, work with the engine is not;
   see [INTERACTION_SPEC](INTERACTION_SPEC.md#workflow).
5. **The large map has no address in production.** It opens only after a press and brings its CSS then (ADR-022). `?map=open` draws the page first and
   opens the dialog when `later.css` has arrived. A page
   that is loaded again begins with the guided view. `?view=map` exists only in the mockup, to show and test this state.

If hiding is not wanted, both parts can stand one under the other, as today; then the compact header begins at the fragment.

## Layouts

| | Desktop, from 1,200 px | Tablet, 768 to 1,199 px | Phone, below 768 px |
| --- | --- | --- | --- |
| Head | Title 22 px, links and view switch in one line; progress line below; about 100 px | Title and links; count | Title, links, count |
| Map | Left column, 4 of 12.2 parts (399 px at 1,440), sticky; scrolls inside if it is higher than the window | Strip across the page; it opens the map | Strip; it opens the map |
| Step | White panel, 5.2 parts (518 px), corners 28, padding 32 | White panel, the rest (418 px at 768), padding 24 | White ground from edge to edge, padding 20 |
| What to do | On the ground, 3 parts (299 px), sticky | 264 px, sticky | Under the text |
| Next action | In that column | In that column | Also in a bar at the bottom |
| Step begins at | 182 of 900 px | 276 of 1,024 with a title of one line, 307 with two | 298 of 844 with two lines and two branches, 316 with three |

Column gap `--gap`. Breakpoints are in `rem`, so enlarged browser text gets the tablet or phone layout. The tablet is not the phone stretched:
text and checklist stay together, only the map moves away.

**Phone bar.** One button that is always the next thing: "Bắt đầu workflow", "Đến checklist, còn 2 mục", "Đến phần chọn nhánh", "Hoàn thành bước này" or
"Về bước đang làm". If two copies differ it says "Chọn bản muốn giữ" and leads to the two answers; after a failed save it says "Thử lưu lại". It has its own ground and line, takes its own room in the page and leaves when the checklist is on screen, so no text ends
behind it and no button is visible twice. `scroll-padding-bottom` keeps a focused control above it. After a failed save a short line stands above the button.
Nothing scrolls sideways except code.

**Map on a small screen.** A dialog, on a phone over the whole screen, with title, count, close button and the same upright map. Choosing a step
closes it and moves focus to that step.

## Large map: a second view, not the first

After a press on "Sơ đồ lớn", from 1,280 px and for graphs with at most three ways. The route lies across the page with every name; step and tasks stand below in 8 and 4 parts.

| | Result |
| --- | --- |
| For | All branches and the place where they meet are seen at once. Most useful at the choice and before a start |
| For | Works for 99 of 100 graphs, checked by script at the choice at 1,280 and 1,440 px: no overlapping names, no name on a line |
| Against | The step begins at 490 px of 900 with two branches and 614 with three, against 182 in the first view. The checklist leaves the first screen |
| Against | No room below 1,280 px. With four ways the names of the middle branches would lie on the lines, so `article-performance-review` has no switch |

So it is a switch and off at first; `?demo=branches` opens it. Reading a step takes more time than choosing (hypothesis). If use shows that nobody
switches, drop this view first.

## States and the engine

The page calls only `start`, `transition`, `canComplete`, `wouldInvalidate`, `progressSummary` and `selectedPath`.

| Moment | Engine | Screen | `?demo=` |
| --- | --- | --- | --- |
| Nothing begun | `session === null` | Ring at the start and "bắt đầu từ đây": **display only**, not saved, not counted. Start button. Every step can be read | `new` |
| Step under way | Active node is an action | Checklist. The button is locked until `canComplete` | `progress` |
| Choice | Active node is a decision | One button for each branch, with "Bước tiếp: …". One press chooses, as today, because `choose` completes the decision | `decision`; `branches` with the large map |
| Before a choice that changes the length | `total === null` | "3 bước đã xong. Tổng 6–8 bước"; the pieces that may fall away are dashed | `local-model-trial/work?demo=decision` |
| Checkpoint | Active node is a checkpoint | Checklist and "Đã kiểm tra kết quả theo hướng dẫn" | `checkpoint` |
| Completed | `status === "completed"`, no active step | The end is done, no red. Outputs to check, own choices, next in the path, related | `completed` |
| Return | Session read from storage | "Lần trước bạn đã xong 3 bước. Tiếp tục từ đây." New in the design | `resume` |
| Reading another step | `view` differs from `activeNodeId`; not in the session | Notice in the panel, "Đang xem trước" or "Đang xem lại"; boxes are off; a button leads back | `preview` |
| Another choice | `wouldInvalidate` is true | Dialog says how many steps are lost. Focus on "Không, giữ nguyên" | `changed-choice` |
| Save refused | `saveProgress` returns a message | Notice beside the button, "Thử lưu lại" | `unsaved` |
| Storage closed | Reading throws | Same place, no retry; work goes on in memory | `unavailable` |
| Another tab has other work | Stored text differs from what was seen | "Dùng bản đã lưu" or "Giữ bản ở tab này"; each asks before something is deleted | `conflict` |
| Progress damaged, outdated or newer | `requiresReset` | The real message; reset only after a question | `damaged` |
| Transition refused | `transition` throws | Error notice above the step | `error` |
| Loading | – | Words and still lines in the same places | `loading` |

A demo state goes on with the real engine. Its data live on a shelf in memory until the page is loaded again, so the state is the same on
"Giới thiệu và chuẩn bị" and after a change of language. `?demo=reader` is one reader for the whole mockup: every link carries it, and Home, Explore,
My workflows, detail and workspace show the same steps. Nothing is written to storage. Without `demo` the page really saves, under keys of the mockup.

## Keyboard, focus, messages

| Key | Does | Limits |
| --- | --- | --- |
| Tab, Enter, Space | Everything | "Bỏ qua sơ đồ" is the first stop of the map |
| J, K | Shows the next or previous step; progress stays | Not in fields and dialogs, not with Ctrl, Alt, Shift |
| X | Ticks the focused or the next open box | Same |
| Escape | Closes dialog and map | |

J, K, X and `/` for search share one switch, "Tắt phím tắt" (WCAG 2.1.4). The switch is there at every width, because enlarged text gives the phone layout on a desktop. It is remembered; production needs a versioned key of its own for it.

- **Focus** goes to the step title (`h2`, `tabindex="-1"`) after start, complete, choose, reset, opening a step and settling unsaved work.
  Ticking a box keeps it. The page scrolls only if the title is out of sight. A cancelled dialog gives focus back to its button.
- **Live messages.** Regions with `role="status"` stay mounted: news about saved data; ready, or what is missing; unsaved work. A refused transition is an alert.
- The locked button stays in the tab order with `aria-disabled` and `aria-describedby`. Pressing it marks the missing items.
- Headings: `h1` workflow, `h2` step and outputs, `h3` content and choice; the checklist is a `fieldset` with a `legend`.
- Changing the language keeps step, view and progress.

## Motion

Only the colors of buttons and boxes (140 ms). Lines and marks change at once. The text of a step is there in the first frame. Reduced motion
removes all. The marker that moves from stop to stop, proposed in MOTION_DIRECTION, is not built.

## Today's features and where they went

| Today | Here |
| --- | --- |
| Status, range, `<progress>` | Count and range in words; a line of pieces with `role="progressbar"`. On small screens the strip shows it |
| Reset | Head, with our own dialog |
| Map, skip link, dialog on phones | Kept. The dialog holds the upright map with names |
| Step list under the map | The map is that list |
| Zoom buttons, grid of dots, attribution | Gone with the canvas, see DIAGRAM_DESIGN_SPEC |
| Kind and number, instructions, callouts, code with copy | Kept |
| Choices, checklist, confirmation, what is missing | Kept, in the right column |
| Previous, next, read ahead | Kept, under the text |
| Unsaved, conflict, blocked, damaged | Kept with the same words; `window.confirm` became a dialog |
| Finish: outputs, choices, next, My workflows, related, explore | Kept |
| Browser warning on leaving while something is unsaved | **Not in the mockup.** Production must keep it |

## Cost and risks

Measured with `css-split.mjs`, which keeps the rules that a page type uses, with font rules for five cut font files.

| Item | Gzip, minified | Remark |
| --- | ---: | --- |
| Workflow page: detail, map, workspace, shared rules, fonts | 8,036 | **156 bytes under the limit of 8,192.** Rules for pages without JavaScript are not in the mockup, so the real room is smaller |
| After a press: large map, dialogs, toasts, menus, search | 2,446 | Loads with its script, never with the page |
| `map.tsx`, one file, not bundled | about 4,500 | The script share of React Flow and Dagre was not measured |

It fits only if the shared CSS is split by page type and the large map loads later. There is no room for more; the next thing to drop is the large map. Further risks:

- Names in tests change, among them `.workspace-guide`, which the rollback rehearsal looks for in two releases.
- Two sticky columns that scroll inside. Checked with a mouse and keys, not with a screen reader or on a real tablet.
- Hiding the detail part by script must not move the page while it loads (layout shift under 0.1 is tested today).
