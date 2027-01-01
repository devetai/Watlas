# UI issue inventory — Phase 19.1

Date: 29 December 2026. Build: main `c38bc8d`. This is the one list to plan from. It merges the findings of the
[visual](DESIGN_AUDIT.md) (V), [UX](UX_AUDIT.md) (U) and [architecture](COMPONENT_INVENTORY.md) (A) audits. The Source column names the
originals, which hold more detail; where severities differed, the value here is the lead auditor's decision.

Severity: **P0** critical UX or accessibility, **P1** major design or usability, **P2** visual inconsistency or lesser fault, **P3** optional
polish. Complexity: S, M, L. Problems are observed. User impact is a hypothesis unless it states a measurement: no users were studied.

| Count | P0 | P1 | P2 | P3 |
| --- | ---: | ---: | ---: | ---: |
| 45 | 1 | 14 | 23 | 7 |

*State after Phase 19.9: what became of each area stands in the [scorecard of that phase](../../delivery/reports/PHASE-19.9-REPORT.md#scorecard).*

## P0

| ID | Page / component | Category | Screenshot | Problem | User impact | Direction | Cx | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W19-01 | Vietnamese page titles, Windows | Typography | [workflow](../evidence/phase-19.1/workflow-1440-light.webp), [404](../evidence/phase-19.1/notfound-1440-light.webp) | "phần mềm" is drawn "phâ\`n mê\`m". Georgia lacks the Vietnamese Unicode block (U+1EA0–1EF9): ầ ấ ề ế ồ ố ằ ắ get a detached accent on 70 of 138 pages and 60 of 100 workflows, others change to Times New Roman. Also on production, in Chrome and Edge | The largest text looks misspelled | Interim: another fallback before Georgia (one token, see below). Final: W19-02 | S interim, M final | V-01, U-01 |

**Interim repair, applied on 29 December 2026, after this audit:** Cambria now stands before Georgia. The screenshots show the state
before it. On the same machine Constantia, Cambria and Palatino Linotype draw all Vietnamese letters from one
font. Naming one of them before Georgia in `--display` needs no policy or budget change. It changes the look of every title,
English included. macOS, iOS, Android and Linux still need a check.

## P1

| ID | Page / component | Category | Screenshot | Problem | User impact | Direction | Cx | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W19-02 | All text | Typography | [home](../evidence/phase-19.1/home-1440-light.webp) | The three named fonts never load. The policy, release inventory, license gate and CSS limit each block them | The operating system decides how Watlas looks | One decision on faces, weights, license, policy, cache and a font limit | M | V-02, A-02, A-03 |
| W19-03 | All discovery pages | Brand | [explore](../evidence/phase-19.1/explore-1440-light.webp) | Nothing distinctive outside the header and home title | Hard to remember or tell apart | Identity from the route idea already used in the social images | L | V-03 |
| W19-04 | Home, lists | Brand, comprehension | [home](../evidence/phase-19.1/home-1440-light-full.webp) | Steps, branches and map are never shown before a workflow opens; home has six competing entrances | Looks like a set of articles | Show a real workflow on Home; fewer entrances | L | V-04, U-05 |
| W19-05 | Headings, rows, cards | Hierarchy | [collections, phone](../evidence/phase-19.1/collections-390-light.webp) | 28, 24.8 and 22 px at one weight; on phones a card title (22) exceeds its section heading (20) | Sections are hard to scan | Fewer levels with larger steps; a type scale in tokens | M | V-05, A-10 |
| W19-06 | Collections, Home | Components | [collections](../evidence/phase-19.1/collections-1440-light-full.webp) | 22 cards of one design. Paths have their own heading and wording, but the card is the same and the order is not drawn | 22 equal cards do not help to choose; order can be missed | Separate forms for path and set; shorter text | M | V-06 |
| W19-07 | Map in the workspace | Legibility | [1920 px](../evidence/phase-19.1/workflow-1920-dark.webp), [phone](../evidence/phase-19.1/map-dialog-390-light.webp) | Labels about 10 px at 1440 px in most workflows (short ones are larger), 7.5 px on phones; the panel stays 414 px wide at 1920 px (first image) | The signature object is the hardest to read | A wider workspace; a map form made for small screens | L | V-07, U-06, U-21 |
| W19-08 | Explore | Hierarchy, feedback | [explore](../evidence/phase-19.1/explore-1440-light.webp), [filters, phone](../evidence/phase-19.1/explore-filters-390-light.webp) | A form comes first; results start at 633 px (745 on phones). A chosen filter does nothing until applied | Browsing feels like filling in a form | Compact filter bar; show the effect at once | M | V-08, U-10 |
| W19-09 | Whole site | Color | [domain](../evidence/phase-19.1/domain-1440-light.webp) | One blue marks links, actions, state, focus, the Development domain and the title accent | Color gives no direction | Separate the roles of action, state and domain | M | V-09 |
| W19-10 | Phone header | Layout | [phone](../evidence/phase-19.1/home-390-light.webp), [English, 320 px](../evidence/phase-19.1/home-en-320-light.webp) | 149 px in three rows, 193 px in English at 320 px, on every page | Content starts late | Fewer visible links; language and theme in a secondary place | M | V-10, U-20 |
| W19-11 | Search | Findability | [empty result](../evidence/phase-19.1/search-empty-390-light.webp) (same state) | "sửa bug" and "fix bug" return nothing although a debugging workflow exists | Readers conclude the content is missing | Synonyms and partial matches. Search logic, not styling: a separate task | M | U-02 |
| W19-12 | Workflow overview | Task flow | [phone](../evidence/phase-19.1/workflow-390-light-full.webp), [desktop](../evidence/phase-19.1/workflow-1440-light.webp) | Start is at a median of 1,375 px on phones; the first blue button only scrolls to a second one | Slow, uncertain start | One primary action; context becomes secondary | M | U-03, V-16 |
| W19-13 | Step content | Cognitive load | [step](../evidence/phase-19.1/ws-step-1440-light-full.webp) | Action and checklist come last: in the first step a median of 1,423 px below the heading on phones | Long reading before acting | Task first, explanation after; keep the reviewed text | L | U-04 |
| W19-14 | Release limits | Constraint | None | Workflow pages have 86 bytes of CSS left, Explore 385 bytes of HTML | Almost any addition stops the release | Free space first, or measure again and change ADR-016 | M | A-01, A-04 |
| W19-15 | Tests | Constraint | None | 39 class names and most labels are test selectors; contrast and size checks cover solid colors and listed classes only; no screenshot comparison | A redesign can break gates, or pass them and still fail readers | Widen the guards before restyling; change names and tests together | M | A-07, A-08, A-09 |

## P2

| ID | Page / component | Category | Screenshot | Problem | User impact | Direction | Cx | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W19-16 | Decision, English | Language | [chosen](../evidence/phase-19.1/ws-chosen-en-1440-light.webp) | "✓ Đã chọn" in the English page, from `workspace.css:72`. Assistive technology gets the pressed state | Looks unfinished | Take it from the language files; add a check | S | U-07, V-19, A-05 |
| W19-17 | 404 | Components, language | [404](../evidence/phase-19.1/notfound-1440-light.webp) | Two links touch and read as one; English is one line at the end | Unclear way out | Space them; equal weight for both languages | S | V-20, U-13 |
| W19-18 | Workspace, enlarged browser text | Responsive | None | Script and CSS breakpoints disagree: at 1280 px with 24 px browser text the page has one column but keeps the desktop map and offers no map button; the step starts 903 to 1,133 px below the top of the map (two measurements) | Readers with large text must scroll past the map | One shared breakpoint | S | A-06 |
| W19-19 | Cards, panels, workspace | Components | [step](../evidence/phase-19.1/ws-step-1440-light.webp) | Outlines nest up to four deep; surfaces differ by a ratio of 1.07 | Noise without depth | Clearer surface tones; outlines for controls | M | V-11 |
| W19-20 | Pages at 1440 and 1920 px | Layout | [guides](../evidence/phase-19.1/guides-1920-light.webp) | One 1,120 px column for every task; empty right half | Looks unfinished | A layout each for reading, browsing and working | L | V-12 |
| W19-21 | Logo | Brand | [home](../evidence/phase-19.1/home-1440-light.webp) | Mark without the nodes its specification describes; no favicon; origin not recorded | No identity in tabs | A drawn mark and wordmark; favicon needs W19-02 policy work | M | V-13 |
| W19-22 | Map nodes | Components | [decision](../evidence/phase-19.1/ws-decision-1440-dark.webp) | A decision has the shape of an action | Branch points do not stand out | A distinct shape or sign, not color alone | S | V-14 |
| W19-23 | Workspace | Components, keyboard | [workflow](../evidence/phase-19.1/workflow-1440-light-full.webp) | Steps appear in three lists, two of them in the Tab order; start is stop 42 without the skip control | Duplication and a long keyboard path | One visual primary; keep accessible and no-script versions | M | V-15, U-15 |
| W19-24 | Rows in Home, search, saved | Consistency | [search](../evidence/phase-19.1/search-1440-dark.webp) | Three designs for one object; no step count or progress in lists | A workflow is not recognized across pages | One workflow item in two sizes | M | V-17, U-11 |
| W19-25 | Guides | Consistency | [guides](../evidence/phase-19.1/guides-1920-light.webp) | The same links look different on Home and on the index | Unrelated look | One document link style | S | V-18 |
| W19-26 | Dialog, dark | Color | [map dialog](../evidence/phase-19.1/map-dialog-768-dark.webp) | The backdrop is lighter than the page | Glare | A dark backdrop in both themes | S | V-21 |
| W19-27 | Previewed node, errors | Color | [chosen](../evidence/phase-19.1/ws-chosen-en-1440-light.webp) | The warning color marks a neutral preview; errors use it too, `--error` is unused | Meaning of the color is lost | One meaning for each state color | S | V-22 |
| W19-28 | My workflows, empty | Components | [empty](../evidence/phase-19.1/saved-empty-1440-light.webp) | Three headings with "(0)" | An empty form, not an invitation | One guided empty state | S | V-23 |
| W19-29 | Step navigation | Task flow | [step](../evidence/phase-19.1/ws-step-1440-light-full.webp) | "Bước sau" previews and does not advance | Readers may land in a disabled preview | Different wording and weight for browsing | S | U-08 |
| W19-30 | Changing a choice | Comprehension | [chosen](../evidence/phase-19.1/ws-chosen-en-1440-light.webp) | Labelled "Preview" while it can be edited | Contradictory message about risk | A separate label | S | U-09 |
| W19-31 | Language switch | Continuity | None | The query is cleared and an untranslated page leads to the library, both without notice. Filters are kept | Reader disoriented | Say so before or after the click | S | U-12 |
| W19-32 | Workspace, scripts fail | Error state | [loading](../evidence/phase-19.1/loading-1440-light.webp) (looks the same) | Endless "preparing" in a 996 px blank box | Reader waits, or misses the steps below | Replace the box with the message | S | U-14 |
| W19-33 | My workflows | Orientation | [saved](../evidence/phase-19.1/saved-1440-light.webp) | Progress is a count; the current step has no name | Reader must reopen it | Needs a data decision (512-byte limit) | M | U-16 |
| W19-34 | Completed step | Recovery | None | A completed checklist cannot be corrected | A mistake costs a reset | Product decision and a new core transition; outside a redesign | L | U-17 |
| W19-35 | Search results, Back | Continuity | [search](../evidence/phase-19.1/search-1440-light.webp) | Position is lost when the page is not cached | Reader scrolls again | Restore it after results load | S | U-19 |
| W19-36 | Design system | Foundation | None | No scale for type, elevation, motion or width; 5 of 112 classes are shared; four sizes for an item title | Style drifts | Tokens first, then card, row, field, notice, dialog | L | A-10, A-11 |
| W19-37 | Confirmations | Components | None | Nine `window.confirm` calls | A redesign cannot reach them | An accessible dialog primitive | M | A-12 |
| W19-38 | Markup and behavior | Coupling | None | Link order, section order, node size and zoom are tied to scripts; a wider font cuts map labels and no test fails | Silent breakage | Data attributes; one source for diagram sizes | M | A-13, A-14 |

## P3

| ID | Page / component | Category | Screenshot | Problem | User impact | Direction | Cx | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W19-39 | Completion | Polish | [complete](../evidence/phase-19.1/ws-complete-1440-light.webp) | Looks like any other step; up to four links follow | Weak ending | A quiet finish with the route taken and one main link | M | V-24, U-18 |
| W19-40 | Icons, arrows | Polish | [home](../evidence/phase-19.1/home-1440-light-full.webp) | Two arrow styles and typed symbols | Unfinished feel | A small set of inline SVG icons | S | V-25 |
| W19-41 | Hover and motion | Polish | None | Hover differs by element and is absent on map nodes; no transition anywhere | Feels static | One hover rule; short state feedback, off under reduced motion | S | V-26 |
| W19-42 | Page end | Layout | [home](../evidence/phase-19.1/home-1440-light-full.webp) | No footer | Pages stop abruptly | Small footer with brand, license and secondary links | S | V-27 |
| W19-43 | Small links | Touch | [path](../evidence/phase-19.1/path-390-light.webp) | Links 19 to 21 px high | Easier to miss | More line height or padding | S | U-22 |
| W19-44 | Previous / next buttons | Large text | [complete](../evidence/phase-19.1/ws-complete-390-light.webp) | The step name is cut | Destination unclear | Let it wrap | S | U-23 |
| W19-45 | ARCHITECTURE.md | Documentation | None | Names Tailwind, Radix and Lucide; none is installed | Misleads whoever plans the redesign | Correct it, or decide | S | A-15 |

## Claims removed in cross-review

- "`/vi/` returns 404": production answers 308 to `/`; only the local test server does not.
- "The language switch drops filters": it reads that way in the HTML, but a real click keeps them.
- "The 404 page is Vietnamese only": it has an English line and link.
- From the first draft of this phase: lost progress on Back and in a second tab, 0.94 layout shift, empty completion panel, 21 Tab stops with no
  skip control, search missing from the address. Phase 14 fixed these, and the current build confirms it.
