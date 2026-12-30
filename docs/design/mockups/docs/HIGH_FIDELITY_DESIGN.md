# High-fidelity design — Phase 19.3

The main screens of Watlas in [direction D](../../art-direction/ART_DIRECTION.md), clickable and with real content. **Approved by the owner on
30 December 2026. Nothing here is in production.** Open [index.html](../index.html) first: it leads to every screen, state and journey.

## The idea in four rules

1. **The route is the signature.** One line parts where the reader must choose, and closes to one again. It is always drawn from the real workflow.
2. **Type leads.** Newsreader carries titles, names and the text of a step; Be Vietnam Pro the controls; Plex Mono the code. No box where a line
   or space is enough.
3. **A color has one meaning.** Plum, deep green and ochre are the three fields. Ink is an action. Red is where you are.
4. **Soft, not boxed.** The page lies on a dark header like a sheet. White grounds are for reading and lists.

70% of this is editorial: type, grid, lists, lead items, reading pages. 30% is cartography: the route on Home, on covers, in lists, and as the map
of the workspace. Explore, guides and search are not maps.

## Screens

| Screen | First thing to see | What it is for |
| --- | --- | --- |
| Home | The statement and one real workflow drawn large | Say what Watlas is, search, start |
| Explore, fields | The list, with length and choice drawn beside each title | Compare and choose among 100 |
| Collections, paths | Covers for themes, a numbered line for ordered paths | Find a set, or know the next one |
| Guides, about | The text | Read |
| Workflow detail | Title, outcome, effort, one button | Decide whether it fits |
| Workspace | The current step, between the map and what is left to do | Do the work |
| My workflows | The workflow you left, with the way you have come | Continue |
| Search | The first result | Get there without browsing |

Detail and workspace are two views of one address in production, as today. The mockup uses `/work` only to show them apart.

## Documents

| Document | Content |
| --- | --- |
| [PAGE_DESIGN_SPECIFICATIONS](PAGE_DESIGN_SPECIFICATIONS.md) | Every page: grid, sizes, type, color, states, responsive rules, features |
| [WORKSPACE_DESIGN](WORKSPACE_DESIGN.md) | Guided view, large map, fifteen states, phone and tablet |
| [DIAGRAM_DESIGN_SPEC](DIAGRAM_DESIGN_SPEC.md) | Steps and connections in every state, engine mapping, React Flow |
| [COMPONENT_DESIGN_BOARD](COMPONENT_DESIGN_BOARD.md) | Parts with all states; live at `app.html#/vi/board` |
| [INTERACTION_SPEC](INTERACTION_SPEC.md) | Six journeys, keyboard, focus, dialogs, motion, what is simulated |
| [RESPONSIVE_DESIGN](RESPONSIVE_DESIGN.md) | 320 to 1920 px and 200% text |
| [DESIGN_REVIEW](DESIGN_REVIEW.md) | Independent review, scores, corrections, open points |

## The mockup

- **Real:** content of all 100 workflows and 13 translations, workflow engine, search index and ranking, filters, rules for saved data, most texts.
  They are imported from the packages, so the mockup cannot drift from them.
- **Simulated:** page loads, loading and failure states, the address (behind `#`). States named `?demo=` never write saved data.
- **Separate:** saved data has its own keys. Nothing is added to the site, its build or its dependencies.
- **Build:** `pnpm content:build`, then `node docs/design/mockups/build.mjs` from the repository root. `dist` is committed so that the pages open with
  a double click. `capture.mjs` takes pictures and reports faults; `flows.mjs` plays the journeys.

## How the brief's palette was handled

The brief suggested ivory, forest green and amber as a start, to be checked against the approved direction. The owner had chosen the colors of
direction C, so they stay. [Approved](../screens/palette-approved.webp) and [suggested](../screens/palette-brief.webp) can be compared.
All values are in one file, `src/styles/tokens.css`.
