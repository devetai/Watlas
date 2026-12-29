# Visual language — Phase 19.2

How the three directions turn a workflow into something to look at, checked against all 100 graphs. States and node shapes are
in [WORKFLOW_VISUAL_IDENTITY](WORKFLOW_VISUAL_IDENTITY.md); the [palettes](prototypes/system/palettes.html) and the
[type](prototypes/system/type.html) of the three stand next to each other on two sheets.

## The shared idea and its limit

A workflow starts, asks one question, takes one way and ends. That is the only picture the site owns, so all three directions
draw it. They differ in what the line *is*:

| | A, Editorial Atlas | B, Technical Minimalism | C, Interactive Cartography |
| --- | --- | --- | --- |
| The line is | A typographic rule made of fine lines | A wire in a schematic | A transit line |
| It runs | Across, curved where it opens | Down, only right angles | Across or down, 45-degree bends |
| A decision looks like | The rule opens like a lens, then closes | A six-sided box and two wires; from three ways on a ladder | A fork with parallel tracks; on Home the stop itself is an opening with as many tracks as ways |
| Weight carries | Way taken: 3 px. Way ahead: 1 px | Way taken: 2 px. Ahead: 1 px | Taken: solid 8 to 10 px. Ahead: the same line, hollow |
| Color carries | Only "you are here" | Only "active" | The field |
| It is remembered for | The lens on Home | The yellow row wired to its drawing | Four lines leaving one plate with an arrowhead |

**What a route can say.** Length, where the choice comes, how many ways there are, where the check is, how far the reader has
come. **What it cannot say.** Which workflow it is. There are 32 shapes for 100 workflows. The title identifies; the drawing
compares. Any layout in which the drawing is larger than the title in a list is wrong.

## The data the drawings must hold

Counted from `shared/data.js`:

| Property | Workflows |
| --- | --- |
| Decisions | 99 with one, 1 with none (`technical-blog`) |
| Ways out of the decision | **58 with two, 40 with three, 1 with four** (`article-performance-review`), 1 straight |
| Ranks from start to end | 4 to 11; the shown example has 7, 78 have eight or more |
| Side by side in one rank | 57 have two, 36 have three, 1 has four, 6 never more than one |
| A connection that jumps over a rank | 12 |
| Checkpoints | 95 with one, 4 with two, 1 with none |
| Labels | 995; middle length 27 characters, longest 49, twelve over 40 |

Two fifths of the library has three or more ways. In the first round the maps of B and C broke on them. All three were
rebuilt, and `workspace.html#<id>` now opens every workflow. All 100 maps were opened in each direction at 1440 and 390 px,
before the choice, and 98 of them again after taking the last way. **In these 1,188 views no page scrolled sideways, no button
overlapped another, no label left its button and no script failed.**

| Workspace map | A | B | C |
| --- | --- | --- | --- |
| Two ways | One column, a lens beside it | Side by side, the choice named at the wire | One column, short parallel tracks |
| Three or four ways | Three or four curves; every stop on its own line | Ladder: one rung for each way, its name above | A track for each way, its name above the first stop |
| A way without a step | Line passes the stops of the others | Empty rung with its name | A line of text: "Đi thẳng tới chỗ nhập lại" |
| Height at 1440 before the choice | 296 to 776 px | 246 to 823 px | 219 to 1,050 px |
| Height at 390, opened | 368 to 998 px | 225 to 694 px | 219 to 972 px |
| Branch named on the map | **No** | Yes | Yes |

They reached the same rule in different ways: **alternatives stand below each other, not beside each other**, and labels share
one text column. Width then no longer depends on the number of ways. What remains:

- A names each branch under its first step, after the state. Long names wrap; the row grows and the lines follow.
- B has two kinds of map, side by side and ladder. A ladder may be read as a sequence (hypothesis; its author says the same).
- In five workflows the last way holds every step of the other one. A and B then have no skipped stop to label, and only a
  dashed line shows the way not taken; C says it in words.
- C is the tallest. From about 900 px on, its column scrolls inside the page.
- The longest maps of all three pass the first screen at 1440 × 900.

**Rule for any direction: no map ships before it has been drawn for all 100 graphs in a test, at 1440 and 390 px, in every
state of the choice.**

## Pages

One focal point per page. The table says what is built and what it is for.

| Page | Purpose | Focal point in A | in B | in C |
| --- | --- | --- | --- | --- |
| Home | Say what this is; start one workflow | The sentence, then the lens; search between them | The black search field, then the yellow row | The four lines |
| Explore | Choose one of 100 | None, on purpose; an index | The table and its scale; yellow only under the pointer | The column of strips |
| Workflow | Do the current step | Step title | Yellow box in the map, number and title | Red arrowhead beside the step title |

**Home.** Show one real thing, not a promise. A shows a workflow opened up, B a working list, C the paths. The main action is
search in A and C and "Mở workflow" in B, which also has "Tìm kiếm" in the field, so two controls ask for attention there.
Below it, fields and learning paths are lists, never cards. No statistics apart from counts that are true. C's openings carry
no key on Home.

**Explore.** First result inside 390 × 844 and 1440 × 900. The first one starts at 299, 275 and 229 px from the top at 1440 in
A, B and C, and at 478, 170 and 420 px on a phone. B hides its filters behind one button there; A spends the room on three
selects and a key, C on four rows of filters.

**Rows of workflows.**

| | A | B | C |
| --- | --- | --- | --- |
| Whole rows visible at 1440 × 900; 390 × 844 | 19, three columns; 4 | 12; 8 | 10; 2 |
| Order in a row | Title, figure, steps, time and level | Title, field, topic, level, minutes, steps, figure | Letter, title, question, strip, time, steps and level |
| Figure | 11 px a step | 24 px a step, on a scale through the whole table | 44 px a step |
| Helps most to | Browse by topic | Compare and sort; see where the library branches | Understand what the workflow asks |

B's column head counts how many workflows branch at each step (24, 40, 27, 7, 1) and sorts by it. It is the only figure on the
three sites that shows the library as data, and it is true. It is lost on phones.

C's line "◇ Năm ca có đi cùng một chuỗi bước?" does more to tell workflows apart than any drawing. It is worth taking into A
or B. Rules: all figures in a list share one scale; the figure never carries the only statement of a fact; it has a spoken
alternative.

**Cost.** The figures of the 30 workflows on today's first Explore page were added to its real HTML and compressed:

| | One figure, raw | 30 inline, gzip | Shared `<symbol>` per shape, gzip |
| --- | ---: | ---: | ---: |
| A | 626 bytes | +1,480 | +1,347 |
| B | 1,639 bytes | +2,168 | +1,673 |
| C | 1,301 bytes | +2,110 | +1,640 |

The fullest Explore page has **385** bytes left. None fits. Symbols save less than expected, because the 30 rows already need
19 or 20 of them and repeated markup compresses well. What remains: draw in the browser from a short code such as
`0-1-2d-3x2-4`, fewer figures per page, or a higher limit through ADR-016. C's question also adds text to every row, not
measured.

## Covers, social images, empty states

| | A | B | C |
| --- | --- | --- | --- |
| Collection cover | Every workflow a line, decisions where they are; white on green | One block per workflow, as wide as its minutes, stepping down | Route sign and a line that climbs with difficulty; field color |
| What differs between covers | Pattern of openings | Rhythm of durations | Color, sign, climb |
| Social image, 1200 × 630 | Title, lens, field and time on paper | Title, schematic, yellow decision on black | Title, strip in the field color on dark |
| Empty state | A sentence in the title face and one action | Two dim nodes, a sentence, one action | A line that stops, a sentence, one link |

Covers are the one place where drawings truly differ, because a collection is a set. They may use a full field of color. A
cover's drawing must be explained by one line of text, as on A's and B's boards. Production has four social images made by a
script; one per workflow would be 100 files, and the site has 16 files and 160,941 bytes left. Keep four, or decide a new
limit. Empty states never use a joke, a mascot or a large picture. They say what is missing and offer one way on.

## Signs for fields and topics

A uses two tildes, `{ }` and `¶` from the text face. B uses a dot matrix, brackets and lines of text. C uses the letters A, D
and C in a square with a cut corner. All stand beside the name. C's letters explain themselves best; `C` for Content Creation
may be read as a grade (hypothesis). A's tildes for AI ("about equal: to be checked") are a clever reading that nobody will
make alone; at 15 px they look like the sign for "approximately" before a number (hypothesis). None of the directions has a
sign for each of the 41 topics, and none should: topics are words.

## Icons

| | A | B | C |
| --- | --- | --- | --- |
| Grid, line | 20 px, 1.4 | 20 px, 1.5 | 24 px, 2.5 |
| Character | Round and open, like a pen | Right angles, square ends | Straight with 45-degree cuts |
| Drawn | 12 | 23 | 18 |

Icons stand beside words. Alone are allowed only search, theme, language, menu and the arrows of B's phone bar, all with a
name for screen readers. An icon never repeats a node shape with another meaning. B's search icon is a square on a stick; it
reads as search only because it stands in a field (hypothesis).

## Composition

- **A.** Twelve columns with a margin of facts on the left. Space separates, a black rule opens a part, a grey rule divides
  items. Titles may be very large because nothing else is.
- **B.** An 8 px module. Panes touch and are divided by hairlines; nothing floats. Position is the hierarchy, then weight,
  then yellow.
- **C.** A line leads and text hangs from it. Two grounds: grey-green to find the way, white to read. Angles are 0, 45 or 90
  degrees.

Common rules: text at the left edge of its column; one primary action per view; the current step begins in the first screen;
background information comes after the work; phone layouts have their own order, not a pile.

## Forbidden

Cards in cards, rows of equal rounded boxes, pill badges, shadows for depth, gradients, glow, glass, small capitals above
headings, large numbers that count nothing, stock or generated pictures, mascots, emoji. For maps: compasses, pins, contour
lines, folded or aged paper. For machines: neon, circuit textures, fake terminals. For routes: a drawing that does not come
from data, a branch that does not exist, an interchange between paths that share no workflow, and motion along the line while
nothing happens.

## Judgement

All three maps now carry the whole library, so the choice is about character again. A has the strongest picture, the shortest
map and the fullest lists. It relies on type and space, which are easy to spoil later. B is the best working tool; the wire on
Home and the scale in Explore are real ideas, the rest is familiar. C makes the library visible as a whole and names every
branch, but only 29 of 100 workflows are on its Home map and its workspace maps are the longest. If ideas are combined, take
the table and scale of B and the decision question of C. Do not combine the lines.
