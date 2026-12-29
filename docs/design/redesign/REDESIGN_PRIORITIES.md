# Redesign priorities — Phase 19.1

The direction that follows from the evidence, and the order to work in. Issue numbers refer to [UI_ISSUES](UI_ISSUES.md).
This is a proposal to the owner. It decides no color, typeface or layout; that is the task of Phase 19.2.

## Diagnosis

Watlas looks generic because design decisions are missing, not because it is badly built.

1. **The typeface decision was never finished.** Three fonts are named, none is shipped, and the fallback breaks Vietnamese titles.
2. **The core idea stops at the workspace door.** Watlas is about routes through work; every page before a workflow is a text list.
3. **One treatment for every role.** One blue and one outline mark almost everything, so nothing leads.
4. **One column for every task.** It is too wide to read in, too uniform to browse and too narrow for the map.

## Direction

**Make the route visible.** Watlas should be recognized by how it draws the way through a piece of work, and be quiet everywhere else.

| Principle | In practice | It does not mean |
| --- | --- | --- |
| The route is the signature | One drawn language of stops, branches and progress, from Home to completion | A map costume: compasses, contour lines, paper texture |
| Vietnamese first in the type | A face chosen for stacked accents, tested letter by letter, with room above and below | Tight display type copied from English sites |
| Two volumes, one system | Home and collections may be expressive; lists and the workspace stay calm | A 64 px title on every working page |
| Color has a job | Separate action, state and domain | More colors |
| Space before boxes | Position and tone group content; outlines belong to controls | Shadows on every card |
| Motion confirms | Short feedback on choice and completion | Scroll stories or looping decoration |

**A limit found by measurement.** 99 of the 100 workflow graphs have exactly one decision, and 18 share the same shape. The route can show length, branch position and progress. It
cannot be a unique emblem for each workflow. Phase 19.2 should draw all 100 before it commits to this idea.

## Order of work

| Step | What | Issues | Why here |
| --- | --- | --- | --- |
| 0. Repair, before any redesign | Vietnamese titles; then the English label, 404 links, dialog backdrop and workspace breakpoint | 01, 16, 17, 18, 26 | Small, visible on production, need no art direction |
| 1. Decide | Typeface, route signature, color roles, volumes, logo | 02, 03, 05, 09, 21 | Everything later depends on these |
| 2. Prepare | Free CSS and HTML bytes, font policy and limit, wider guards, screenshot comparison, token scales | 14, 15, 36, 38 | Without room and guards the redesign fails its own gates |
| 3. Core pages | Workflow page and workspace; then Home and Explore | 04, 07, 08, 12, 13, 19, 20, 22, 23, 29, 30 | The workspace is the product; Home explains it |
| 4. System | Header, workflow item, path and collection forms, dialogs, empty and error states | 06, 10, 24, 25, 27, 28, 31, 32, 37 | Reuse what step 3 settles |
| 5. Finish | Completion, icons, motion, footer, small targets | 39–44 | Polish on a stable base |

Not part of a visual redesign, each needs its own task: search synonyms (11), scroll position (35), step name on the dashboard (33),
correcting a completed step (34), architecture document (45). Search synonyms matter most: they decide whether readers find anything.

## Must not get worse

Contrast, focus behavior, 44 px controls, reflow at 320 px, layout stability, loss warnings, reading without JavaScript, saved data, page
addresses, speed. Values and guards are in [FEATURE_PRESERVATION](FEATURE_PRESERVATION.md); the scores to hold are in [DESIGN_SCORECARD](DESIGN_SCORECARD.md).

## Decisions needed from the owner before Phase 19.2

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | Repair the Vietnamese titles now, as a small separate change? | Yes. One token; a system serif that covers Vietnamese before Georgia. All titles, English too, would change look slightly until the final typeface |
| 2 | May the site ship its own fonts? This changes the security policy, the license list, caching and the limits | Yes, at most two files' worth of weights: one display and possibly one text weight. The four named styles would add 120 KB, more than the scripts of a first visit |
| 3 | Is "make the route visible" the right direction? | Yes, subject to the drawing test above |
| 4 | Is the W mark kept, redrawn or replaced? Who confirms its origin and rights? | Redraw with the connected stops of the social images |
| 5 | May CSS and HTML limits rise if space cannot be freed? | Free space first; raise only with new measurements, as ADR-016 requires |
| 6 | Which three to five sites or publications do you like and dislike, and why? | Needed. The audit can name faults, not taste |
| 7 | Can five to eight real readers be found for a short test? | Yes. Every statement here about readers is still a hypothesis |
