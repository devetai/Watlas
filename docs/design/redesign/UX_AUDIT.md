# UX audit — Phase 19.1

Date: 29 December 2026. Build: `main` at c38bc8d, served locally. This audit describes the product as it is
today and feeds the art direction of Phase 19.2. It does not replace the [Phase 14 audit](../UX_AUDIT.md),
which records what was fixed then.

## Method and limits

- One AI agent drove the built site in desktop Chrome on Windows with Playwright: 390 and 1440 px for the
  journeys, 320 to 1920 px for the captured states, light and dark.
- **No real users took part.** Statements marked *Observed* were seen or measured. Statements marked
  *Hypothesis* are about what people need, understand or feel; they need testing with people.
- Accessibility results are automated checks and AI review only. **No WCAG conformance is claimed.**
- Not run: a screen reader, voice control, a physical phone, Firefox, Safari, macOS, Linux, and an axe scan.
- Unless noted, workflow measurements use `debug-reproduction` in Vietnamese. "Tab stops" count presses of
  Tab from page load. "Top" is the distance from the start of the page.

## Who the product serves

All of this table is hypothesis. It comes from the product's own content and wording, not from research.

| Reader | Likely need | Likely expectation | What would lose them |
| --- | --- | --- | --- |
| Developer | An answer to a problem that is open now, such as a bug or a broken merge | Search in their own mix of Vietnamese and English; code to copy; keyboard use | Ceremony before the first instruction; a search that fails on ordinary words |
| AI practitioner | A repeatable method with evidence: prompts, evaluation, RAG, agents | To see the method and its branches before starting; proof that the content is careful | Text that looks machine-made or unfinished; a diagram too small to judge |
| Tech creator | Help from an idea to a published piece, over several sessions | Examples of the finished result; an easy return to unfinished work | A developer-only tone; losing their place |

A shared hypothesis: the first visit is a judgement of trust. A library of careful procedures must look careful.

### Which journey matters most to whom

All of this table is hypothesis, to be tested. Every journey applies to all three groups; the table names where a fault is likely to cost most.

| Journey | Developer | AI practitioner | Tech creator |
| --- | --- | --- | --- |
| 1. First discovery | Medium: arrives with a problem, may skip Home | High: judges method and care at first sight | High: needs to see that it is not only for developers |
| 2. Exploration | Low | High: compares methods for one goal | High: looks for ideas |
| 3. Search and filtering | High: types the problem in mixed Vietnamese and English | Medium: uses English terms | Medium |
| 4. Evaluating | Medium: checks prerequisites fast | High: wants to see branches and evidence first | High: wants to see the finished result |
| 5. Starting | High: under time pressure | Medium | Medium |
| 6. Following steps | High: jumps to code | High: copies prompts, compares output | High: works for long stretches |
| 7. Decision branches | High: branch depends on symptoms | High: branch depends on data | Medium |
| 8. Saving and resuming | Medium: often one sitting | Medium | High: several sessions for one piece |
| 9. Completing | Low: the fix is the reward | High: wants a record of the evaluation | Medium: goes on to publish |
| 10. Switching languages | Medium: shares with an English-speaking team | Medium | Low |
| 11. Returning | Low: returns with the next problem | Medium | High: follows a path |

## Journeys

### 1. First-time discovery

**Goal:** understand what Watlas is and find one thing worth opening.

**Observed.** Home states what a workflow is, that progress stays in the browser and that no account is needed.
Search is the first control. On a 390 px phone the header takes 149 px in three rows, the search button is at
484 px and the first workflow at 1,014 px, below the first screen
([home-390-light](../evidence/phase-19.1/home-390-light.webp)). At 1440 px the first workflow is at 766 px. The
page runs to 5,349 px on the phone, holds 790 words and contains no image or example of a workflow
([home-1440-light-full](../evidence/phase-19.1/home-1440-light-full.webp)).

**Friction.** Nothing on Home shows the thing that sets the product apart: steps, branches and a map. It is
described in one sentence, then followed by lists.

**Cognitive load.** Six ways in, one after another: search, domains, topics, featured workflows, paths,
collections. *Hypothesis:* a newcomer cannot tell a path from a collection before opening both.

**Accessibility.** The search field is Tab stop 11, or three keys with the skip link. The first workflow is stop 25.

**Opportunity.** Show one real workflow at a glance on Home, and cut the number of competing entrances.

### 2. Workflow exploration

**Goal:** browse without a precise query.

**Observed.** Explore lists 100 workflows, 30 per page, with counts for each domain. Browsing works without
JavaScript. The filter panel comes first: the first result is at 745 px on a phone and 633 px at 1440 px
([explore-1440-light](../evidence/phase-19.1/explore-1440-light.webp)). One page of results is 7,482 px long
on a phone. Domain pages offer no topic links.

**Friction.** Every row has the same form: domain, minutes, level, title, two lines of summary. The rows do not
show the number of steps, whether there are decisions, or the reader's own progress.

**Cognitive load.** Comparison depends on reading. *Hypothesis:* readers skim the titles and ignore the rest.

**Accessibility.** Each row is one link with a heading, which is good. The first row is Tab stop 19.

**Opportunity.** Give rows a scannable shape and one fact that tells workflows apart.

### 3. Search and filtering

**Goal:** go from a problem in one's own words to the right workflow.

**Observed: what works.** Search ignores missing accents ("go loi" equals "gỡ lỗi") and tolerates a typo
("promt" equals "prompt"). The address holds the query. Results, loading, failure and no results are all handled.

**Observed: what fails.** Queries that mix the two languages can return nothing.

| Query | Results | Note |
| --- | --- | --- |
| `sửa bug`, `fix bug` | 0 | The library has "Tái hiện và khoanh vùng lỗi phần mềm" |
| `bug` | 1 | The workflow above |
| `sửa lỗi` | 12 | First result is about form error messages |
| `gỡ lỗi` | 18 | The debugging collection, then the workflow above |
| `kiểm thử`, `đánh giá` | 70, 65 | Too many to scan; Home shows the first 10 |
| `họp`, `hop`, `hợp` | 33 each | Same list; the meeting workflow does come first |

In Explore, choosing a filter changes nothing until "Áp dụng bộ lọc" is pressed: the count stayed at 100 after
selecting a topic and fell to 6 after applying. The panel has six selects, one with 41 topics, and pushes the
apply button to 852 px on a phone
([explore-filters-390-light](../evidence/phase-19.1/explore-filters-390-light.webp)).

**Cognitive load.** Two search fields, on Home and Explore, behave differently: one finds collections and
guides, the other only workflows. The empty state asks for a "shorter keyword", which does not help "sửa bug".

**Accessibility.** After applying, focus stays on the button, and on a phone the results heading is on screen at
223 px. After removing a filter or retrying, focus moves to the results heading. The result count is a live region.

**Opportunity.** Add synonyms for common Vietnamese-English pairs. When every word cannot match, show partial
matches and say so. Give immediate feedback when a filter is chosen.

### 4. Evaluating usefulness

**Goal:** decide whether this workflow is worth the time.

**Observed: the title is broken.** On Windows many Vietnamese page titles show accents torn from their letters:
"phần mềm" appears as "phâ\`n mê\`m" ([workflow-1440-light](../evidence/phase-19.1/workflow-1440-light.webp)).
The type audit measures the cause and extent: 70 of 138 Vietnamese pages, 60 of 100 workflow titles. The reading
impact is specific:

- The stray accent leaves a gap, so one word looks like two. In Vietnamese, words are split into short
  syllables by spaces, so this gap competes with real word breaks.
- It hits the largest text on the page, at the moment of evaluation. The same title was correct in the list the
  reader came from, in smaller type.
- The text itself is intact, so copying and assistive technology should not be affected. The damage is visual.
- *Hypothesis:* a Vietnamese reader takes this as a sign that the site was not made by, or checked by, someone
  who reads the language. That undermines trust in the content below it.

**Observed: the facts are good.** Prerequisites and outputs sit side by side at 1440 px, before the workspace.
Time and level are above the title. The reader can preview every step without starting.

**Friction.** A step count and the presence of a decision are not in the overview. The author, review date and
sources are not shown there either. On a phone the map is behind a button, with labels drawn at about 7.5 px
([map-dialog-390-light](../evidence/phase-19.1/map-dialog-390-light.webp)). At 1440 px the 0.6 zoom gives
10.2 px step names and 8.7 px states for three of the four workflows checked.

**Opportunity.** Fix the title font first. Then let the overview answer "how long, how many steps, what do I get".

### 5. Starting

**Goal:** reach the first instruction.

**Observed.** From a workflow page, one click on "Bắt đầu workflow" starts it, but the button must be found first.

| At 390 px | Value |
| --- | --- |
| Top of the start button, all 100 workflows | 1,161 to 1,581 px, median 1,375 px |
| Words before it | 172 (180 and 193 in two other workflows; 131 in English) |
| With the jump link at 630 px | One tap to the workspace, one more to start |

At 1440 px the same button is at 816 px, near the bottom of a 900 px screen
([workflow-1440-light](../evidence/phase-19.1/workflow-1440-light.webp)).

**Friction.** The blue button at the top, "Đến hướng dẫn workflow", scrolls; a second blue button starts.
*Hypothesis:* readers expect the first primary button to start the work.

**Accessibility.** The jump link puts focus on the step heading and start is then one Tab away: good. Without it,
start is Tab stop 42 at 1440 px and 21 at 390 px. The desktop map holds every step twice, as eight nodes and
eight list buttons. A skip control is offered before it.

**Opportunity.** Let one primary action start the workflow and take the reader to step 1.

### 6. Following interactive instructions

**Goal:** do the step, and know when it is done.

**Observed.** After starting, focus is on the step heading, the bar stays in view, and the count, bar and step
kind agree. Code has a copy button. Expected output and warnings have their own blocks.

Steps are long. In the example, step 3 has 433 words, and its completion button is 2,106 px below the heading at
390 px and 1,489 px at 1440 px. Across all workflows, the first action of the first step (a choice or the
completion button) is 695 to 2,706 px below the heading on a phone, median 1,423 px. The checklist is always
last ([ws-step-1440-light-full](../evidence/phase-19.1/ws-step-1440-light-full.webp)).

**Friction.**

- The task and its background have the same weight, so there is no short version of a step.
- "Bước sau" sits just below the locked "Hoàn thành bước này". It opens a preview, where controls are disabled,
  and does not advance the work. *Hypothesis:* people will press it to continue.
- Pressing the locked button gives no new response. The reason is written above it.
- On desktop the map column is empty below its sticky part; the map area holds 1,032 px of content in 804 px,
  so its step list is cut and scrolls by itself.

**Cognitive load.** Nested boxes add up: a prompt inside a tinted note inside the workspace has three frames.

**Accessibility.** The locked button stays focusable and names its reason. Checkbox labels give a 44 px target.

**Opportunity.** Lead each step with the action and its checklist; let explanation follow or fold.

### 7. Decision branches

**Goal:** choose correctly, and recover from a wrong choice.

**Observed.** Each option names the step it leads to. Changing a choice asks first and states the exact loss:
"2 bước đã hoàn thành sau lựa chọn này sẽ bị xóa." The untaken branch is dashed and labelled in the map.
This is the strongest part of the product.

**Friction.** In English, a chosen option is marked with the Vietnamese words "✓ Đã chọn"
([ws-chosen-en-1440-light](../evidence/phase-19.1/ws-chosen-en-1440-light.webp)). The text is fixed in
`apps/web/src/components/workspace.css:72`. The buttons have an accessible name, so the leak is visual.
The explanation of the options is a list above the buttons, so each option is read twice.

**Cognitive load.** The label "Đang xem trước" appears while the reader edits an earlier choice. The word says
that nothing can change; the sentence below says that it can.

**Accessibility.** The selection is exposed as a pressed state and is still visible in forced colors.

**Opportunity.** Put each option's criteria inside the option. Separate "reading ahead" from "changing a choice".

### 8. Saving and resuming

**Goal:** stop now, continue later, lose nothing.

**Observed.** Home offers "Tiếp tục: …" and one click leads to the current step with focus on its heading. My
workflows shows progress and sorts by recent use
([saved-1440-light](../evidence/phase-19.1/saved-1440-light.webp)). When storage fails, a warning with a
retry button stays beside the work. Backup and import exist.

**Friction.** The dashboard says "3/5 bước" but not which step. Opening a started workflow from a list lands at
the top of the page; only the button's words change. Deleting progress asks first but cannot be undone, whereas
removing a saved item can.

**Cognitive load.** Saving a workflow and keeping progress are separate ideas with separate lists.
*Hypothesis:* readers assume that starting also saves.

**Accessibility.** After deletion, focus is on the section heading. Layout shift when returning was 0.036 or less.

**Opportunity.** Name the next step on the resume card. That needs a data decision, see the Phase 14 table below.

### 9. Completing

**Goal:** confirm the result and know what comes next.

**Observed.** The panel lists the outputs to check and the choices made, then offers the next workflow of the path
([ws-complete-1440-light](../evidence/phase-19.1/ws-complete-1440-light.webp)).

**Friction.** The end looks like any other step, with the same heading size and frame. Four links and a
"previous" button compete, and nothing can be taken away: the result lives in the reader's own files. *Hypothesis:* readers would
like a record of what they did.

**Accessibility.** Focus moves to the completion heading.

**Opportunity.** Give completion its own moment, with one clear next step.

### 10. Switching languages

**Goal:** read the same thing in the other language.

**Observed.** On a translated workflow the switch keeps the page and the progress. Interface text was checked on
twelve English addresses and every step of the 13 English workflows. Besides the CSS leak in journey 7, only the
error page is mainly Vietnamese, with one English sentence and link. The table shows real clicks, not the static links.

| From | English link leads to | What is lost |
| --- | --- | --- |
| `/?q=debug` | `/en/` | The query |
| `/vi/explore/?topic=debugging&q=bug` | `/en/explore/?topic=debugging` | The query only; filters are kept |
| A path or workflow without a translation | `/en/explore/` | The page, with no message |

Dropping the query is deliberate (`Theme.tsx`: a keyword belongs to its language), but nothing says so.

**Friction.** For an untranslated page the visible label is still "English"; only its accessible name says
"English library". The reader lands on 13 workflows, with nothing to say that Vietnamese has 100. An unknown
address under `/en/` shows a Vietnamese error page with one English line at the end and no language switch
([notfound-1440-light](../evidence/phase-19.1/notfound-1440-light.webp)).

**Accessibility.** The visible and accessible names differ, but the visible word is part of the accessible name.

**Opportunity.** Say that the search was cleared, and say before the click when a page has no translation.

### 11. Returning to discover another

**Goal:** find the next workflow without starting over.

**Observed.** There are four routes: next in path, related workflows, breadcrumbs and Explore. When the browser keeps
the page in memory, Back restores the results and the position. When it does not, Home search returns to the top
(900 to 0 px at both widths) and filtered Explore did so at 1440 px (359 to 0 px).

**Friction.** Lists do not mark workflows that are started or finished. In "Bộ sưu tập", paths and collections
share one card design. *Hypothesis:* returning readers reopen work they already did.

**Cognitive load.** Related workflows follow the workspace, a folded copy of the steps and the licence text.

**Accessibility.** Related workflows are a labelled section and can be reached from the completion panel.

**Opportunity.** Show progress in every list, and restore the scroll position in all cases.

## Accessibility checks

| Check | Result today |
| --- | --- |
| Text contrast, ten states, light and dark, 1440 px | No text below 4.5:1 (3:1 for large text). Diagram and images not judged separately |
| Horizontal overflow, 246 captured states, 320 to 1920 px | None |
| 200% text at 390 and 1280 px, and at 320 px | No page overflow. The small label in the previous/next buttons is cut |
| WCAG text spacing at 320 px | No page overflow. The same label is cut |
| Targets under 24 px high | Links in running text on workflow and path pages, 20 to 21 px. The standalone "Lọc workflow theo từ khóa này" is 19 px |
| Targets under 44 px, workflow page | 3 of 28 at 390 px; 6 of 48 at 1440 px |
| Layout shift | At most 0.018 in captured states, 0.036 on return |
| Reduced motion | Workspace after start: no running animation, with or without the preference |
| Forced colors, light and dark | Step, choice and progress remain visible. Map edges keep the site's blue |
| Focus after start, complete, choose, preview, delete, retry | On the relevant heading |
| Map dialog on a phone | Focus enters on "Đóng sơ đồ"; Escape returns it to the button |

Inline links have an exception in WCAG 2.5.8, so the 21 px links are a comfort problem, not a claimed failure.
Automated contrast cannot judge text over images or the diagram's scaled labels.

## Loading, empty and error states

| State | Observed |
| --- | --- |
| Workspace loading | The space is reserved and says "Đang chuẩn bị workflow…". It is otherwise blank ([loading-390-light](../evidence/phase-19.1/loading-390-light.webp)) |
| Scripts fail | A message with a reload link appears at the top. The 996 px blank workspace keeps saying "Đang chuẩn bị" and stays marked as busy; the static steps follow it |
| No JavaScript | Clear message, all steps readable, domains browsable. The theme select is still shown but cannot be used |
| Search fails | Message, retry, reload; browsing stays below ([search-error-390-light](../evidence/phase-19.1/search-error-390-light.webp)) |
| Filter data fails | Message and retry, filter kept |
| Progress data fails | Says that progress is safe, offers retry |
| Storage blocked | Warning and retry beside the step |
| No results | Text and domain links, but no suggestions ([search-empty-390-light](../evidence/phase-19.1/search-empty-390-light.webp)) |
| Nothing saved | Three empty sections, each with one line ([saved-empty-1440-light](../evidence/phase-19.1/saved-empty-1440-light.webp)) |

The wording is calm and specific, and worth keeping. The states have no visual form of their own.

## Responsive behaviour

| Width | Observed |
| --- | --- |
| 320 px | One column. Header 149 px, but 193 px in English on Home and workflow pages. The workflow title takes three lines |
| 390 px | Header 149 px in three rows; start button at 1,311 px |
| 768 px | Header 133 px in two rows. The map is still in a dialog, although the workspace is one wide column ([ws-step-768-light](../evidence/phase-19.1/ws-step-768-light.webp)) |
| 1440 px | One-row header, 77 px. Map and guide side by side |
| 1920 px | Same 1,120 px column and nearly the same positions as at 1440 px; the extra width is unused ([workflow-1920-light](../evidence/phase-19.1/workflow-1920-light.webp)) |

## Phase 14 open items today

| Item | Status | Verification |
| --- | --- | --- |
| "họp" also finds "hợp" | Open | 33 identical results for `họp`, `hop` and `hợp`; the best match is first |
| A completed step cannot be corrected | Open | Both checkboxes of a completed step are disabled |
| Dashboard does not name the current step | Open | Card shows "1/5 bước" only |
| `/vi/` returns 404 | Resolved on production | 308 to `/` (`apps/web/src/redirects.ts`); only the local server answers 404 |
| Declared fonts never load | Open, and now more serious | No font request and no `@font-face`; this leads to the broken titles |
| Back to results starts at the top | Partly open | Position is kept with the back/forward cache, lost without it |
| Topic links on domain pages | Open | No topic link on `/vi/explore/ai/` |
| Start far down on phones (partly fixed) | Still partly open | 1,311 px, median 1,375 px over all workflows |

The Phase 14 fixes that were exercised here still hold: search in the address, focus on the step,
skip control, completion panel, loss warning, storage warning, layout shift.

## Issues

Severity: P0 critical, P1 major, P2 inconsistency, P3 polish. Complexity: S, M, L. IDs are temporary.

| ID | Page or component | Category | Screenshot | Problem | User impact | Severity | Direction | Complexity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| U-01 | Page titles, Vietnamese, Windows | Readability | [workflow-1440-light](../evidence/phase-19.1/workflow-1440-light.webp) | Accents are detached from letters in 60 of 100 workflow titles | Words look split; likely loss of trust at first sight | P0 | A display font with full Vietnamese support, actually served | M |
| U-02 | Home and Explore search | Findability | [search-empty-390-light](../evidence/phase-19.1/search-empty-390-light.webp) (same empty state) | "sửa bug" and "fix bug" return nothing | Readers conclude that the content does not exist | P1 | Synonyms, partial matches, useful suggestions | M |
| U-03 | Workflow overview | Task flow | [workflow-390-light-full](../evidence/phase-19.1/workflow-390-light-full.webp) | Start is at a median of 1,375 px on phones; the first blue button only scrolls | Slow, uncertain start | P1 | One primary action that starts and goes to step 1 | M |
| U-04 | Step content | Cognitive load | [ws-step-1440-light-full](../evidence/phase-19.1/ws-step-1440-light-full.webp) | Action and checklist come last, in the first step a median of 1,423 px below the heading on phones | Long reading before acting; the task is hard to spot | P1 | Task first, explanation after or folded | L |
| U-05 | Home | Comprehension | [home-1440-light-full](../evidence/phase-19.1/home-1440-light-full.webp) | No view of a workflow; six competing entrances | What makes the product different stays invisible | P1 | Show a real workflow; fewer entrances | M |
| U-06 | Map | Legibility | [map-dialog-390-light](../evidence/phase-19.1/map-dialog-390-light.webp) | Labels at about 7.5 px on phones; 10.2 and 8.7 px on desktop | The signature element is hard to read | P1 | A form of the map made for small sizes; larger type | L |
| U-07 | Decision, English | Language | [ws-chosen-en-1440-light](../evidence/phase-19.1/ws-chosen-en-1440-light.webp) | "✓ Đã chọn" shown in the English interface | Looks unfinished; meaning lost to English readers | P1 | Take the text from the language files | S |
| U-08 | Step navigation | Task flow | [ws-step-1440-light-full](../evidence/phase-19.1/ws-step-1440-light-full.webp) | "Bước sau" previews and does not advance; it follows the locked button | Readers may land in a disabled preview | P2 | Distinct wording and weight for browsing | S |
| U-09 | Changing a choice | Comprehension | [ws-chosen-en-1440-light](../evidence/phase-19.1/ws-chosen-en-1440-light.webp) | Labelled "Preview" while it can be edited | Contradictory message about risk | P2 | A separate label for changing a choice | S |
| U-10 | Explore filters | Feedback | [explore-filters-390-light](../evidence/phase-19.1/explore-filters-390-light.webp) | A chosen filter has no effect until applied, 852 px down on phones | Filter seems broken; extra steps | P2 | Show the expected count, or apply at once | M |
| U-11 | Result lists | Scanning | [explore-1440-light](../evidence/phase-19.1/explore-1440-light.webp) | Identical rows; no step count and no progress | Slow comparison; repeated visits | P2 | One distinguishing fact and a progress mark | M |
| U-12 | Language switch | Continuity | [explore-filters-1440-light](../evidence/phase-19.1/explore-filters-1440-light.webp) | The query is dropped, and an untranslated page leads to the library, both without notice; filters are kept | Reader disoriented | P2 | Announce a missing translation and the cleared query | S |
| U-13 | Error page | Language | [notfound-1440-light](../evidence/phase-19.1/notfound-1440-light.webp) | Under `/en/` too, title and links are Vietnamese; English is one line at the end | English readers must search for the way out | P2 | Give both languages equal weight | S |
| U-14 | Workspace, scripts fail | Error state | [loading-1440-light](../evidence/phase-19.1/loading-1440-light.webp) (looks the same) | Endless "preparing" in a 996 px blank box | Reader waits, or misses the steps below | P2 | Replace the box with the message | S |
| U-15 | Desktop map and list | Keyboard | [workflow-1440-light](../evidence/phase-19.1/workflow-1440-light.webp) | Each step is two Tab stops; start is stop 42 without the skip control | Long keyboard path | P2 | One Tab stop for the map, arrow keys inside | M |
| U-16 | My workflows | Orientation | [saved-1440-light](../evidence/phase-19.1/saved-1440-light.webp) | Progress is a count; the current step has no name | Reader must reopen to remember | P2 | Name the next step; needs a data decision | M |
| U-17 | Completed step | Recovery | None | A completed checklist cannot be corrected | A mistake costs a full reset | P2 | Product decision and a new core transition | L |
| U-18 | Completion | Motivation | [ws-complete-1440-light](../evidence/phase-19.1/ws-complete-1440-light.webp) | Looks like another step; up to four links follow | Weak ending, unclear next step | P2 | A distinct ending with one main link | S |
| U-19 | Search results, Back | Continuity | [search-1440-light](../evidence/phase-19.1/search-1440-light.webp) | Position is lost when the page is not cached | Reader scrolls again | P2 | Restore the position after results load | S |
| U-20 | Header, phones | Space | [home-390-light](../evidence/phase-19.1/home-390-light.webp) | 149 px in three rows; 193 px in English at 320 px | Content starts late on every page | P2 | A compact header | M |
| U-21 | Wide screens | Layout | [workflow-1920-light](../evidence/phase-19.1/workflow-1920-light.webp) | The column stays at 1,120 px while map labels are small | Unused space where the map needs it | P3 | Let the workspace grow | M |
| U-22 | Inline and small links | Touch | [path-390-light](../evidence/phase-19.1/path-390-light.webp) | Links 19 to 21 px high | Easier to miss on touch | P3 | More line height or padding | S |
| U-23 | Previous/next buttons | Large text | [ws-complete-390-light](../evidence/phase-19.1/ws-complete-390-light.webp) | The step name is cut with an ellipsis | Destination unclear | P3 | Let it wrap | S |

## What to keep

- Exact, honest warnings about losing progress, and focus that follows every action.
- Previewing every step before starting, and full content without JavaScript.
- Prerequisites and outputs before the workspace; the checklist of outputs at the end.
- Search that forgives missing accents and typos, and shareable search addresses.
- Contrast, reflow, layout stability and forced-colors support. A redesign must not lose them.

## Questions for research with people

1. Do readers know what the first blue button will do, and do they press "Bước sau" to continue?
2. Can a newcomer explain the difference between a workflow, a path and a collection?
3. Do readers use the map to decide, to navigate, or not at all?
4. Which words do Vietnamese developers type for the ten most common tasks?
5. Do readers read a whole step, or go straight to the code and the checklist?
