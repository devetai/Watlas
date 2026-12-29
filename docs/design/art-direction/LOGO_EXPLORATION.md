# Logo exploration — Phase 19.2

**The owner chose 1, Plate, on 29 December 2026, together with direction D.** The recommendation below was written before that.

Open [prototypes/logo/index.html](prototypes/logo/index.html) first: it shows everything below in light and dark.
Recommendation: **2, Two Ways** overall and for direction C; **1, Plate** for A; **3, Current Step** for B.

**No trademark search was done.** Similar marks named here were compared from memory only. A search and professional advice are
needed before any of these is used as an official logo.

## The current mark

| Light | Dark |
| --- | --- |
| ![Current mark, light](prototypes/logo/current-light.png) | ![Current mark, dark](prototypes/logo/current-dark.png) |

- It is two CSS boxes turned into angles, not a drawing. There is no SVG and no favicon, and the social images repeat the CSS.
- It is twice as wide as it is high. In a 16 px square it is 8 px high with 1.5 px strokes, so most of its pixels are grey.
  At 24 and 32 px it stays thin beside the heavy word. At 128 px a notch shows where the two angles meet.
- DESIGN_SYSTEM.md describes "connected W nodes". The mark has no nodes, and the angles barely connect.
- It does read as W, even blurred, and it is quick to recognize as such. That is the quality to keep.
- The blue W zigzag says only the initial. It could belong to any name with W.

## Five directions

All are filled shapes on a 24-unit grid. Words are outlines taken from the prototype fonts, so no font is needed.

### 1. Plate (Tờ bản đồ)

One sheet of an atlas; the W is the paper left blank and divides the sheet into five pieces. The down strokes are 2.7 units and
the up strokes 1.15, the contrast of a book face. It has the most presence and suits Newsreader best. It says "atlas" and
"publication" but nothing about branches or checking. The thin strokes vanish at 16 px, so the small drawing widens them,
and heavy blur turns the mark into a block. Compared with: Volkswagen, W Hotels, Wikipedia, WordPress, Wattpad. None is a
sheet cut by its letter, but a W reversed out of a box is a common idea.

### 2. Two Ways (Hai ngả)

A route comes down, divides and joins again: straight along the foot, or over the middle peak. The detour closes into an A
inside the W, the first two letters of the name. This is the shape of the content: 99 of 100 workflows have one decision, and
in all 99 the branches meet again before one end. The ends are cut flat like road lettering; the middle peak is lower and
its legs are lighter, so the W leads and the A follows. Many people will see a W with a triangle until they hear the
story (hypothesis). At 16 px the opening is only two to four pixels wide. Compared with: Wacom, Wilson,
Western Digital, Adobe, Citroën. I recall no close match, but W and A are nested in many monograms, which makes this the
first one to search.

### 3. Current Step (Bước hiện tại)

A square w built like a branching diagram. The middle stem stands free: the step in progress, or a text cursor. Strokes are
3 units and the gap 1.5, so straight edges fall on whole pixels at 16 and 32 px, and one drawing serves all sizes. On black
the stem takes the marker yellow; on white the whole mark is black, because yellow is too weak there. It is close to the
Cyrillic letter Ш, and some will read a u with a bar. Compared with: Wix, Wise, Ubiquiti, and the
Ukrainian trident, which is symmetrical and pointed.

### 4. Folded Sheet (Bản đồ gấp)

A strip folded in four, standing, seen from above. The edges draw the W; two faces are solid and two are open. It has depth
without shading. It is also the closest to a stock icon: many icon sets have a map with three folds. The open faces are
narrow and fill in when small. Compared with: old Google Maps icons, the "map" icon of Feather and Lucide, folded-ribbon W marks.

### 5. Ticked Word (Chữ có dấu kiểm)

A wordmark in which only the w is redrawn: its last arm rises to the height of the l and becomes a check mark. The name and
the symbol are one thing. It is lively and compact, but a check mark belongs to many task apps, and alone it says
"done", not "way". Compared with: Todoist, Microsoft To Do, WhatsApp ticks, VeriSign.

**Rejected while drawing.** A joined t and l forming a fork: the closed shape reads as "đ", the sign of the Vietnamese currency,
and as "TL". Five dots in a W: a generic node network. A tall-legged version of Two Ways looked like an animal's head.

## Rules shared by all five

| Item | Rule |
| --- | --- |
| Clear space | 6 grid units, a quarter of the grid height, on every side |
| Smallest lock-up | Mark 20 px high |
| Mark alone | Full drawing from 24 px; the `-16` drawing from 16 to 23 px. Current Step needs no second drawing |
| Color | One color, always. The yellow stem of Current Step on black is the only exception |
| Never | Outline, tilt, shade, animate as decoration, or place in a circle |

Favicons were checked at 16, 32 and 48 px. A real favicon needs a light and a dark version; the drawn browser tabs show why.

## Scores

From 1 to 5, my own judgement from the renders, not reader data. "Meaning" counts double, because a mark that says nothing
about the product is the fault being repaired.

| Mark | Meaning ×2 | Distinct | 16 px | Blur and one color | With its typeface | Total of 30 |
| --- | --- | --- | --- | --- | --- | --- |
| Current | 1 | 2 | 2 | 4 | 1 | 11 |
| 1 Plate | 3 | 4 | 3 | 3 | 5 | 21 |
| 2 Two Ways | 5 | 4 | 3 | 5 | 4 | 26 |
| 3 Current Step | 4 | 3 | 5 | 4 | 4 | 24 |
| 4 Folded Sheet | 3 | 2 | 2 | 3 | 3 | 16 |
| 5 Ticked Word | 3 | 2 | 4 | 4 | 4 | 20 |

The order of 2 and 3 is close. If meaning counted once they would score 21 and 20.

## Fit and recommendation

| Direction | Mark | Why | What to watch |
| --- | --- | --- | --- |
| A Editorial Atlas | 1 Plate, [mark-a.svg](prototypes/logo/mark-a.svg) | Shares the stroke contrast of Newsreader; bottle green gives it the weight of a publisher's seal | Use the small drawing below 24 px |
| B Technical Minimalism | 3 Current Step, [mark-b.svg](prototypes/logo/mark-b.svg) | Same right angles and even strokes as Plex Sans; one place for the yellow | Ш; no yellow on white |
| C Interactive Cartography | 2 Two Ways, [mark-c.svg](prototypes/logo/mark-c.svg) | Drawn in the language of the route map: thick, divides, joins | The opening at 16 px |

**Overall: Two Ways.** 99 of 100 workflows divide and join again, and 58 of them have exactly two ways, as drawn (40 have three, one has
four). It holds in one color and under blur, and
it does not depend on one art direction. The product can explain it without words when a route on a page divides
and joins in the same way. If direction A is chosen, compare it with Plate in the real header first: Plate has more charm
beside a serif, Two Ways has more meaning.

## Files

In [prototypes/logo](prototypes/logo): `marks/` (with `-16` versions), `lockups/` (mark and outlined word), `mark-a/b/c.svg`,
`index.html`, `page.css`, and `build.mjs` with `outline.mjs`, which make the lock-ups and the page again. Prototypes only; nothing
in production uses them.
