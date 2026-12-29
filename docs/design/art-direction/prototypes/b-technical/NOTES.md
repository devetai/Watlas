# Direction B: Technical Minimalism

## Concept

Watlas becomes a precision instrument for people who work with code: it opens on the tool, not on a pitch. The schematic is
the only illustration, drawn like a circuit or process diagram from the real workflow data. One yellow says "here, now";
everything else is ink, white and cool grey.

## The idea to remember

On Home the selected result is a yellow row, and one ink line runs from that row into the drawing of its workflow. Move
through the results and the line and the drawing follow. In the workspace the same yellow ties together the node on the map,
the segment in the progress bar and the number of the step.

## Layout rules

- 8 px module, 12 columns, 32 px page margin (16 px on phones). Hairlines appear only where content columns or rows meet;
  small crosses mark the ends of pane lines. Panes are divided, never boxed.
- Home: 7 columns of search results, 5 of drawing. Explore: filter bar and table use the full width, with 12 rows in the first
  900 px. The drawings share one scale, ruled through the whole table, so step 4 is at the same place in every row.
- Workspace: map 496 px, step in the middle, checklist 336 px. The work starts at 160 px from the top.
- Widths are measured in rem with container queries, so 200% text gets the narrow layout instead of a page that scrolls
  sideways.
- Below 75 rem the map turns on its side and becomes a sticky strip; tapping it opens a list with the same symbols. On phones
  the complete, previous and next controls stay at the bottom.

## The map with any number of branches

Two branches stand side by side; the name of each choice sits beside its line. Three or four branches, or little room, become
a ladder: each branch is a rung between two rails, as in a relay diagram, with the name of the choice above it. A rung may be
empty or hold several steps. A branch that joins later gets a rail of its own. Every box takes its height from its measured
text. On phones the strip shrinks to the space beside the count, and the list below it gives each step its own row.

**Counting.** One rule on every page: steps on the way taken, without start and end. Before the choice it is a range if the
branches differ in length, for example 4–5. debug-reproduction has 5 on Explore and in the workspace.

## The scale on Explore

The head of the drawing column shows how many of the listed workflows branch at each step: today 24, 40, 27, 7 and 1 for steps
2 to 6. It follows the filters, sits on the scale of the drawings, and sorts the list by the place of the branch. The filled
diamonds below repeat the same fact row by row. In these small drawings a filled diamond is emphasis, not progress; they never
show a run.

## Color

| Token | Light | Dark | Its one job |
| --- | --- | --- | --- |
| ground | #FFFFFF | #0D0E10 | Every page and pane |
| ink | #0D0E10 | #F1F3F5 | Text, primary button, taken lines, finished steps |
| signal | #FFD400 | #FFD400 | Fill for where you are now: step, row, filter; text on it is always ink |
| sunk | #F1F3F5 | #17191D | Code and hover |
| mute | #535A64 | #A3AAB4 | Secondary text, lines not taken yet |
| edge | #79818B | #767E89 | Borders of controls, skipped steps |
| line | #CCD1D7 | #2D3138 | Dividing lines only |
| bar | #0D0E10 | #202329 | Search field on Home; in dark it has a border of 4.7:1, as its fill alone is 1.2:1 |

**Why the primary button is no longer yellow.** Yellow answered two questions, "where am I?" and "what do I press?". On Home
and at a finished checklist both stood side by side and the answer to neither was clear. Yellow now only marks the place; the
primary action is solid ink with an arrow. The cost is a less loud button, which the empty space around it makes up for.

In forced colors all tokens become system colors, and chosen branch, filter, row, progress and lines keep their fills and
borders.

State never depends on color: finished is solid with a check, active has a heavy border, open is an outline, skipped is dashed
and says "Bỏ qua". Corner marks show which step you are reading, which can differ from the active one. Domains use a name and
a sign (dots, brackets, lines of text) that cannot be confused with step shapes.

## Type

IBM Plex Sans 400 and 600; IBM Plex Mono only for minutes, counts, keys and code.

| Use | Size / line, px | Phone |
| --- | --- | --- |
| Home title | 46 / 54, spacing -0.018em | 28 / 33 |
| Step title | 32 / 40 | 28 / 35 |
| Page title | 28 / 36 | 22 / 28 |
| Workflow title in the workspace | 24 / 31 | 24 / 31 |
| Step text | 17 / 28.5 | same |
| Interface text | 16 / 24 | same |
| Secondary text, map labels | 14, data 13 | same |

## Strengths

- Each page has one clear first look: the black field, the table, the yellow step.
- Length and branch position can be compared while scanning. No other list in the audit shows them.
- Few parts, no shadows or images, so it should stay consistent as pages are added.
- The keyboard works: "/" searches, arrows move through rows, J and K preview steps, X checks an item. Keys are ignored while
  typing, composing Vietnamese or holding a modifier. One switch, on every page, turns all of them off for the session.
- Search, filters, sorting and page stay in the address.

## Honest weaknesses

- It is cool. The content part of the audience, one quarter of the library, may feel that it is made only for programmers.
  This is a hypothesis to test with readers.
- On phones Explore loses the scale and the counts above it; the small drawings are only a hint of length there.
- The scale takes 56 px of height: 12 rows in the first screen instead of 14.
- One signal means errors and destructive actions have no color of their own. They must rely on icon, border and words.
- Two branches and three branches have different forms. The rule is simple but the reader sees two kinds of map.
- A ladder is long: four branches take about 800 px, so the end of the map lies below the first screen, on Home too.
- Taking a branch completes the step at once, as in the real engine. The page now says so above the choices and on each of
  them, but there is still no undo without losing later progress.
- Plex and a strict grid are common in developer tools. The line from row to drawing and the drawing itself must carry
  identity.

## Feasibility

- **CSS.** `style.css` is about 8,984 bytes of gzip, 7,567 without the board. Today's page limit is 8,192 bytes with 70 left.
  This would replace most existing rules rather than add to them, but React Flow's styles and the `@font-face` rules also
  count,
  so it does not fit today: the font rules alone (about 820 bytes) take it past the limit. Dropping React Flow for this
  drawing would free room and needs a change to ADR-006.
- **CSP.** The pages contain no `style` attribute in HTML and no `data:` image. The script does set positions of map labels
  through `element.style`, which the policy allows; static HTML would need classes for rows and lanes, or SVG text.
- **Fonts.** The policy and the license list must change. Four styles need eight files: Sans 400 and 600, Mono 400 and 500.
  Dropping Mono 500 saves two files with little loss.
- **HTML.** A drawing for each of 30 rows costs far more than the 100 bytes left on the largest Explore page. It needs a
  shared symbol for each of the 32 shapes, drawing in the browser, or a higher limit. The reviewer measured 30 rows on the real page: 8,821 bytes of
  9,728 without the row summary, 11,360 with it.
- **Prototype limits.** `workspace.html#<id>` opens each of the 100 workflows with its map, step names and choices; step text
  exists for one. Progress is not stored; collections and guides have no page.
- **Behavior.** Without accents, search ignores accents; with accents it respects them. The real search may differ.

## Next

1. Put Home and the workspace before five readers, two of them from content work, and ask what the yellow row and the corner
   marks mean.
2. Design the error, conflict and unsaved states, which are the hard test of a single signal.
3. Ask readers whether the ladder reads as "one of these", not as a sequence.
