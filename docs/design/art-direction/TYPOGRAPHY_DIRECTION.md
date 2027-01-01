# Typography direction — Phase 19.2

What the three prototypes use, what it costs and what must change to ship it. See the same sentences in all three in
[type.html](prototypes/system/type.html).

## In short

- **A** sets titles and steps in Newsreader, the interface in Be Vietnam Pro. It has the most character and the best room for
  Vietnamese marks. It is also the heaviest: 223 KB on Home, more than all scripts, styles and HTML of today's Home together.
- **B** uses IBM Plex Sans in two weights. It costs 95 KB and moves the page least while loading. It is the least distinct.
- **C** uses one variable family, Overpass. It is the cheapest, 48 KB. Its marks reach furthest, so its titles need the most
  line height; since the second round they have it.
- A does not fit the current limit for the whole site; B and C do. None can ship without a licence decision and a policy
  change.

## Faces

| Direction | Face and weights | Why | Vietnamese |
| --- | --- | --- | --- |
| A | Newsreader variable, 400 to 600, roman and italic | Made for reading on screens; the italic gives questions and captions a voice | 134 of 134 letters |
| A | Be Vietnam Pro 400, 600 | Drawn for Vietnamese; calm beside a serif | 134 of 134 |
| B | IBM Plex Sans 400, 600; IBM Plex Mono 400, 500 | Engineered shapes, clear `l`, `1`, `I`; the mono belongs to the same family | 134 of 134 |
| C | Overpass variable, 400 to 800 | Descends from road-sign lettering, so it fits signs and labels | 134 of 134 |
| A, C | IBM Plex Mono 400 | Code | 134 of 134 |

The test covered the 134 accented Vietnamese letters in every file set of the kit. It proves that the letters exist, not that
they look good. By eye, Newsreader and Plex place stacked marks evenly. In Overpass the marks are heavy at weight 800 and the
tone hook of Ẩ stands high.

**Licence.** All five are under the SIL Open Font License 1.1. The texts are in `prototypes/shared/fonts`. OFL allows use, web
embedding and subsetting; the licence must travel with the files, and a changed version may not keep a reserved name. OFL-1.1
is **not** in the list of `license-policy.mjs`, so installing a font package fails `pnpm security:licenses` until the owner
decides. Copied files escape that check, which makes a written decision and a notice more important, not less.

## Scale as built

Sizes in px at 1440; "phone" is the value at 390. Line height is a factor unless a unit is given.

| Use | A | B | C |
| --- | --- | --- | --- |
| Home title | Newsreader 400, 88, phone 42 / 1.12 / -0.02em | Plex Sans 600, 46, phone 28 / 1.17 / -0.018em | Overpass 800, 52, phone 34 / 1.25 / -0.02em |
| Page title | 500, 44, phone 30 / 1.15 / -0.012em | 600, 28, phone 22 / 1.28 / -0.01em; workspace 24 | 800, 36, phone 28 / 1.25 / -0.012em; Explore 26, phone 23 |
| Step title | 500, 36 / 1.15 | 600, 32, phone 28 / 1.25 / -0.01em | 800, 36, phone 28 / 1.25 |
| Section title | 500, 34, phone 26 / 1.2 | 600, 20 / 1.4 | 800, 36, phone 28 / 1.25 |
| Title inside a step | italic 400, 24 / 1.3 | 600, 20 / 1.4 | 800, 20 / 1.25 |
| Step text | 400, 19 / 1.6 | 400, 17 / 1.68 | 400, 17 / 1.68 |
| Workflow in a list | 400, 18 / 1.35 | 600, 16 / 1.35 | 700, 18 / 1.3 |
| Interface | Be Vietnam Pro 400, 600, 16 and 15 / 1.6 | 400, 600, 16 / 1.5 | 400, 600, 17 / 1.6 |
| Small facts | Be Vietnam Pro 14 and 13 | 14; numbers in mono 13 | 14 |
| Map label | 500, 17 / 1.25; state 13 | 14 / 1.3; "Bỏ qua" 13; phone 15 | 600, 16, active 18 / 1.25; state 14 |
| Code | Plex Mono 14 / 1.6 in a block, about 16 inline | Plex Mono 14 / 1.6 | Plex Mono 15.3, phone 13.5 / 1.6 |

A and C use fluid sizes between two limits. B changes once, at about 900 px. Fluid sizes follow browser zoom because they
contain a `rem` part. B and C ask for the width of the page in `rem`, so enlarged text gets the narrow layout; A still asks in
window widths.

## Long reading, English and code

Characters in a full line of the shown step, from the measured width and the average letter: A about 61 at 1440 and 40 at 390;
B 69 and 43; C 70 and 39. All three are in the range for steady reading.

English shares every size. Its titles are shorter and have no stacked marks, so English never decides a line height. The
English site must not get tighter values, because workflow titles that are not translated appear there in Vietnamese.

Code stays in one mono family in all directions. The kit has no bold and no italic mono, so code cannot use weight for
meaning. In A the mono has taller small letters than the serif (0.516 against 0.453 em); the factor .84 evens that out inside
a sentence.

## Room for stacked marks

First, the worst case each face can produce: the tallest letter below the deepest one, as a part of the font size.

| Face | Tallest capital | Tallest small letter | Deepest part | Line height with no possible contact: any text / small letters |
| --- | ---: | ---: | ---: | --- |
| Newsreader 400, 500 | 0.984 | 0.813 | 0.266 | 1.25 / 1.08 |
| Be Vietnam Pro 600 | 1.219 | 1.016 | 0.250 | 1.47 / 1.27 |
| IBM Plex Sans 600 | 1.109 | 0.953 | 0.219 | 1.33 / 1.17 |
| Overpass 800 | 1.156 | 0.969 | 0.344 | 1.50 / 1.31 |
| Cambria 700, today | 1.016 | 0.859 | 0.219 | 1.24 / 1.08 |

Titles use tighter values than the first number, so contact depends on which letters meet. All 100 titles were therefore
wrapped at the widths of the prototypes, drawn, and the smallest vertical gap between ink of two lines was measured.

| Text | Size / line height | Smallest gap | Judgement |
| --- | --- | ---: | --- |
| A Home title | 88 / 1.12 | 10.6 px | Good |
| A phone Home title | 42 / 1.12 | 4.8 px | Good |
| A page title | 44 / 1.15 | 6.8 px | Good |
| B Home title | 46 / 1.17 | 2.2 px | Tight |
| B step title | 32 / 1.25 | 4.0 px | Good |
| C Home title | 52 / 1.25 | 7.0 px | Good; at 1.12, the first version, it was 0.2 px |
| C page title | 36 / 1.25 | 4.0 px | Good |
| C phone page title | 28 / 1.25 | 3.0 px | Good |
| C map label | 16 / 1.25 | 1.4 px | Tight |
| A, B, C list titles | 18, 18, 18 or 16 | 4.2 px or more | Good |

The tight pairs that remain are B's Home title and C's map labels. **Recommended minimum for titles: Newsreader 1.12, Plex
Sans 1.2, Overpass 1.25.** The shared minimum of 1.12 in the brief is not enough for Overpass. The existing browser test that
measures Cambria should measure the chosen face with these numbers.

## What a page really downloads

Files requested by Chrome at 1440 px, from `prototypes/shared/fonts`. The files are already compressed.

| Page | A | B | C |
| --- | ---: | ---: | ---: |
| Home | 223,236 (8 files) | 95,352 (6) | 47,804 (2) |
| Explore | 223,236 (8) | 95,352 (6) | 47,804 (2) |
| Workflow | 243,048 (10) | 100,492 (7) | 67,616 (4) |
| All files of the direction | 243,048 (10) | 105,740 (8) | 67,616 (4) |

| Page today, gzip | HTML | CSS | Script | Total | A adds | B adds | C adds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 6,493 | 3,511 | 84,357 | 94,361 | 237% | 101% | 51% |
| Explore, first page | 8,888 | 3,511 | 80,751 | 93,150 | 240% | 102% | 51% |
| Workflow | 9,942 | 8,113 | 186,094 | 204,149 | 119% | 49% | 33% |

The second and later pages cost nothing if the files are cached. Today they would not be, see below.

Cheaper sets, by adding up the same files:

| Set | Bytes | What is lost |
| --- | ---: | --- |
| A without Plex Mono | 223,236 | Code in Consolas, Menlo or similar |
| A also without the italic | 144,024 | The second line of the Home title, questions, captions. The voice of A |
| A, Newsreader roman and Be Vietnam Pro 400 | 107,580 | Also the bold interface weight; buttons would need another way to stand out |
| B without Mono 500 | 85,372 | Bold numbers |
| B with system mono | 65,560 | Family likeness in numbers and keys |
| C with system mono | 47,804 | Little |

Newsreader carries weights 200 to 900 although A uses 400 to 600. A narrower file would be smaller; no such file was made or
measured. OFL permits it under the conditions above.

## Loading plan

1. Host the files on the same origin, named by content hash. No font service.
2. Split by `unicode-range` as in the kit: a Latin and a Vietnamese file. Almost every Vietnamese page needs both.
3. Preload at most two files: the Latin and Vietnamese file of the face in the page title. Everything else is found through
   CSS. A preload competes with the first script, so measure before keeping it. *Measured in Phase 19.9: no preload, see DESIGN_SYSTEM.*
4. Use `font-display: swap` for text faces, `optional` for the italic of A and for mono. Text is then never invisible.
5. Load mono only on workflow pages. In B this fails today: Home and Explore use mono for minutes and counts.

**Fallback.** Today titles are in Cambria on Windows because Georgia has no stacked Vietnamese letters, and text is in Segoe
UI. Keep that knowledge: the fallback for A is Newsreader, Cambria, then Times New Roman; for B and C Segoe UI, then Arial. On
macOS and Android the fallback faces were not tested.

**Layout shift.** A fallback can be scaled with `size-adjust` and given the ascent and descent of the web face. The page then
hardly moves when the font arrives. Tested with 200 real titles and summaries, 340 px wide: how many change their number of
lines?

| Web face | Fallback | `size-adjust` | `ascent-` / `descent-override` | Plain | Adjusted |
| --- | --- | ---: | --- | ---: | ---: |
| Newsreader 500 | Cambria | 102.5% | 71.7% / 25.9% | 12 | 4 |
| Newsreader 400 | Times New Roman | 104.8% | 70.1% / 25.3% | 16 | 4 |
| Be Vietnam Pro 400 | Segoe UI | 109.2% | 91.6% / 24.3% | 53 | 5 |
| IBM Plex Sans 400 | Segoe UI | 99.8% | 102.7% / 27.6% | 5 | 5 |
| Overpass 400 | Segoe UI | 99.8% | 88.5% / 38.4% | 6 | 6 |
| Overpass 800 | Arial Bold | 98.9% | 89.3% / 38.7% | 5 | 2 |

Be Vietnam Pro needs this most. `src: local(…)` fetches nothing, so it asks nothing of the policy. Today's test allows a shift
under 0.1; the real score of a page with fonts was not measured.

## What must change to ship any of them

| Place | Change | Note |
| --- | --- | --- |
| `static-headers.mjs`, policy | Add `font-src 'self'` | On purpose, with an ADR |
| `static-headers.mjs`, cache | `publicCacheControl` accepts only `js` and `css`; add `woff2` | Otherwise every page downloads the fonts again. The owner approved only scripts and styles |
| `artifact.mjs`, inventory | Allow `.woff2` under `_astro` | Build is refused otherwise |
| `public-smoke.mjs`, `staging-smoke.mjs`, `vercel-emulator.mjs` | Font content type | |
| `scale-budgets.mjs` | A limit for fonts per visit. Proposed: 110,000 bytes and 6 files | None exists; needs ADR-016 review. A fails this proposal unless cut |
| Whole site, raw | 160,941 bytes and 16 files left | A as built (243,048) does **not** fit; B and C do |
| CSS per page | `@font-face` rules with these ranges add about 260 to 330 bytes gzip to the prototype sheets. With them the three pages of A need 6,466 bytes, B 7,612, C 7,989 of 8,192, without dialogs, dashboard and React Flow | Only 86 are left on workflow pages today. FEATURE_PRESERVATION measured 820 for the longer Fontsource ranges |
| `license-policy.mjs`, notices, IP_AUDIT | Accept OFL-1.1 for fonts, ship the licence text | Owner decision |
| Browser tests | Accent test for the new face; a check that the font really loads | A blocked font fails silently today |
| Social images | Draw again by hand in the new face | No test notices if forgotten |

Background and today's limits: [FEATURE_PRESERVATION](../redesign/FEATURE_PRESERVATION.md).

## Recommendation

If the owner wants A, decide the italic first. It is the voice of the direction and one third of its weight. Try a file cut to
weights 400 to 600 before giving it up. C is the cheapest and now has room for its marks. B is ready as it is, except for mono
on Home and Explore.
