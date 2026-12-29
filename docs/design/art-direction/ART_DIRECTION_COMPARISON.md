# Art direction comparison — Phase 19.2

**Recommendation: A, Editorial Atlas, with three working parts taken from B.** The lead over B is small and rests on brand and
visual quality, not on use. The choice belongs to the owner.

## Scores

From 1 to 10, given by an independent AI reviewer who built none of the prototypes, after a second review of corrected
versions. The scores are judgement; the facts below them were measured. No reader has taken part.

| Criterion | Weight | A | B | C |
| --- | ---: | ---: | ---: | ---: |
| Brand distinctiveness | 20 | 8 | 6 | 7 |
| Visual quality | 20 | 9 | 7 | 7 |
| Usability | 20 | 8 | 9 | 7 |
| Content readability | 15 | 8 | 8 | 8 |
| Scalability | 10 | 8 | 9 | 7 |
| Accessibility | 10 | 7 | 8 | 8 |
| Technical feasibility | 5 | 5 | 6 | 5 |
| **Total of 100** | | **79.5** | **76.0** | **71.5** |

A's accessibility was 6 (total 78.5) while its button labels disappeared in forced colors. The reviewer set 7 as the value after
a repair. The lead made the repair and checked it in light and dark forced colors; the reviewer has not looked again.

**How firm is the order?** Not very. A and B are 3.5 points apart, which is within the reviewer's own margin. With usability at 30 and
visual quality at 10 they stand at 78.5 and 78. With usability at 40 and both brand and visual quality at 10, B leads by 81 to 78.5.
C is third in each case. The brief's weights favor character, and so does the finding of Phase 19.1; an owner who
values speed of use above that should read the table as a vote for B.

## Why these scores

| Criterion | A | B | C |
| --- | --- | --- | --- |
| Distinctiveness | The opening lines belong to nobody else | The wire and the step scale are its own, the shell is familiar | Remembered at once, but as a transit map |
| Visual quality | Best type and composition | Exact and calm | Strong Home, dense narrow map |
| Usability | Live search, three actions to a debugging workflow | Least scrolling, outputs in view, sortable table | Checklist in view, but four actions and tall maps |
| Readability | 48 to 57 characters a line | Clear steps and code | Clear steps, 13.5 px code |
| Scalability | Every map holds; list has 36 on a page | Every map holds; table sorts and pages | Every map and six paths hold; most maps scroll |
| Accessibility | Focus and forced colors repaired; 320 px at 200% text overflows by 50 px | The same overflow, 51 px; skips the map | No overflow at 200%; no skip link |
| Feasibility | Fonts exceed the room left | CSS near the limit | CSS nearest the limit, lightest fonts |

## Measured facts

| | A | B | C |
| --- | ---: | ---: | ---: |
| First workflow in Explore, y in px, 1440 / 390 (today 745 at 390) | 301 / 480 | 286 / 180 | 238 / 435 |
| Titles in the first screen of Explore, 1440 / 390 | 20 / 4 | 12 / 9 | 10 / 3 |
| Checklist / complete button, y in px, 1440 | 295 / 399 | 214 / 301 | 228 / 318 |
| Actions from Home to a debugging workflow | 3 | 3 | 4 |
| Actions to change a branch, 1440 / 390, plus confirming | 2 / 3 | 2 / 3 | 3 / 4 |
| Tallest map at 1440, px | 720 | 860 | 1,052 |
| Lowest text contrast (limit 4.5) | 5.72 | higher | higher |
| CSS without the board, gzip, before font rules (limit 8,192) | 6,142 | 7,515 | 7,727 |
| Fonts on Home / workflow page, KB | 223 / 243 | 95 / 100 | 48 / 68 |
| Explore page with 30 drawings and no summary, bytes (limit 9,728) | 8,522 | 8,821 | 8,832 |

Not tested: readers, screen readers, physical phones, Safari and Firefox, English pages, collections, guides, My workflows, 404,
error states. Similar brands were judged from memory; no trademark search was done.

## Recommendation

**A as the direction**, because Phase 19.1 found that Watlas lacks identity, not order. A repairs that most: its type and its
opening lines are recognizable without the logo. What A lacks can be added without changing its character; what B lacks,
character, is harder to add.

Take from B:

1. **Sorting and one shared step scale in Explore**, as an alternative view for comparing length and branch.
2. **Outputs in view beside the step**, and the sticky way to the checklist on phones. A needs about 2,470 px of scrolling there.
3. **Skip the map**, and optional keys for next, previous and tick, which can be switched off.

Take each kind of thing from one direction only: one set of fonts, one of colors, one of step shapes, one form of map.

**Addition of 29 December 2026.** The owner likes the colors of C. They replace those of A as a whole, so the rule above holds. The mix is
built as [direction D](prototypes/d-combined/NOTES.md) and is what the lead now recommends. It is not in the scores.

**Conditions if A is chosen**

- Cut the fonts first. Without Plex Mono and the italic they are about 144 KB; the italic is part of Home's voice, so try a small
  italic file for headings before giving it up. If no cut keeps the character, the choice should be looked at again.
- Compare the Plate mark and Two Ways in A's real header. The logo is a separate decision.
- Show A and B to five readers, two of them content creators, before building pages. This is the cheapest way to settle a
  difference this small.

**When another choice is right:** choose B if Watlas is mainly a daily tool for developers and speed matters more than character.
Choose C if guiding newcomers along learning paths becomes the main purpose, and more than 29 workflows belong to a path.

## Decisions for the owner

Answered on 29 December 2026: direction D, the Plate logo, and self-hosted fonts after a cut. See [ART_DIRECTION](ART_DIRECTION.md).

1. The direction: A, B, C or A with the parts from B.
2. The logo: Plate, Two Ways, Current Step, or keep the present mark for now.
3. Self-hosted fonts: accept OFL-1.1 and `font-src 'self'`, and a limit for font bytes.

Phase 19.3 does not start before the first decision.
