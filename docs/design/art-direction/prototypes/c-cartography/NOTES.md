# Direction C, Interactive Cartography

A piece of work is a route, and the library is a network of routes. The site is both the map and the signage: color says which
line you are on, shape says what kind of stop it is, and the stroke says how far you have come. Everything drawn comes from the
real graphs and paths in `shared/data.js`.

## What makes it Watlas

A city diagram has round stops on a line. Here a workflow is an **opening in the line**: it splits into as many ways as the
workflow has, and closes again. The one workflow without a decision is a plain square. The start is a cut-cornered plate with a
red arrowhead that points the way you travel, and a checkpoint is a square. The travelled part of a line is solid, the part
ahead is hollow, and the way not taken is thin and dashed. The line colors moved to plum, deep green and ochre in round two,
because the capsule marker and the first colors were close to London Underground diagrams.

## Layout rules

- One large line leads each page, and text hangs from it. No cards. Boxes belong to controls and the one hover preview.
- Two grounds: grey-green to find your way, white to read and compare.
- Lines run straight or at 45 degrees. Signs have one corner cut at the same angle.
- **Home map.** The layout is computed from the paths. The first two that fit beside the introduction go up, the others run
  below it, and the order in the trunk follows from that, so lines never cross. The map is a set of real lists of links. On
  narrow pages it becomes a vertical bundle with one path open at a time.
- **Map of one workflow.** Stops stand one below the other. Every way keeps its own short parallel track from the fork to the
  place where the ways meet, with its name beside it. A way without a stop of its own gets a line that says so.
- **Explore.** Every strip starts in the same column and uses the same step. The question asked at the fork stands under each
  title, because the shape alone cannot identify a workflow.
- **Workspace.** Map, step, and what to do now, in three columns. Between about 1,000 and 1,250 px there are two columns and a
  bar at the bottom of the window. Below that the map opens from a bar at the top. The bottom bar leads to the checklist or
  completes the step.
- **Counting.** Steps are those on the way taken, without start and end. Before the choice it is the shortest to the longest
  way, for example "4–5 bước". Every page uses the same function.
- Page widths are asked in rem with container queries, so larger text gets the layout of a narrower page.

## What each color does

| Color | Light | Dark | Only job |
| --- | --- | --- | --- |
| Ink | `#10232C` | `#E6EFF1` | Text and actions; the filled button is the primary action |
| Ground, surface | `#EAF0EF`, `#FFFFFF` | `#0D1A20`, `#15262E` | Finding the way; reading |
| A, D, C | `#843C80`, `#0B6759`, `#855C00` | `#DBA0D5`, `#5CC7B0`, `#E3B552` | AI, Development, Content Creation; always with a letter |
| Here | `#C8102E` | `#FF5964` | "Bạn ở đây": the arrowhead, always with words |
| Mute | `#6F8188` | `#7F939A` | The way not taken, also thin and dashed |

Line colors reach at least 5.2:1 on both grounds, mute at least 3.5:1. A path takes the color most of its workflows have. A stop
keeps the color of its own field, so the README workflow is ochre on a green line. In forced colors all lines use the text color.

## Type

Overpass, weights 400 to 800: 52, 36, 26, 20, 17 and 14 px. Headings use line height 1.25, because stacked accents almost touch
the line above at less. Body is 1.6 to 1.68, and step text is at most 34.5rem wide, about 60 to 70 characters. Code uses IBM
Plex Mono, because the kit has no Overpass Mono. Map labels are 15 to 18 px, with 14 px for the state under the name.

## Tested in round two

| Test, in Chrome with scripts | Result |
| --- | --- |
| Map of all 100 workflows, at the start and after taking the last way, at 1440, 1100, 768, 390 and 320 px, and with 32 px text at 390 and 1440 (1,400 maps) | No overflow, overlap, clipped name, line through another stop or line under text; every map button at least 44 px |
| Home with 5, 6 and 8 paths at 1440, 1280 and 390 px; extra paths are unordered collections used as test data | No overlapping text, no overflow. Map height at 1440: 834 px with four paths, 1,174 with six, 1,520 with eight |
| Focus after completing, changing a way and resetting, at 1440, 768 and 390 px | On the visible step heading every time |
| Checklist and complete button at 1440 px | End at 254 and 366 px, before 1,825 and 1,877 |
| Explore at 1440 by 900 px | 10 full rows, before 7 |

With six paths the map no longer fits one screen: names stay clear, but the last two lines start below the fold.

## Strengths

- One language from Home to completion, and it carries data: length, ways, kind of stop, state, and size of each field.
- Explore can be compared down the page without opening anything.
- State survives without color: solid with a tick, ring with an arrowhead, hollow, dashed.
- The map holds every workflow in the library, including ways that are empty, longer than one step or joined halfway.

## Honest weaknesses

- **It is a tree, not a network.** No workflow belongs to two paths, so there are no interchanges, and none were invented.
- **The map shows 29 of 100 workflows.** Domains and search must carry the rest.
- **Strips look alike.** With 32 shapes, thirty rows form a pattern. Hypothesis: readers use the fork question and the time more
  than the drawing. This needs a test.
- Workflows with three or four ways have maps taller than a 900 px window. The column then scrolls by itself, and moves to the
  current stop.
- The opening in the line has no key on Home. It says how many ways a workflow has only to those who learned it in Explore.
- Three visual codes (color, shape, stroke) must be learned. On phones the key is behind a button.
- The dark header and heavy lines are loud. Someone who wants a quiet reading site will prefer another direction.
- Lines on a map stay a familiar metaphor, whatever the stops look like.

## Feasibility

- **CSS.** `style.css` is 9,375 bytes gzip, including the board; without the board section it is 7,703 bytes for three pages.
  Today's limit is 8,192 per page with 70 left. The new CSS must therefore replace the old and be split by page type; as one
  file it would leave little or no room for dialogs and the other pages.
- **HTML.** Inline strips add to every Explore page. A shared `<symbol>` per shape would reduce that. The reviewer measured 30 rows on the real
  page: 8,832 bytes of 9,728 without the row summary, 11,351 with it; the fork question comes on top.
- **CSP.** No data images or outside files. The Home map, the workflow map and the hover preview set positions through script
  (CSSOM), which the policy allows. A static build would have to write classes or SVG coordinates instead of `style` attributes.
  The font needs `font-src 'self'` and an OFL-1.1 licence decision.
- **Without script** the Home map is a set of lists; a build step could draw the trunk.
- **Map.** Plain SVG and buttons here. Replacing React Flow needs a change to ADR-006.
- **Container queries** need Chrome 105, Safari 16 or Firefox 110. Check this against the supported browsers.

The prototype saves nothing between visits and holds the step text of one workflow; the others show their real map, names and
choices with one sentence instead. Collections, guides, saved workflows and English are not built, so their links lead nowhere.

## Next

1. Test Home and Explore with five to eight readers: can they say what an opening, a square and a hollow line mean?
2. Measure CSS split by page.
3. Draw collection, saved and completion pages with the same line.
4. Decide on a resume line at the "Bạn ở đây" plate for returning readers. It would be the best use of the marker.
