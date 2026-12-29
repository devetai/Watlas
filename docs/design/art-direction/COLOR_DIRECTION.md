# Color direction — Phase 19.2

Three palettes, as built in the prototypes, measured and compared. Nothing here is in production. Look at them next to each
other in [palettes.html](prototypes/system/palettes.html).

## In short

- **A, Editorial Atlas.** Ink on near-white, with one green for acting and one ochre for "you are here". Easiest to keep in
  order.
- **B, Technical Minimalism.** Black, white, grey and one yellow, which now only marks a place; the primary button is ink.
  Strongest contrast between "now" and everything else.
- **C, Interactive Cartography.** Plum, deep green and ochre for the fields, one red, and ink for actions. Most informative,
  most rules to learn.
- Every text pair that the prototypes use passes 4.5:1 in both themes. The weakest is A's secondary text on tint (5.72). The
  weakest marks are C's red on the dark surface (5.09) and its ochre line on the page ground (5.16), both far above 3:1.
- None of the three has a color for an error. Proposals below are marked. In C the red marker and an error red compete.
- The state colors do not survive color blindness on their own in any direction. Shape, fill, line and words carry them.

## How it was measured

A script took the hex values from each `style.css` and calculated the WCAG 2 contrast ratio. Semi-transparent values were
blended with their ground first. Color blindness was simulated with the matrices of Machado, Oliveira and Fernandes (2009) at
full strength; difference between colors is CIEDE2000. As a rough guide, a value below 10 is hard to tell apart in small
marks. The simulation is a model, not a test with people.

Limits: 4.5:1 for text, 3:1 for boundaries and marks that carry meaning. Lines that only separate, and disabled controls, have
no limit. In the tables, "on" names the ground; two ratios are light / dark.

## A. Editorial Atlas

| Role | Token | Light | Dark | Ratio, light / dark | Single job |
| --- | --- | --- | --- | --- | --- |
| Background | `paper` | `#FBFCFA` | `#101512` | – | Page and reading surface; there is no second layer |
| Surface | `tint` | `#EEF2ED` | `#1A211D` | 1.10 / 1.12 on paper | Code, locked button, preview notice |
| Text 1, primary | `ink` | `#17211D` | `#EEF0E9` | 16.05 / 16.06 on paper; 14.59 / 14.29 on tint | Text, routes, main rules, input line |
| Text 2, secondary | `muted` | `#55615B` | `#A5B0A9` | 6.28 / 8.24 on paper; 5.72 / 7.33 on tint | Second-rank facts, branch not taken |
| Border | `rule` | `#C3CBC5` | `#38433D` | 1.61 / 1.79 on paper | Lines between items. Never the edge of a control |
| Fine lines | `fine` | `#17211D` at 48% | `#EEF0E9` at 42% | 3.03 / 3.71 on paper | Shading of the opening in the plate |
| Accent 1, action | `act` | `#0E5A49` | `#84CBB2` | 7.92 / 9.81 on paper; 7.20 / 8.73 on tint | Buttons, checks, links that act, focus |
| Accent 2, place | `here` | `#8A5A00` | `#E6B45C` | 5.76 / 9.71 on paper | Current step, current page |
| Text on action | `on-act` | `#FBFCFA` | `#0C1713` | 7.92 / 9.73 on act; 11.53 / 12.74 on hover | Button label |

| Semantic and states | Value, light / dark | Ratio | Source |
| --- | --- | --- | --- |
| Success, done | `ink`, filled shape; `act` for a checked box | 16.05 / 16.06 | Prototype |
| Warning | `ink`, 3 px rule above and below, title | 16.05 / 16.06 | Prototype |
| Info, expected output | `ink`, 1 px rule, title | 16.05 / 16.06 | Prototype |
| Error | `#A3261D` / `#F2988C` | 7.15 / 8.48 on paper; 6.51 / 7.54 on tint | **Proposed, not in the prototype** |
| Hover | `act-deep` `#093F33` / `#B0E2CF`; links turn `act` | 11.53 / 12.85 on paper; 1.46 / 1.31 against `act` | Prototype |
| Focus | 2 px `act` outline, 3 px away | 7.92 / 9.81 | Prototype |
| Pressed | Hover color, moved down 1 px | as hover | Prototype |
| Disabled | `tint`, `muted` label, `rule` edge | label 5.72 / 7.33 | Prototype; a disabled check mark fades to 3.81 in light |

There is no neutral scale beyond ink, muted, rule, tint and paper. That is enough for the pages built. A dialog or a menu over
the page would need a rule for its edge; use `ink`, 1 px, instead of adding a grey.

## B. Technical Minimalism

| Role | Token | Light | Dark | Ratio, light / dark | Single job |
| --- | --- | --- | --- | --- | --- |
| Background, surface | `ground` | `#FFFFFF` | `#0D0E10` | – | Every page and pane |
| Layer 2 | `sunk` | `#F1F3F5` | `#17191D` | 1.11 / 1.10 on ground | Code, hover of quiet controls, scale column in Explore |
| Search bar | `bar`, edge `bar-edge` | `#0D0E10`, same | `#202329`, `#767E89` | fill 19.31 / 1.23, edge 19.31 / 4.70 on ground | Search field on Home |
| Text 1, primary | `ink` | `#0D0E10` | `#F1F3F5` | 19.31 / 17.36 on ground; 17.36 / 15.82 on sunk | Text, primary button, taken lines, done, active outline |
| Text 2, secondary | `mute` | `#535A64` | `#A3AAB4` | 6.97 / 8.25 on ground; 6.26 / 7.51 on sunk | Secondary text, lines not taken yet |
| Control border | `edge` | `#79818B` | `#767E89` | 3.94 / 4.70 on ground; 3.54 / 4.29 on sunk | Dashed edges, key caps, skipped steps |
| Divider | `line` | `#CCD1D7` | `#2D3138` | 1.54 / 1.48 on ground | Dividing lines only |
| Accent | `signal` | `#FFD400` | `#FFD400` | 1.43 / 13.49 on ground | Place: active step, chosen row, chosen filter. A fill, never text or a line on white |
| Text on accent | `on-signal` | `#0D0E10` | `#0D0E10` | 13.49 / 13.49 on signal | Label on yellow |
| Text on ink | `on-ink` | `#FFFFFF` | `#0D0E10` | 19.31 / 17.36 on ink | Label of the primary button, done steps |
| Text on the bar | `on-bar`, `bar-mute` | `#FFFFFF`, `#A6ADB7` | `#F1F3F5`, `#A3AAB4` | 19.31 / 14.15 and 8.54 / 6.72 on bar | Typed text, placeholder |

| Semantic and states | Value, light / dark | Ratio | Source |
| --- | --- | --- | --- |
| Success, done | `ink` fill with a check | 19.31 / 17.36 | Prototype |
| Warning | `ink`, 2 px box, triangle icon, title | 19.31 / 17.36 | Prototype |
| Info, expected output | `ink`, 1 px box, icon, title | 19.31 / 17.36 | Prototype |
| Error | `#B3261E` / `#FF9A8F` | 6.54 / 9.45 on ground; 5.88 / 8.61 on sunk | **Proposed, not in the prototype** |
| Hover | Primary: underlined label. Quiet: `sunk`. Table row: `signal` | 19.31 / 17.36; row 13.49 | Prototype |
| Focus | 2 px `ink` outline, 2 px away | 19.31 / 17.36 | Prototype |
| Pressed | Primary turns to `ground` with `ink` label; quiet turns to `ink` | 19.31 / 17.36 | Prototype |
| Disabled | No fill, `mute` label, 1 px dashed `edge` | label 6.97 / 8.25 | Prototype; does not react to the pointer |

Yellow is invisible as an edge on white (1.43), so an active step needs its 2 px ink outline, which exists. A yellow row or
filter has no outline; bold text and the label carry it. In the dark theme the fill of the search field differs from the page
by 1.23 only; since the second round its border does the work.

## C. Interactive Cartography

| Role | Token | Light | Dark | Ratio, light / dark | Single job |
| --- | --- | --- | --- | --- | --- |
| Background | `ground` | `#EAF0EF` | `#0D1A20` | 1.15 / 1.14 on surface | Finding the way |
| Surface | `surface` | `#FFFFFF` | `#15262E` | – | Reading and comparing, inputs |
| Layer 3 | `well` | `#F1F5F4` | `#0F1E25` | ink on it 14.71 / 14.59; soft 6.58 / 8.20 | Code, row hover |
| Header | `band` | `#10232C` | `#071014` | text 16.17 / 16.45; soft text 10.23 / 9.25 | Overhead sign |
| Text 1, primary action | `ink`, `act` | `#10232C` | `#E6EFF1` | 14.02 / 15.16 on ground; 16.17 / 13.33 on surface | Text; filled button |
| Text 2, secondary | `soft` | `#465A63` | `#A5B7BD` | 6.27 / 8.52 on ground; 7.23 / 7.50 on surface | Secondary text |
| Control border | `edge` | `#6D8087` | `#7A9098` | 3.58 / 5.29 on ground; 4.13 / 4.65 on surface | Inputs, quiet buttons |
| Divider | `rule` | `#B9C7C8` | `#33474F` | 1.51 / 1.82 on ground; 1.74 / 1.60 on surface | Lines between rows |
| Line A | `ai` | `#843C80` | `#DBA0D5` | 6.20 / 8.43 on ground; 7.14 / 7.42 on surface | AI |
| Line D | `development` | `#0B6759` | `#5CC7B0` | 5.88 / 8.65 on ground; 6.78 / 7.60 on surface | Development |
| Line C | `content-creation` | `#855C00` | `#E3B552` | 5.16 / 9.27 on ground; 5.95 / 8.15 on surface | Content Creation |
| Letter on a line | `on-line` | `#FFFFFF` | `#0D1A20` | A 7.14 / 8.43; D 6.78 / 8.65; C 5.95 / 9.27 | Letter, tick |
| Accent, place | `here` | `#C8102E` | `#FF5964` | 5.88 / 5.09 on surface; 5.10 / 5.79 on ground | "Bạn ở đây", an arrowhead |
| Branch not taken | `mute` | `#6F8188` | `#7F939A` | 3.52 / 5.52 on ground; 4.06 / 4.85 on surface | Dashed line and stop; not for text |

| Semantic and states | Value, light / dark | Ratio | Source |
| --- | --- | --- | --- |
| Success, done | Line color, filled, with a tick | 6.78 / 7.60 for D | Prototype |
| Warning | `ink`, 9 px double line at the left, title | 16.17 / 13.33 | Prototype |
| Info, expected output | `ink`, 6 px line at the left, title | 16.17 / 13.33 | Prototype |
| Error | `#8C1D18` / `#FFB4A8` | 9.11 / 9.15 on surface; 7.90 / 10.41 on ground | **Proposed, not in the prototype** |
| Hover | `act-over` `#2C4450` / `#FFFFFF`; rows `well` | label 10.24 / 17.71 | Prototype |
| Focus | 3 px `ink` outline, 3 px away | 16.17 / 13.33 | Prototype |
| Pressed | `act-down` `#47606C` / `#B9CACF`, moved down 1 px; quiet turns to `rule` | label 6.65 / 10.47 | Prototype |
| Disabled | No fill, `soft` label, 2 px dashed `edge` | label 7.23 / 7.50 | Prototype; disabled boxes fade to 4.35 in light |

The red arrowhead stands on `surface` inside the stop, never on the line. It needs that field: red against ochre is 1.01:1 in
light, against green 1.15:1. On a phone the start plate of Home is ink, with the lighter red `#FF5964` (5.29) in light, while
the dark theme keeps the same value on a light plate, 2.6:1: too little, although the words beside it say the same. The error
color is close to the marker red (difference 12 in light, 19 in dark). If C is chosen, either errors use no red and rely on
ink, a heavy box and an icon, or the marker changes. Two reds with two meanings will be confused.

## One job for each color

| Rule | A | B | C |
| --- | --- | --- | --- |
| "You can act" | Green | Ink fill, or ink edge | Ink fill |
| "You are here" | Ochre, ring, words | Yellow fill, heavy edge, number | Red arrowhead in the stop, words |
| "Which field" | Sign and name, no color | Sign and name, no color | Color, letter and name |
| "This went wrong" | Red with icon and text (proposed) | Red with icon and text (proposed) | Undecided, see above |
| Still loose | Checked boxes are green while done steps are ink | Yellow means active step, row under the pointer and chosen filter: all "place", but three kinds | Red means "start here" on Home and before a session, "current step" afterwards |

Rules for whoever builds it: no color outside these tokens; no color for a mood or a section; a color fill larger than a
button is allowed only on covers and social images; text never sits on `here`, `mute` or a line color except the letter of its
sign.

## Color blindness

Difference between two colors, light / dark. Low numbers are bold.

| Pair | Normal | Protanopia | Deuteranopia | Tritanopia | What else tells them apart |
| --- | --- | --- | --- | --- | --- |
| A: action and place | 35 / 32 | 18 / 18 | 25 / 22 | 45 / 46 | Ring, "bạn đang ở đây" |
| A: text and place | 35 / 26 | 29 / 26 | 34 / 24 | 39 / 26 | Same |
| A: error and place | 25 / 26 | 12 / 16 | **4** / 11 | 12 / **7** | Must have an icon and a sentence |
| B: active and done | 84 / 32 | 80 / 31 | 86 / 31 | 76 / 23 | Check mark, heavy edge |
| B: active and page | 31 / 84 | 31 / 80 | 30 / 86 | 22 / 76 | 2 px edge |
| B: error and active | 57 / 40 | 50 / 24 | 37 / 18 | 39 / 14 | Icon and sentence |
| C: AI and Development | 39 / 42 | 24 / 23 | 13 / 11 | 48 / 58 | Letters A and D, name in the filter |
| C: AI and Content | 49 / 48 | 46 / 44 | 42 / 40 | 10 / **9** | Letters |
| C: Development and Content | 35 / 35 | 20 / 20 | 26 / 26 | 44 / 50 | Letters |
| C: place and Content | 33 / 40 | 13 / 24 | **4** / 11 | 16 / 21 | Arrowhead, field around it, words |
| C: branch not taken and Development | 22 / 22 | 15 / 17 | 15 / 12 | 17 / 19 | Thin dashed line, words |

B is the safest because it depends on lightness. A is safe as long as the ring and the words stay. C improved: the new line
colors stay apart with red and green blindness, where the first ones did not. The price is plum against ochre with tritanopia,
which is rare. In lists each row has a letter. On Home the letter stands only at the name of the line, and a single stop in
another field's color (README on line D1) carries no letter at all. That fault remains.

## Dark theme

All three have their own dark values; none is an inversion. A and C brighten their accents and use dark labels on them. B
keeps the same yellow, which works because it is always a fill. In C the reading surface is lighter than the ground in both
themes, so the two-ground idea survives. In B the search bar is a grey field with a border there, less striking than the black
one in light.

## Compared with today

Production uses blue as accent and for Development, violet for AI and orange for creation, plus green, amber and red for
state. Blue therefore says both "link" and "Development". A and B remove domain color; C keeps it and takes color away from
actions. All three remove the blue and violet pair that makes the site look like many others. Whichever wins, the four social
images are drawn from `tokens.css` by hand and must be drawn again, and the tokens `success`, `warning` and `error` must be
mapped before the first page changes.

## Open points

1. The error, conflict and unsaved states were not built. They are the hard test for all three, most of all for C.
2. All three now have rules for forced colors, see [WORKFLOW_VISUAL_IDENTITY](WORKFLOW_VISUAL_IDENTITY.md). Only one dark
   system theme in Chrome was looked at.
3. Hypothesis: B feels more like a tool than a library to readers who write. Not tested.
