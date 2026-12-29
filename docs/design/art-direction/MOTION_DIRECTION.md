# Motion direction — Phase 19.2

The states that motion connects can be seen in [palettes.html](prototypes/system/palettes.html), the text it must not disturb
in [type.html](prototypes/system/type.html).

## What exists

Production has no transition and no animation, only a rule that switches both off under `prefers-reduced-motion`. The
prototypes add very little. This is everything in their CSS and scripts:

| Direction | Property | On | Time | Easing |
| --- | --- | --- | ---: | --- |
| A | `color`, `text-decoration-color` | Links | 140 ms | Default `ease` |
| A | `background` | Main button; checkbox | 140 ms | `ease` |
| A | `transform`, 1 px down | Main button pressed | 0 | – |
| B | `background` | Buttons, except the main one, which underlines at once | 120 ms | `ease` |
| B | `transform`, half turn | Arrow of the phone map | 0 | – |
| C | `background` | Buttons | 140 ms | `ease` |
| C | `translate`, 1 px down | Button pressed | 0 | – |

- Everything else changes at once: rows, panels, steps, the map, progress, theme, and B's wire from row to drawing.
- Page scroll to the step is instant in all three. Text such as "Đã sao chép" returns after 1.6 or 1.8 s; that is a time
  limit, not motion.
- All three switch transitions off for reduced motion. A and C do not cover `::before` and `::after` in that rule; today
  nothing there moves.

This calm is right for a site where people read while they work. The table below adds only what helps to follow a change.

## Principles

1. **Motion explains one change.** If nothing changed place or state, nothing moves.
2. **The reader starts it.** No motion on load, on scroll or in a loop. No line that flows, no dot that pulses.
3. **Focus and text never wait.** The new step can be read and used in the first frame. Only the drawing may follow.
4. **Short.** 120 ms for feedback, 180 to 220 ms for a change of place. Nothing longer.
5. **Cheap properties.** `opacity`, `transform`, `background-color`, `color`, `stroke-dashoffset`. Never height, width or top.
6. **The end state is complete without motion.** Turning it off loses no information.

The directions differ in manner, not in amount. A: things appear in place, like ink. B: things switch; only the wire travels.
C: progress travels along the line.

## Plan

"Built" is in the prototype; everything else is **proposed, not in the prototypes**.

| Event | A | B | C | Reduced motion |
| --- | --- | --- | --- | --- |
| Page change | None at first. Later a 120 ms cross-fade with `@view-transition` | None | As A | None |
| Hover | Color, 140 ms, built | Quiet buttons 120 ms, main button and rows at once, built | Buttons 140 ms, stops at once, built | At once |
| Focus | At once, built | At once, built | At once, built | Same |
| Press | 1 px down, at once, built | Fill and label swap, 120 ms, built | Color, 140 ms, and 1 px down, built | At once |
| Panel, phone map, dialog | Opacity, 180 ms | At once; arrow turns in 120 ms | Opacity and 8 px down, 180 ms | At once |
| Step change | Text at once. Marker fades from old to new stop, 180 ms | Text at once. Yellow leaves one box and fills the next, 120 ms | Text at once. Red arrowhead moves to the next stop, 220 ms | At once; words change |
| Diagram, a choice is made | The other way fades to dashes, 220 ms; the lens closes to one line | Wires switch, 120 ms | The line fills up to the branch, 220 ms | Final drawing |
| Diagram, preview | Underline at once | Corner marks at once | Line under the label at once | Same |
| Row to drawing on Home | – | Wire redraws in 180 ms, only for a keyboard or click choice, not while the pointer passes | Preview box fades in 120 ms after a delay of 150 ms | At once |
| Progress | Segment thickens by `transform`, 180 ms | Block fills, 120 ms | Same as the line | At once |
| Checklist | Tick at once, built; box color 140 ms, built | At once, built | At once, built | Same |
| Loading | Fixed room and the words "Đang tải". No skeleton with shimmer | Same | Same | Same |
| Saved, copied | Words change, built | Same | Same | Same |
| Theme change | At once, built | Same | Same | Same |

**Details that matter**

- Focus moves to the step title together with the change, as production does. Motion must not delay `focus()` or run while the
  page is scrolled; an instant jump plus a moving marker is enough.
- A quick second action ends the first motion in its final state. Do not queue.
- A locked button does not react to the pointer. An existing test waits 300 ms and compares. The same comparison passes in all
  three prototypes.
- Completing a workflow gets the same motion as any other step. No confetti.
- `@view-transition` is allowed by the policy (tested in Phase 19.1). Support outside Chrome was not checked; without it the
  page simply changes. It must not move the title from list to page: with long wrapped titles the text would stretch.

## Reduced motion

`prefers-reduced-motion: reduce` removes all transitions, animations and view transitions, also on pseudo-elements. The shared
rule of production (`primitives.css`) is already complete except for view transitions; use it instead of the rules of the
prototypes. One browser test expects zero animations on the workflow page in this mode; keep it, and add Home and Explore. No
separate switch in the interface.

## Cost and tools

CSS only. No motion library: the workflow page has 18,706 bytes of script left and Home 9,851, and nothing above needs one.
Moving the arrowhead in C is one `transform` in SVG. Filling a line is `stroke-dashoffset` with `pathLength="1"`, but it
cannot be combined with a dashed line, so the way not taken fades instead.

An estimate, not a measurement: the plan needs 10 to 15 rules, some 200 to 400 bytes gzip. Workflow pages have 86 bytes left,
so motion comes after the CSS has been split or reduced, and it is the first thing to drop.

Order: feedback on controls first, then the step marker, then the choice in the diagram. Page transitions last, or never.
Before the second step, five readers should do one workflow with and without the marker motion; that it helps them follow is a
hypothesis.
