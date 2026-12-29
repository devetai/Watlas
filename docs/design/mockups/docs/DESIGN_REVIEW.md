# Design review: Phase 19.3

An agent that built none of the mockups reviewed them. It could change nothing and was told not to trust the builders' reports. Its score is a
judgment with evidence, **not the owner's approval**.

## Scores

| Criterion | Weight | Round 1 | Round 2 | Round 3 | What keeps it lower |
| --- | ---: | ---: | ---: | ---: | --- |
| Brand distinctiveness | 20 | 8 | 8.5 | 8.5 | Explore and search stay conventional |
| Visual aesthetics | 20 | 7.5 | 8 | 8.5 | Guides and the component board remain plain |
| Usability | 20 | 7.5 | 8 | 8.5 | No test with readers |
| Content readability | 15 | 8.5 | 8.5 | 9 | |
| Component consistency | 10 | 7.5 | 8.5 | 8.5 | A few list forms are used on one page only |
| Accessibility | 10 | 8 | 8.5 | 8.5 | No screen reader, phone, Safari or Firefox |
| Technical feasibility | 5 | 6 | 7 | 7.5 | Map decision, 156 bytes of CSS left on the workflow page, `style` attributes to replace |
| **Weighted total** | | **7.7** | **8.2** | **8.5** | Target 8.5 |

## Round 1: what was corrected

| Finding | Round 2 |
| --- | --- |
| English Home printed the question over the main button | Fixed: 108 cases without overlap |
| "Tiếp tục" in demos lost the progress | Fixed: same step on every page |
| 80 of 100 workflows had no step text | Fixed: all 100 |
| 200% text overflowed before a choice that changes the length | Fixed there; three other states remained |
| On a phone, a conflict was hidden far below | Fixed: the bar leads to the two answers |
| Link underlines too faint | Fixed: 3:1 or more |
| Counts beside the fields ignored the filters | Fixed |
| A lone X deleted progress | Fixed: words, and it asks first |
| Names lay on lines in the large map with four ways | Fixed in the workspace: not offered there. Found again on Home |
| Repeated notes, two English words for one thing | Fixed |
| CSS over the page limit on five page types | Solved by a split per page, checked on 24 routes without a visible difference |

## Round 2: what was found

| Finding | Weight |
| --- | --- |
| Vietnamese Home split "Hoàn thành" inside the word, at common laptop widths | Blocking |
| Three pictures missing on the review page | Blocking |
| Home, sample with four ways: a branch name on a line | Important |
| Browser Back did not close the search | Important |
| Back after a pick on the map left the workspace | Important |
| One wrong label on the review page | Important |

## Round 3

All six findings of round 2 are fixed. No blocking fault and no regression was found: 132 routes and states in two languages at 390 and 1440 px, 100
workflows in all states at 1440 px, 198 cases of the drawing on Home. Dark mode and forced colors were not repeated.

| Finding | Result |
| --- | --- |
| Two documents said that a visit never needs `later.css` at once; `?search=` and `?map=open` do | Corrected: page first, dialog when its CSS has arrived |
| ADR-022 linked a record that did not exist yet | Published together with ADR-023 |
| Reload with the search open loses the typed words until a result was followed | **Open, minor.** For the build phase |

## axe, after round 3

axe-core 4.14.1 ran on the 28 screens of `screens.json` at 1440 px light and 390 px dark, without its contrast rule, because contrast was measured by
`capture.mjs`. It was used from a temporary folder and is not part of the repository. It found two faults that three reviews had missed:

| Finding | Result |
| --- | --- |
| On phones and tablets the search button of the header had no name for a screen reader | Fixed |
| A code block that became wider with the late font could not be reached by keyboard | Fixed: measured again when the fonts are there |

The second run has no violation on 54 of 56 pages. The other two are the component board, which shows the same navigation twice on purpose.

## What was tested

- 132 routes and states, five widths, light and dark; 200% text at 320, 390 and 1440 px; forced colors.
- All 100 workflows in detail and workspace; all 795 steps in Vietnamese at 390 and 1440 px, all English steps at 390 px.
- Keyboard only from start to finish on workflows with no, two, three and four ways; pointer and touch with reload, Back and Forward.

**Not tested:** screen reader, Safari, Firefox, a real phone, real readers. "Clear within five seconds" is still a hypothesis.
