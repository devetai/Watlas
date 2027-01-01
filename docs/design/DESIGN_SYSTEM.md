# Design system 2.0

The approved look lives in the [mockup](mockups/docs/HIGH_FIDELITY_DESIGN.md); this page says how it is built in `packages/design-system/src`.
Rules for changes: [AGENTS](../../packages/design-system/AGENTS.md). How to use the package: [README](../../packages/design-system/README.md).
How pages move over: [migration](DESIGN_SYSTEM_MIGRATION.md). The parts themselves are shown in the showcase, not listed here.

## Tokens

`src/tokens/tokens.ts` is the only place for a color, size, shadow or duration. `pnpm design:tokens` writes the CSS files beside it; a test
fails when they are out of date.

| Layer | Example | Who uses it |
| --- | --- | --- |
| 1 Raw values | `petrol875: #10232c`, `green700` | Only `tokens.ts`. The names never reach the browser |
| 2 Meaning | `--ink`, `--surface`, `--read`, `--s5` | Every part and page. `tokens.css`, on every page |
| 3 One part | `--band-over`, `--panel-shadow` | The part that imports `band.css`, `panel.css` or `toast.css`; nobody else pays for them |

Names are short because each page may carry 10 KiB of CSS. A color has a light and a dark value in one `light-dark()`, so `data-theme` on any
element switches everything inside it. In forced colors every color becomes a color of the system.

### Color

| Name in the brief | Token | Use |
| --- | --- | --- |
| Background | `--ground` | The page itself |
| Elevated surface | `--surface` | The sheet, panels, fields to type in |
| Subtle surface | `--tint` | Hover, quiet blocks, locked actions |
| Primary text | `--ink` | Text. Also actions and focus |
| Secondary text | `--muted` | Facts, help, descriptions |
| Divider | `--rule` | Lines between entries. Decoration: it need not be seen to understand |
| Border | `--edge` | Edges of controls, lines under links: 3:1 |
| Brand accent | `--ai`, `--development`, `--content-creation` | The three fields. There is no accent beside them |
| Text on accent | `--on-field` | On a filled field |
| Interactive, its hover, its text | `--act`, `--act-over`, `--on-act` | The main action is ink, not a color |
| Focus | `--focus` | Outline, 2.5 px, 3 px away. A dark part sets it anew for what it contains |
| Current position | `--here` | Where the reader is, on the map and the progress line. Nothing else is red |
| Error | `--error` | An error, always with words or a sign |
| Inverse surface | `--band`, `--on-band` | The header |
| Overlay | `--veil` | Behind a dialog |

`--route` is the color of the field an element belongs to. `data-field="ai"` sets it for everything inside; without a field it is ink.

The design has no colors for these states, on purpose. Do not add them:

- **Success**: ink and a tick, in words where it matters.
- **Warning**: an ink outline of 1.5 px, a sign and words.
- **Disabled**: `--tint` ground, `--muted` text, `--edge` line. The text stays readable, because it says what is locked.
- **States of the map**: the shape and dash of the line, with `--route`, `--muted` and `--here`.

`tests/tokens.test.ts` measures every pair that is used, in both themes: 4.5:1 for text, 3:1 for signs and edges.

### Type

Newsreader for titles and reading, Be Vietnam Pro for the interface, IBM Plex Mono for code. Weights are 400, 500 and 600; mono only 400.

| Token | Size | Line | Role |
| --- | --- | --- | --- |
| `--display` | 42 to 76 px | 1.08 | The sentence on Home; spacing -.025em |
| `--title` | 30 to 40 px | 1.15 | `h1`, title of a step; -.012em |
| `--head` | 24 to 30 px | 1.2 | `h2`; -.012em |
| `--sub` | 22 px | 1.3 | `h3` |
| `--read` | 19 px | 1.55 to 1.65 | Lead and long text |
| `--entry` | 18 px | 1.35 | `h4`, name of a workflow in a list |
| `--ui` | 16 px | 1.6 | Interface |
| `--note` | 15 px | 1.5 | Descriptions, navigation |
| `--small` | 14 px | 1.45 | Facts |
| `--tiny` | 13 px, on a computer 12.2 | 1.4 | Labels on the map, keys. Nothing is smaller, but the reader can make the map smaller |

### Space, form, layers

| Tokens | Values |
| --- | --- |
| `--s1` to `--s8` | 4, 8, 12, 16, 24, 32, 48, 64 px |
| `--edge-x`, `--gap`, `--page` | Page margin 20 to 64 px, gap between columns 16 to 32 px, width at most 1408 px |
| `--r-l`, `--r-m`, `--r-s`, `--round` | Grounds 28, panels 20, small parts 10 px; actions fully round |
| Lines | 1 px separates, 1.5 px is a control, 2.5 px is chosen or focused |
| Shadow | One, under an open panel. Everything else lies flat |

These cannot be custom properties, or would only cost bytes. CSS writes the number, `scale` in `tokens.ts` lists it and
`tests/tokens-use.test.ts` compares:

| `scale` | Values |
| --- | --- |
| `breakpoint` | 22.5, 26, 30, 40, 48, 60, 64, 75, 80 rem. A `max-width` query ends .01rem below |
| `layer` | 1 raised, 4 dock, 5 tooltip, 6 panel, 8 toast, 9 skip link |
| `weight` | 400, 500, 600 |

`lineHeight`, `letterSpacing` and `border` are listed there too, but no test compares them: the parts keep a few values of the mockup between
the steps.

### Add or change a token

1. Look for a token with the same **meaning**. An equal value is no reason to use it.
2. Add the raw value, if it is new, then a name by meaning, light and dark. Only one part needs it: put it in `component`.
3. Run `pnpm design:tokens`. The size test may fail: `tokens.css` may not grow beyond the mockup's 893 bytes without a reason.
4. Add each new pair of text and ground to `tests/tokens.test.ts`.
5. A new color is a change of the design: the owner approves it first.

## Foundations

| File | Holds |
| --- | --- |
| `base.css` | Reset, titles, links, focus, reduced motion, `.lead`, `.muted`, `.said`, `.skip` |
| `layout.css` | `.wrap`, `.grid`, `.sheet`, space between sections |
| `section-head.css` | `.section-head`: a title with the link to all of its kind |
| `fonts.css` | Our faces and the fitted ones of the computer. See below |

`.grid` has one column and twelve from 60rem. A child names its columns only inside `@media (min-width: 60rem)`.

### Fonts

Five faces, each as a Latin and a Vietnamese file: Newsreader upright and italic (weights 400 to 600), Be Vietnam Pro 400 and 600, IBM Plex Mono 400.
Together 150,948 bytes, before cutting 243,048. An English page without Vietnamese letters loads 5 files and 110,060 bytes at most.

- `scripts/design/cut-fonts.mjs` writes the files; the tool it needs is not a dependency. `packages/design-system/fonts/letters.ts` lists what the files hold, and
  `tests/fonts.test.ts` fails when content or interface use another letter.
- IBM Plex Mono is unchanged: its license reserves the name "Plex" for unmodified files. The other two have no reserved name.
- Each license stands beside the files. A page that ships fonts must also name them in the third-party notices.
- **Room:** about 520,000 bytes are left in the limit for the whole artifact ([ADR-027](../decisions/ADR-027-play-and-room.md)).
- **Pointers, selection and answers to the hand** stand in `foundations/play.css`; a part uses `var(--press)`, `var(--closed)` and never a picture of its own.

No page preloads a font: Chrome then shows nothing until the font is there, and on a slow phone the first text came after 3.6 instead of 1.4 seconds
(Phase 19.9). Until our fonts arrive the reader sees Cambria or Times New Roman,
and Segoe UI or Arial, fitted in width and baseline. The values were measured in Chrome on Windows with 60,000 letters of our content in each
language, against the split files. Cutting changes no widths, so the values hold. On Android no fitted face exists, so text may move once there.

## Themes

`src/theme/theme.ts` has no storage key of its own: the app passes in `watlas:theme`, which belongs to the saved data of the site.

- `themeScript(key)` goes inline into the head before the first style. It sets `data-theme` for light and dark, so nothing flashes.
- `createThemeStore(key)` fits `useSyncExternalStore(store.subscribe, store.get, store.getServer)`. The server value is "system", so
  hydration matches. Create it once for a page: all controls then agree, and a choice in another tab arrives.
- Stored words and attribute are those of version 1, so a reader keeps the choice on both kinds of page.
- With blocked storage `set` returns false and the choice holds for this page.

## Sizes on a computer and on a phone

The owner asked for smaller parts than in the mockup (30 December 2026). On a screen from 60rem with a mouse and without a touch screen one rule in `tokens.css` sets the root to 93.75% of
what the reader has chosen and `--control` to 2.5rem: text of the interface is 15 px, a button 37.5 px high. With a finger, and on every narrow screen, it
is 16 and 44 px, because iPhones enlarge a page when a field has smaller text. The largest titles and the space between sections are smaller everywhere.
Never write a height of a control as a number: use `--control`.

## Different from the mockup

Asked for by the owner: the sizes above; SearchField (label above, sign at the start, upright text, one line that grows strong in use); Select (upright text and
a list like that of Dropdown, in browsers that know `appearance: base-select`; others show the list of the system). Before these changes 45 parts and
states had been equal to the mockup in 132 comparisons.

## Motion

Color and lines change in `--fast` (140 ms). Movement takes `--calm` (240 ms) at most; only the route of an entry is walked for `--walk` (700 ms) ([ADR-027](../decisions/ADR-027-play-and-room.md)).

| Act | Answer |
| --- | --- |
| Hover | Ground, border or underline changes |
| Press | A control moves 1 px, a sign gets smaller for a moment |
| A dialog or a message comes | It rises 12 px. It is never faded in, so it can be read at once |
| Progress | The piece of the bar takes its color |

Text, focus and content change at once. Nothing repeats or moves without an act of the reader. With reduced motion nothing moves; one rule in `base.css` does it for all parts.

## Patterns

A pattern is the grid and rhythm of one kind of page. It holds no decoration and uses `.wrap`, `.grid` and `.sheet`. A page loads one.
Columns inside a part belong to the part: the rows of My workflows, the numbered path, the covers of a group.

| File | Pages | Columns from 60rem |
| --- | --- | --- |
| `editorial.css` | Home, About | Action 1 to 8, sentence 9 to 12; name 1 to 4, content 5 to 12 |
| `discovery.css` | Explore, fields | Title 1 to 6, search 7 to 12; then fields, tools and results in full width |
| `collection.css` | Collections | Title 1 to 7, cover 8 to 12; purpose 1 to 4, order 5 to 12 |
| `reading.css` | Guides | Contents 1 to 3 stays in view, text 4 to 10, at most 41rem |
| `detail.css` | One workflow | Main 1 to 7, what it needs 9 to 12 |
| `workspace.css` | Working on it | Step and action from 48rem; map, step, action from 75rem |
| `desk.css` | My workflows | Two lists 1 to 7 and 9 to 12; data 5 to 10 |

## Version 1

Gone since Phase 19.9. Its tokens stand as `tokens-v1.css` in the archived [map prototype](diagram-prototype/), which still needs them.
