# ADR-027: Drawn pointers, answers to the hand, and room for them

Status: Accepted by the project owner on 31 December 2026, after trying them on the owner's own computer. In force on `release/watlas-v2`.

## Context

The owner found two things in the preview of Phase 19.7: a wide screen stayed empty at both sides while the text was held at 1,200 px, and the page felt plain under the hand.
The limits were used up to the last bytes, and the security policy allowed no picture at all.

## Decision

- **Width:** the frame grows with the window, `clamp(88rem, 90vw, 116rem)`. At 1,440 px nothing changes. In the workspace the map keeps its width and the text gets the rest.
- **Pointers:** four drawings in the style of the maps: a compass needle, a piece of the route over text, the sign "here" over what can be pressed, the sign of a step not taken over what is
  closed. The pointer of the system stands behind each of them, and a finger never loads them.
- **Selection** in the color of the field. Small answers to the hand: signs, arrows, the tick, the route of an entry. They stop when the reader wants less motion.
- **Security policy:** `img-src 'self'` is added. Pictures of other origins and `data:` stay refused; the inventory of a release names the four files.
- **Limits:**

| | Before | Now |
| --- | ---: | ---: |
| CSS of a page | 8 KiB | 10 KiB |
| CSS of the site | 32 KiB | 40 KiB |
| HTML of Explore | 9.5 KiB | 10 KiB |
| Whole artifact, raw, 100 workflows | 5.5 MiB | 6 MiB |
| Files, 100 workflows | 290 | 300 |

## Consequences

- A reader who enlarged the pointer in the system sees the smaller one of the site. No browser tells a page about that setting.
- Only the first two limits are needed by this change. The others give back room that the pages had used up.

## Script of My workflows: 104 KiB

The owner raised this limit from 92 to 104 KiB on 31 December 2026, for this page only. The new page has a question dialog, messages with a way back, names of steps and growing lists: 102,904
bytes instead of 93,211. Drawings load only for a reader with progress. Loading the page itself in a second step would have passed the old limit, but only on paper: every reader loads it.
