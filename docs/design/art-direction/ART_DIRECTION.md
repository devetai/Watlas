# Art direction — Phase 19.2

**Decided by the owner on 29 December 2026:**

1. **Direction D** is the art direction of Watlas: the form of A, the colors of C, the working parts of B, in the softer form.
2. **Plate** is the logo. A trademark search is still to be done before it is used widely.
3. **Self-hosted fonts are allowed**, with OFL-1.1 and `font-src 'self'`, on condition that the fonts are cut first to fit the site limits.

Nothing of this is in production yet, and no policy or limit has changed: that belongs to the phase that builds it. The rest of
this document shows what the owner chose from. Open [prototypes/index.html](prototypes/index.html) first ([how to open](prototypes/README.md)).

All three start from the same finding of Phase 19.1: Watlas hides its one distinctive object, the workflow map. In each
direction the route that divides and joins again carries the identity. They differ in what they make of it.

| | A. Editorial Atlas | B. Technical Minimalism | C. Interactive Cartography |
| --- | --- | --- | --- |
| Idea | A well printed atlas; type leads | A precise instrument; the tool leads | The site is a route map and its signs |
| The route is | A bundle of fine lines that parts and closes | A schematic wired to the selected row | A thick colored line you travel along |
| To remember | The opening lines on Home | The yellow row and its wire | Four learning paths as four lines |
| Type | Newsreader, Be Vietnam Pro | IBM Plex Sans, Plex Mono | Overpass |
| Color | Ink, one green to act, one ochre for "here" | Black, white, one yellow for "here" | Plum, deep green, ochre for the fields, red for "here" |
| Mark | Plate | Current Step | Two Ways |
| Feels like | Calm, literate, considered | Fast, exact, cool | Bold, guided, public |
| Best for | A reader who thinks before starting | A reader who works in the tool all day | A reader who does not know where to begin |

## A. Editorial Atlas

![Home](previews/a-home-1440-light.webp)
![Workflow](previews/a-workspace-1440-light.webp)
![Phone, light and dark](previews/a-phone.webp)

More: [Explore](previews/a-explore-1440-light.webp), [Home dark](previews/a-home-1440-dark.webp),
[workflow dark](previews/a-workspace-1440-dark.webp), [board](previews/a-board-1440-light-full.webp),
[notes](prototypes/a-editorial/NOTES.md).

**For:** the strongest type and composition; a drawing that is Watlas's own; Vietnamese titles get room; only a few colors to
keep in order. **Against:** the fonts, 243 KB on a workflow page, do not fit the 161 KB the site has left and must be cut; it
reads more like a publication than a tool (hypothesis); banners or boxes added later would hurt it most.

## B. Technical Minimalism

![Home](previews/b-home-1440-light.webp)
![Workflow](previews/b-workspace-1440-light.webp)
![Phone, light and dark](previews/b-phone.webp)

More: [Explore](previews/b-explore-1440-light.webp), [Home dark](previews/b-home-1440-dark.webp),
[workflow dark](previews/b-workspace-1440-dark.webp), [board](previews/b-board-1440-light-full.webp),
[notes](prototypes/b-technical/NOTES.md).

**For:** the least scrolling and the fewest actions; map, step, checklist and outputs in one screen; closest to today's code.
**Against:** without the wire and the yellow it looks like many developer tools; it may feel cold to content creators, a quarter
of the library (hypothesis); two forms of map have to be learned.

## C. Interactive Cartography

![Home](previews/c-home-1440-light.webp)
![Workflow](previews/c-workspace-1440-light.webp)
![Phone, light and dark](previews/c-phone.webp)

More: [Explore](previews/c-explore-1440-light.webp), [Home dark](previews/c-home-1440-dark.webp),
[workflow dark](previews/c-workspace-1440-dark.webp), [board](previews/c-board-1440-light-full.webp),
[notes](prototypes/c-cartography/NOTES.md).

**For:** remembered at first sight; shows where to begin; the lightest fonts; the best result at 200% text. **Against:** the transit
map is a borrowed metaphor; Home shows 29 of 100 workflows; its maps are the tallest, and most scroll inside their column; the
most new drawing for every page that is still missing.

## D. A, B and C combined

![Home](previews/d-home-1440-light.webp)
![Workflow](previews/d-workspace-1440-light.webp)
![Phone, light and dark](previews/d-phone.webp)

More: [Explore](previews/d-explore-1440-light.webp), [Explore as a table](previews/d-compare-1440-light.webp),
[Home dark](previews/d-home-1440-dark.webp), [workflow dark](previews/d-workspace-1440-dark.webp),
[notes](prototypes/d-combined/NOTES.md).

Added after the owner asked for all three with the colors of C. **A gives the form, C the colors, B the way of working.** It has
not been scored or reviewed independently, and it inherits the font weight of A. The owner asked for a softer form,
which is what the pictures show, and chose it on 29 December 2026.

## What holds for every direction

- 58 workflows have two branches, 40 have three, one has four, one has none. Every map was tested with all 100.
- A small drawing says how long and where it divides, never which workflow it is. The title does that.
- Self-hosted fonts need two owner decisions: the OFL-1.1 license and `font-src 'self'` in the security policy.
- A drawing in each Explore row fits the HTML limit only if the row summary goes.
- The new CSS has to replace today's CSS. It cannot be added to it.
- The maps can be made inside React Flow in part. Removing it saves script and CSS, but changes ADR-006.

## Documents

| Document | Content |
| --- | --- |
| [ART_DIRECTION_COMPARISON](ART_DIRECTION_COMPARISON.md) | Scores, evidence and the recommendation |
| [BRAND_STRATEGY](BRAND_STRATEGY.md) | Purpose, position, promise, values, voice |
| [LOGO_EXPLORATION](LOGO_EXPLORATION.md) | Audit of the mark and five directions |
| [COLOR_DIRECTION](COLOR_DIRECTION.md) | Roles, values and measured contrast |
| [TYPOGRAPHY_DIRECTION](TYPOGRAPHY_DIRECTION.md) | Faces, scales, Vietnamese, license, cost |
| [VISUAL_LANGUAGE](VISUAL_LANGUAGE.md) | Rules for each kind of page and image, composition |
| [WORKFLOW_VISUAL_IDENTITY](WORKFLOW_VISUAL_IDENTITY.md) | Steps, states, connections, progress and the engine |
| [MOTION_DIRECTION](MOTION_DIRECTION.md) | Motion and reduced motion |
