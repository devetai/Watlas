# Design scorecard — Phase 19.1

Date: 29 December 2026. Build: main `c38bc8d`. Scores are the lead auditor's judgement of the evidence in
[DESIGN_AUDIT](DESIGN_AUDIT.md) and [UX_AUDIT](UX_AUDIT.md). They are not a measurement and not a user rating. Use them to
compare areas and to repeat the exercise after the redesign with the same screens.

| Score | Meaning |
| --- | --- |
| 1–2 | Broken or absent |
| 3–4 | Present, but works against the product |
| 5–6 | Works; unremarkable, with clear faults |
| 7–8 | Good; keep it, repair details |
| 9–10 | A reason to choose the product; confirmed with users |

No area can reach 9 today, because no real users were studied.

| Area | Score | Why | Evidence |
| --- | --- | --- | --- |
| Brand identity | 3 | Mark, name and social image exist. Nothing distinctive appears outside the header and home title. No favicon link | No image file in 246 states; [explore-1440-light](../evidence/phase-19.1/explore-1440-light.webp); V-03, V-13 |
| Visual aesthetics | 4 | Calm and orderly, but default fonts, one blue and outlined boxes everywhere | [home-1440-light-full](../evidence/phase-19.1/home-1440-light-full.webp); 52 bordered elements on Explore |
| Typography | 3 | Titles lose their accents on Windows, on 70 of 138 Vietnamese pages. Chosen fonts never load. Body text is comfortable, which prevents a lower score | [workflow-1440-light](../evidence/phase-19.1/workflow-1440-light.webp); V-01, V-02, V-05 |
| Color system | 5 | Sound contrast and three good domain colors. One blue has six roles; paper and surface differ by only 1.07 | [domain-1440-light](../evidence/phase-19.1/domain-1440-light.webp); V-09, V-11 |
| Layout | 5 | Strict alignment, no overflow from 320 to 1920 px. One 1,120 px column for every task; the right half is often empty | [guides-1920-light](../evidence/phase-19.1/guides-1920-light.webp); V-07, V-12 |
| Visual hierarchy | 4 | A strong title, then 28, 24.8 and 22 px at one weight. Reversed on phones: 20 px section, 22 px card | [collections-390-light](../evidence/phase-19.1/collections-390-light.webp); V-05, V-08 |
| Component consistency | 6 | Shared buttons, focus and spacing. A workflow has three designs; paths and sets have one | [search-1440-dark](../evidence/phase-19.1/search-1440-dark.webp); V-06, V-17 |
| Content readability | 6 | 16 px at 1.65 with a sensible measure. Broken titles and very long steps count against it | First action of the first step a median of 1,423 px below its heading at 390 px; U-04 |
| Navigation | 6 | Clear current page, breadcrumbs, next in path. The phone header takes 149 px in three rows | [home-390-light](../evidence/phase-19.1/home-390-light.webp); V-10, V-16 |
| Workflow experience | 7 | Map and step together, honest loss warnings, resume, readable without JavaScript. Hard to start on phones; the map is small | [ws-decision-1440-dark](../evidence/phase-19.1/ws-decision-1440-dark.webp); U-03, U-06 |
| Search experience | 5 | Forgives missing accents and typos, shareable, all states handled. "sửa bug" and "fix bug" return nothing; the filter panel precedes results | [search-empty-390-light](../evidence/phase-19.1/search-empty-390-light.webp); U-02, U-10 |
| Mobile experience | 5 | Reflows well at 320 px. Home is 5,349 px tall; start is at a median of 1,375 px; map labels are about 7.5 px | [map-dialog-390-light](../evidence/phase-19.1/map-dialog-390-light.webp); U-03, U-06, U-20 |
| Dark mode | 7 | A designed palette with better layering than the light one. The dialog backdrop is lighter than the page | [map-dialog-768-dark](../evidence/phase-19.1/map-dialog-768-dark.webp); V-21 |
| Accessibility | 7 | No text contrast failure in ten states, focus follows actions, 200% text and forced colors hold. No screen reader or person has tested it, so no higher score and no conformance claim | UX_AUDIT, "Accessibility checks" |
| Perceived performance | 8 | Production, 390 px, 4x CPU slowdown, 1.6 Mbit/s: median largest paint 1.1 s (home), 1.7 s (Explore), 1.5 s (workflow); 97–209 KB. Layout shift at most 0.036. No feedback in motion | Three runs each. One Explore run took 6.1 s, probably network; field data does not exist |
| Overall product maturity | 6 | Engineering, safety and content care are well ahead of the visual layer. The P0 title defect is what a Vietnamese reader on Windows sees first | All of the above; judgement, not an average |

## Reading the scores

The lowest scores (brand, typography, aesthetics, hierarchy) are the areas Phase 19.2 can decide. The highest
(performance, workflow, dark mode, accessibility) are the areas a redesign can damage. A redesign that raises the first
group by lowering the second has failed; [FEATURE_PRESERVATION](FEATURE_PRESERVATION.md) lists what guards them.
