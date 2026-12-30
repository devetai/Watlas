# Component board: Phase 19.3

Every shared part, light and dark beside each other: `app.html#/vi/board` or `#/en/board`. The held states on the board are made from
the real rules at run time, so the board cannot show something the parts do not do.

Code: `src/ui.tsx`, `src/drawings.tsx`, `src/shell.tsx`, `src/pages/search.tsx`. Values: `src/styles/tokens.css`. Behavior:
[INTERACTION_SPEC](INTERACTION_SPEC.md).

## Rules for all parts

- **Color**: `--ai`, `--development`, `--content-creation` mean a field. `--ink` means an action. `--here` means "you are here".
  `--error` always comes with a sign and words. Nothing else has a color.
- **Form**: grounds 28 px (`--r-l`), panels 20 (`--r-m`), rows and small parts 10 (`--r-s`), actions fully round (`--round`).
- **Type**: Newsreader for titles, names and reading; Be Vietnam Pro for controls and facts; Plex Mono for code and keys.
- **Boxes**: a part has a ground only when it holds something apart: a step, code, a message. Lists, facts and the map stay open.
- **Focus**: 2.5 px line in `--ink`, 3 px away, for every part. **Smallest target**: 24 px, main controls 44 px.
- **Forced colors**: grounds become borders, states keep shape, fill and words.

States below: D default, H hover, F keyboard focus, P pressed, S selected, L locked or disabled, B busy, E error, C empty.

## Actions

| Part | Anatomy and size | States | Semantics and keys | Used | Replaces |
| --- | --- | --- | --- | --- | --- |
| `Button` main | Words, one icon at an end; 44 px high, 24 px side space; ink ground | D H F P L B | `button`; L is `aria-disabled` with a reason, B is `aria-busy` | One per view | `.button.primary` |
| `Button` plain | Same with a 1.5 px line in `--edge` | D H F P L | same | Beside the main one | `.button` |
| `Button` text | Icon and underlined words, no side space | D H F P | same | Reset, copy, clear | `.button.quiet` |
| `ButtonLink` | Looks of `Button` | D H F P | `a`; leads to a page | "Mở workflow" | `a.button` |
| `IconButton` | 44 by 44 px, 20 px icon, name as tooltip | D H F S L | `button` with `aria-label`; S is `aria-pressed` | Close, save, theme | text buttons |
| `Bookmark` | `IconButton`, or with words on the detail page | D S | `aria-pressed`, name "Lưu: title" | Lists, detail | `Bookmark.tsx` |
| Text link | Underline 1 px in `--edge` (3:1), full ink on hover; titles in lists show it only on hover | D H F | `a` | Text, lists | same |
| `Tooltip` | Small ink ground, 13 px | – | `aria-hidden`: it only repeats the name | Inside `IconButton` | `title` attribute |

Icons alone are allowed for search, theme, menu, close and save. All others stand beside words.

## Fields and filters

| Part | Anatomy and size | States | Semantics and keys | Used | Replaces |
| --- | --- | --- | --- | --- | --- |
| `SearchField` | Label, input in serif 20 px, action at the end; round, 1.5 px ink line | D F filled | `label` and `input type=search`; the focus line goes around the whole field | Home, Explore | `.search-row` |
| `Field` | Label, input 44 px, hint, error | D H F L E | hint and error by `aria-describedby`, E is `aria-invalid` | On the board only, not shipped | none |
| `Select` | Label beside a native select, value in serif italics | D H F S | native; opens as the system does | Explore | selects of `Explore.tsx` |
| `Chip` | Name of an active filter and a cross, 36 px | D H F | `button`; its name says "Bỏ lọc: ..." | Explore | `.applied-filters` |
| `Switch` | Two to four words in one round bar, 36 px each | D H F S | `role=group`, `aria-pressed`; not tabs, because the content is the same in another view | List or topics, guide or map, theme on phones | none |
| `Options` | The same as a list with a tick, 44 px rows | D H F S | same | In a dropdown | none |
| `Dropdown` | Button and panel, 20 px corners; the only part with a shadow, because it lies over text | open, closed | `aria-expanded`, `aria-controls`; Escape closes and returns | Theme | theme `select` |
| `Check` | 22 px box, name in serif, note in 14 px; row at least 44 px, whole row can be pressed | D H F S L E | `input type=checkbox` in a `label`; the group is a `fieldset` | Checklist, checkpoint | checklist of `Workspace.tsx` |
| `Choice` | As `Check` with a diamond, the sign of a decision | D H F S L | `input type=radio` in a `fieldset` with `legend` | On the board; ready for forms | none |

A missing required item gets a thick line in `--error` and its note in words. The mark of a `Check` is a tick, never a cross.

## Navigation

| Part | Anatomy | States | Semantics | Replaces |
| --- | --- | --- | --- | --- |
| Header | Dark band, page lies on it with 28 px corners | current page underlined | `header`, `nav` with a name, `aria-current` | `Shell.astro` header |
| Search button | Icon, word, key; icon only below 1200 px | D H F | `button`, `aria-haspopup=dialog`, `aria-keyshortcuts` | link to `#tim-kiem` |
| Phone menu | Panel in the header: large names, fields, resume, theme | open, closed | button with `aria-expanded`; `nav`, no `role=menu` | wrapped links |
| `Crumbs` | Links with a slash | D H F | `nav` and `ol` | library link and "Vị trí trang" |
| Footer | Small text in two or three columns; no guides where the page lists them | – | `footer` | new |
| `Search` | Field, groups, results, line with count | D S C B E | `combobox` and `listbox`, options are links | `GlobalSearch.tsx` away from Home |

## Lists and drawings

| Part | Anatomy | Rule | Replaces |
| --- | --- | --- | --- |
| `Entry` | Title 18 px serif, optional summary, figure, facts, save | No box and no ground. `lead` makes one item larger; use it once in a view | cards of `DiscoveryList.tsx` |
| `Facts` | Field, steps, time, level | Only facts that help to choose. No badges | `Metadata.astro` |
| `Sign` | ≈ `{ }` ¶ in the color of the field | Name beside it, or the section names it | none |
| `Figure` | The real graph, 11 px a step | Longer means more steps; opens where one must choose; `aria-hidden`, the facts say it in words | none |
| `Chain` | Workflows of a path end to end | Each in the color of its field | numbered list, which stays |
| `Cover` | A cut around the choice of two to four workflows of the collection | Real lines; shading carries no data; colors of the fields | cards of `CollectionList.astro` |
| `StepSign` | Circle, square, diamond, triangle, ring | Shape is the kind of step, see below | React Flow nodes |
| `Progress` | One piece a step, words beside it; done is filled, the rest is an outline | Dashed while the length depends on a choice | `progress` element |

Kinds of step: start is a circle, action a square, decision a diamond, checkpoint a triangle, end a ring with a dot.

| State of a step | Sign | Line | Words |
| --- | --- | --- | --- |
| To do | Hollow | 1.5 px | none |
| You are here | Red, with a ring | – | "bạn đang ở đây" |
| Done | Filled in the field color | 6 px | "đã xong" |
| Not taken | Dashed, grey | Dashed, grey | "không đi" |

## Content of a step

`Prose` renders every content block of today (`Content.tsx`): headings, paragraphs, lists, links, code, and the four named blocks.

| Part | Look | Semantics |
| --- | --- | --- |
| Text | Serif 19 px, line 1.6; headings in italics; large numbers in ordered lists | `h3`, `h4` under the step title |
| Inline code | Mono on `--tint` | `code` |
| `Code` | Quiet ground, name of the language, "Sao chép" | `figure`; a wide block can be scrolled with the keyboard, a narrow one is no tab stop |
| Prompt | Line instead of ground, sans text that wraps | same; it is read, so it does not scroll |
| Expected output | Quiet ground, title at the left from 480 px | `role=note` |
| Warning | Ink line and sign | `role=note` |
| Tip | No ground, italics | `role=note` |

Copy says "Đã sao chép" in the button and in a status message. When the browser refuses, the text is selected and a line says what to do.

## Messages

| Part | When | Leaves | Semantics |
| --- | --- | --- | --- |
| `Notice` info, success, warning, error | Beside the work it concerns | When the cause is gone | in a mounted `role=status` region; error is `role=alert` |
| `toast()` | Something has just happened | 6 s; with "Hoàn tác" when used or closed | one mounted `role=status` region |
| `ConfirmDialog` | Something would be lost | On an answer | `role=alertdialog`, focus on the safe answer |
| `Dialog` | Search, map on narrow screens | Escape, press outside | native `dialog` with a name |
| `Empty` | A list has nothing | – | heading or paragraph, one way on |
| `Loading` | Data is on its way | – | `aria-busy`, words first; lines are hidden from screen readers |

## CSS for the build phase

Tokens: `light-dark()` holds both themes in one value, as the site does now. New are the field colors, `--here`, `--error`, the band
colors and four corner sizes. This CSS replaces `primitives.css`, `site.css` and the component files; it cannot be added to them.

`css-split.mjs` opens every page type in all its states at three widths, keeps the rules that find something and packs them into the
files below. Minified, gzip, 29 December 2026. Limits: 8,192 bytes a page, 28,672 for all files
(ADR-022).

| File | Holds | Bytes |
| --- | --- | ---: |
| `core.css` | 5 font faces (138), tokens, base, header, buttons, icons, facts: rules that the workflow page and at least three others need | 3,773 |
| one file for each page type | The rest that this page needs. A rule needed by two or three pages is in each of their files | see below |
| `later.css` | What exists only after a press: search, dialogs, questions, toasts, theme and phone menu, large map. Comes with their script when the page is idle | 2,446 |

| Page type | Own file | With `core.css` | Left of 8,192 |
| --- | ---: | ---: | ---: |
| Home | 3,213 | 7,005 | 1,206 |
| Explore and fields | 3,321 | 7,106 | 1,098 |
| Collections | 2,680 | 6,465 | 1,739 |
| Guides | 1,323 | 5,117 | 3,096 |
| Workflow with map and workspace | 4,263 | 8,048 | **144** |
| My workflows | 1,624 | 5,406 | 2,795 |
| About, not found | 945 | 4,718 | 3,474 |

**What fits.** Every page type fits its limit with fonts. On the workflow page this holds only when all of these come true:

- the map of React Flow and its CSS go (a change of ADR-006);
- each font face is cut to one file with Latin and Vietnamese letters. With today's ten split files the rules cost 325 bytes, 187 more;
- `later.css` really loads later. Search, menus and dialogs must wait for it, or they open without form for a moment.
  The large map opens only after a press and has no address in production, `?view=map` is for the mockup only.
  The page is always drawn first with `core.css` and its own file. An address with `?search=` or `?map=open` opens its dialog
  only when `later.css` has arrived; a dialog over the page moves nothing. Such a visit loads 8,899 to 10,482 bytes in all, 8,048 or less of it at first.

144 bytes are no reserve. Rules for pages without JavaScript and for the message about a failed script are not in the mockup and are not
counted. Expect to cut the workflow page again, never to raise its limit.

**The total.** All files together are **23,673 bytes**. The old total of 12,288 could not hold this design: even one single file with every
rule is 15,876. No reader downloads the sum: a visit costs `core.css`, one page file and later 2,446 bytes. The owner decided on 29 December
2026: **8 KiB a page stays, the total becomes 28 KiB**, when the conditions of [ADR-022](../../../decisions/ADR-022-css-budget.md) are met: the built
site is measured, every repetition has a reason, unused rules are gone, and each page loads only its own file and the shared one.

**Rules for the build.** A part used by one page stays in the file of that page. No new rule in `core.css` without a page count.
`node docs/design/mockups/css-split.mjs --dead` lists what nobody uses; today that is nothing. `Field` and `Choice` stand on the board
only and are not counted.

## Open

- `Choice` is not used by the workspace, which takes buttons for a branch as the site does: one press decides.
- The select arrow is the one of the browser.
- Not tested with a screen reader, on a phone, in Safari or in Firefox.
