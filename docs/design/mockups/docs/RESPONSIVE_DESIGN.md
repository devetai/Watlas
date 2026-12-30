# Responsive design: Phase 19.3

Layouts follow the content. A width gets a rule only where something would be too narrow to read or too wide to belong together.
All limits are in `rem`, so a reader with a larger browser font gets the narrower layout in time.

## Breakpoints

| Width | Name | Why here |
| --- | --- | --- |
| 1200 px, 75rem | Desk | The workspace gets three columns: map, step, what to do. Below, the map column would cut its labels. The header shows the word "Tìm kiếm" |
| 1024 px, 64rem | Header | Below, four page names, search, My workflows, language and theme get tight in Vietnamese. The menu takes over |
| 960 px, 60rem | Page | Below, the 12 columns become one. A text beside a list would have fewer than 40 letters a line |
| 768 px, 48rem | Phone | Below, one column and one thumb: filters fold, the workspace gets a button at the bottom, search and the map fill the screen |
| 416 px, 26rem | Small phone | The menu button drops its word |
| 360 px, 22.5rem | Smallest | The name of the site gets smaller, so that "Tiếng Việt", search and menu stay on one line |

Some parts look at their own width and not at the screen (container queries): the large route on Home lies across from 992 px of
its own width, a list of workflows becomes a table from 736 px, a callout puts its title beside the text from 480 px. Such a part
can move to another page without new rules.

## Containers

| Part | Width |
| --- | --- |
| Page | up to 88rem (1408 px), side space 20 to 64 px, fluid |
| Grid | 12 columns, gap 16 to 32 px; one column below 960 px |
| Reading text | 38 to 42rem |
| Sheet | full width of the window with 28 px corners; its content keeps the page width |
| Dialog | 31rem for questions, 46rem for search; full screen on phones for search and map |
| 1920 px | The page stays 1408 px in the middle. Grounds reach the edges, so it does not look like a strip |

## Pages

| Page | 1440 | 768 | 390 and 320 |
| --- | --- | --- | --- |
| Home | Sentence, search beside text, route lying across with labels | One column, the route upright beside its title | Sentence, search, three fields, one route upright |
| Explore | Table or topics in columns, filters in one row | Filters in two rows | Results first; filters behind one button; at 320 px the figure goes, facts stay |
| Collections | Paths as lines, covers of different sizes on 12 columns | Two columns of covers | One column, lower covers |
| Workflow | What it gives at the left, needs and outputs at the right, large route | Needs and outputs below | Small route instead of the large one |
| Workspace | Map, step, what to do | Strip above, then step and what to do | Strip, step, what to do, button at the bottom |
| My workflows | The work to go on with, then lists | One column | One column, small route |
| Guide, About | Contents at the left stay in view | Contents above | Contents above |
| Search | Panel, 736 px | Panel | Full screen, no key hints |

The order on phones is a decision, not a leftover: results before filters, the step before its checklist, the checklist before
outputs and background.

## Type

| Role | 320 | 390 | 768 | 1440 and more | Rule |
| --- | ---: | ---: | ---: | ---: | --- |
| Display (Home) | 42 | 42 | 56 | 88 | `--display` |
| Title | 30 | 30 | 36 | 44 | `--title` |
| Section | 24 | 24 | 27 | 32 to 34 | `--head` |
| Reading | 19 | 19 | 19 | 19 | fixed |
| List title | 18 | 18 | 18 | 18 | fixed |
| Interface | 16 | 16 | 16 | 16 | fixed |
| Facts | 14 | 14 | 14 | 14 | fixed; 13 only in captions, keys and tooltips |

Only titles are fluid. Text one reads or presses never shrinks on a phone. Large titles have a line height of 1.05 to 1.2; anything
over two lines needs 1.13 or more, or stacked marks as in "ễ" touch the line above. Titles use `text-wrap: pretty`:
`balance` split Vietnamese compound words more often. Known compounds are kept together with a no-break space.

## Navigation

- From 1200 px: everything in one line, search with its word and key.
- 1024 to 1199 px: search becomes a round button. Page names keep their full words in both languages. Free room at 1024 px:
  108 px in Vietnamese, 175 px in English.
- Below 1024 px: name, language, search and menu. The rest is in the menu, theme too, as three buttons.
- With text at 200% the header wraps, into two lines at 1440 px and up to three at 320 px, instead of hiding anything.

## Filters

From 960 px all selects stand in one row. From 768 px they wrap. On phones one button opens them in place, one under another with
full width; the first result is visible before. Active filters are chips at every width.

## Workspace and map

- **Three columns:** the map stays in view while the step scrolls. A map taller than the window scrolls in its column.
- **Two columns:** a strip shows the whole route and opens the map as a dialog. "What to do" stays in view at the right.
- **One column:** the button at the bottom names the next useful act: start, go to the checklist, complete, back. It disappears
  when the real button is on screen. `--dock` tells toasts how high it is.
- **The map on phones** is upright, with one text column, so its width does not depend on the number of branches. Steps are buttons in
  reading order. No pinching, no dragging, no hidden gestures.
- The large map lies across and exists from 1200 px only.

## Touch

- Main controls are 44 px high: buttons, icon buttons, checklist rows, menu.
- Buttons inside a switch are 36 px high, 40 in the phone menu. Links in lists and titles are at least 24 px.
- Nothing needs hover. Tooltips only repeat names.
- Screens with a rounded edge need `env(safe-area-inset-bottom)` on the bottom button and on toasts. Not in the mockup.

## Text at 200%

`capture.mjs --zoom` doubles the root font size without changing the width. That is harder than a browser setting, where the `rem`
limits move too and the narrower layout starts earlier. Rule: no sideways scrolling of the page at 320, 390 and 1440 px, nothing
cut, nothing covered. Only code, wide tables and the large map scroll inside themselves.

## CSS size

Every page type fits the limit of 8,192 bytes with fonts, the workflow page with 144 left. All files
together are 23,673 bytes, inside the new total of 28 KiB (ADR-022). Files, numbers and conditions are in [COMPONENT_DESIGN_BOARD](COMPONENT_DESIGN_BOARD.md#css-for-the-build-phase).

## How to check

```
node docs/design/mockups/build.mjs
node docs/design/mockups/capture.mjs <folder> about=vi/about --w=320,390,768,1440,1920 --t=light,dark
node docs/design/mockups/capture.mjs <folder> about=vi/about --w=320,390,1440 --zoom
```

It reports sideways overflow, cut text, low contrast, targets under 24 px, missing names and duplicate IDs. Only Chrome was used. No
phone, no Safari and no Firefox yet.
