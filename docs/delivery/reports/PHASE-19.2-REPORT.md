# Phase 19.2 — Art direction and visual identity

Date: 29 December 2026. Base `a916167`. [Scope](../phases/phase-19.2.md). Documents and prototypes only: no change to the production
interface, logic, contracts, content, saved data, dependencies, SEO, security or privacy.

## Result

Three art directions stand as clickable pages with real content, in light and dark, for desktop and phone:
[A Editorial Atlas, B Technical Minimalism, C Interactive Cartography](../../design/art-direction/ART_DIRECTION.md).

**Recommended: A, with three working parts of B.** Weighted scores of 100: A 79.5, B 76.0, C 71.5. The gap between A and B is within the
margin of the reviewer, and more weight on usability puts B first
([comparison](../../design/art-direction/ART_DIRECTION_COMPARISON.md)). **State: accepted by the owner on 29 December 2026.**
The owner chose neither A nor B alone but **direction D**, made from all three after this comparison; see *Decision*.

## Delivered

| Asked for | Where |
| --- | --- |
| Ten documents | [Index](../../design/art-direction/ART_DIRECTION.md), and this report |
| Three concept sets: Home, Explore, workflow | `docs/design/art-direction/prototypes/a-editorial`, `b-technical`, `c-cartography` |
| Three moodboards with component samples, icons, illustration | `board.html` in each of them |
| Logo exploration, five directions with lock-ups and small sizes | `prototypes/logo` |
| Palette previews and type specimens | `prototypes/system/palettes.html`, `type.html` |
| Light, dark and phone previews | `docs/design/art-direction/previews`, 21 images |

## Method

- Agents worked on brand and logo, on one direction each, on the visual system, and on an independent review. The lead looked at the
  pages of each direction, set the marks, corrected faults and wrote the comparison and recommendation.
- First review: none of the three was fit to show. The main reason was missed by everyone, the lead included: 41 of 100 workflows have
  three or four branches, and all prototypes were designed for two. B failed at four and C at three.
- All were corrected. Second review: B and C approved, A approved on condition of one repair, which the lead made and checked.
- Every map was opened for all 100 workflows at 1440 and 390 px, before and after a choice, without overlap or overflow.
- The prototypes were captured at 1440, 390 and 320 px in both themes; the script found no overflow, low contrast, small target or script error.

## Limits

- No reader, screen reader, physical phone, Safari or Firefox. Scores and similarity to other brands are judgement. No trademark search.
- Step text exists for one workflow. Collections, guides, My workflows, 404, English pages, and saved or failed states are not designed.
- The last changes to A (button labels, branch names on the map, result list) were checked by the lead only.
- In A and B the workflow page is about 50 px too wide at 320 px with 200% text. No direction has an error color; proposals are measured.
- Direction D (form of A, colors of C, working parts of B) was added at the owner's wish after the review; only the lead checked it.

## Checks

Run on this Windows computer on the commit with the prototypes; afterwards only this report changed. Nothing outside `docs/` differs from `main`.

| Check | Outcome |
| --- | --- |
| Lint, secrets, type checks, licenses, content lint and validation, build, SVG policy, budget, manifest write and verify | Passed |
| Unit tests | 739 passed, 20 skipped, 6 failed and one suite stopped in its setup, all in the content pipeline: no right to make symbolic links, or time limits of Git work |
| Browser tests with the installed Chrome | 139 passed, 3 failed: accessibility "part 1" (Windows paths) |
| Repository scripts | 39 passed, 6 failed: branch cleanup (4) and sign-off (1), artifact with symbolic links (1) |
| `release:staging-checks`, `release:rehearse-public`, final `release:verify` | Not run: the first starts `pnpm` in a way Windows does not support |

The failures are known on this computer from the same code on `main`. CI on Linux covers all of them and runs after the push.

## Decision

29 December 2026, by the owner: direction D in its softer form, the Plate logo, and self-hosted fonts (OFL-1.1, `font-src 'self'`) once they are cut.

To settle when it is built: the size of the fonts, CSS within 8,192 bytes a page, HTML of Explore, a color for errors beside the red marker, the map
with or without React Flow (ADR-006), a trademark search for the logo, and an independent review of D.

## Next

Phase 19.3 needs its own authorization and scope. It has not started.
