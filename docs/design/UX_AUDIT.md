# UX audit — Phase 14

Date: 27 December 2026. Build audited: `1b2aeda` (production at the time). Method: four
independent auditors drove the built site in Chromium, one per area: discovery, workflow,
progress, accessibility. Viewports 320, 390, 820 and 1440 px, light and dark. All were AI agents;
no real readers and no physical screen reader took part. Every finding was reproduced with steps
and a measurement; the lists below merge duplicates.

## P0 — loses the reader's work

| Finding | Evidence | Outcome |
| --- | --- | --- |
| A stale tab overwrites newer or completed progress | Complete in tab A, press Start or tick a box in tab B: stored progress returns to zero, no warning | Fixed |
| Browser Back does the same in one tab | A page kept by the back/forward cache still shows old progress; one tick erases a completed run | Fixed |
| A tab that shows "damaged progress" can erase progress that is valid by now | Reset accepted in the old tab | Fixed |

## P1 — slows or confuses most readers, or a WCAG A/AA failure

| Finding | Evidence | Outcome |
| --- | --- | --- |
| "Not saved" warning far off screen | 1,474 px above the visible area while ticking a checklist | Fixed: beside the work, with retry |
| Resuming on a phone jumps | Layout shift 0.94 at 320 and 390 px | Fixed: 0.08 and 0.00 |
| Header and search appear late and push the page | Layout shift 0.27 at 320 px; header 225 px tall | Fixed: 0.00; 149 px |
| Diagram text unreadable, 62% of labels cut | 3.7–8.3 px at the default fit | Fixed on desktop: at least 0.6 zoom, two-line labels. Phone keeps the full overview beside a readable list |
| Mouse wheel and swipe are caught by the diagram | Page does not move, diagram shrinks or slides away | Fixed |
| Keyboard passes 21 stops before the current step | Start was Tab stop 34 | Fixed: links lead to the step; skip control before the map |
| Completion is an empty panel | One heading and one link | Fixed: outputs to check, choices made, next links |
| Learning paths have no order | Plain list; no way from one workflow to the next | Fixed |
| Home search is lost on Back, reload and sharing | Never enters the address | Fixed: `/?q=` |
| Header "Tìm kiếm" does not focus the field | Typed text is dropped | Fixed |
| Start and resume sit far down on phones | Start button at 1,405 px (390 px wide) | Partly: resume link says so and leads to the step; the overview still precedes the workspace (1,385 px) |

## P2 — improvements

Fixed: no previous/next step; no progress bar or range before a decision; progress scrolls away;
decision warning does not say what is lost; diagram does not follow the step; "Có thể xem" on
every row; progress cannot be deleted; a saved item's button says "Lưu"; dashboard in catalogue
order; home gives no way back; saved items hide their progress; empty results are a dead end;
filters lost when changing domain; 41 topics in one flat list; up to 95 results in one list; focus
lost after retry; silent results and unlock; forced colors hide the selected step; near-black
diagram in dark mode; 12 px attribution link; tablet squeezed into two columns.

Open, with reason:

| Finding | Why it is open |
| --- | --- |
| Short Vietnamese keywords match other accents ("họp" also finds "hợp") | Ranking change in the search engine; needs its own relevance tests |
| A completed step cannot be corrected without a reset or another choice | Needs a new transition in Workflow Core and a product decision |
| Current step name is not shown on the dashboard | Execution files carry no labels; adding them breaks the 512-byte limit |
| `/vi/` returns 404 | New route affects release manifests; low use |
| Declared fonts are never loaded, so system fonts are used | [Open decision](../development/OPEN_DECISIONS.md): license and payload |
| Back to a search result list starts at its top | The list is restored, the browser's scroll position is not |
| Topic links on domain pages | Explore HTML would exceed its limit at 300 workflows |
