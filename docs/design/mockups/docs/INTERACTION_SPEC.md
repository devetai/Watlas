# Interaction specification: Phase 19.3

How the mockup behaves, and how the site should behave when it is built. Try it: `app.html#/vi/`. The rules come from
[MOTION_DIRECTION](../../art-direction/MOTION_DIRECTION.md) and [FEATURE_PRESERVATION](../../redesign/FEATURE_PRESERVATION.md);
the parts are in [COMPONENT_DESIGN_BOARD](COMPONENT_DESIGN_BOARD.md), widths in [RESPONSIVE_DESIGN](RESPONSIVE_DESIGN.md).

## Principles

1. The page says where you are, what to do next, and what was saved. Nothing else asks for attention.
2. Text and focus change at once. A drawing may follow, up to 240 ms.
3. Nothing is lost without a question. What can be undone is not asked, it is undone.
4. A locked action can be reached and says what is missing.
5. Everything works with a keyboard, without color and without motion.

## Navigation

| Part | Behavior |
| --- | --- |
| Header | 64 px high, 60 px on phones. It scrolls away; the page needs the room. Tab order is left to right: name, Explore, Collections, Guides, About, search, My workflows, language, theme |
| Current page | `aria-current="page"` and a line under the word. A page below it (one collection, one field) is `aria-current="location"` |
| My workflows | Stands at the right, with search and language, because it belongs to the reader and not to the library |
| Skip link | First in the tab order, moves focus to `main` |
| Page change | A new page starts at the top. The mockup sets `document.title` from the `h1` and drops focus left in the header, as a page load does |
| Phone menu | Below 1024 px. The button opens a panel in the header that pushes the page down. It is no dialog and traps nothing. Escape or a second press closes it and focus stays on the button; following a link closes it |
| Order in the menu | Explore with its three fields, Collections, Guides, My workflows with the unfinished workflow, About, then theme. Language and search stay in the bar |
| Footer | New: where data is kept, the license, and the guides on pages that do not list them. The site has no footer today |

## Hover, focus, press, selection

| State | Rule |
| --- | --- |
| Hover | Ground, line or underline changes in 140 ms. Nothing moves, grows or gets a shadow. On touch screens tooltips stay closed |
| Focus | `:focus-visible`: 2.5 px ink line, 3 px away, at once. On the dark header it is white. A search field shows it around the whole field |
| Press | 1 px down, at once |
| Selected | Filled with ink (switch), a tick (list, checklist), a filled diamond (choice), a filled sign (saved). Never color alone |
| Here | Red, on the map and the progress line only. Words say the same |
| Locked | Quiet ground, `aria-disabled="true"`, still in the tab order, no hover. The reason stands beside it and is connected with `aria-describedby` |
| Tooltip | Only repeats the name of a button without words. Opens on hover and keyboard focus where a pointer that hovers exists; the pointer may rest on it, Escape hides it |

## Search

Opens with the button in the header, `/` and `Ctrl K` or `Cmd K`. `/` does nothing while someone types or a dialog is open.

| Moment | What happens |
| --- | --- |
| Opens | Focus is in the field. Without a query it lists unfinished work, newest first, up to three, then the three fields. Both are real data |
| Typing | Results after every letter, from the real index. Vietnamese without accents works: `kiem thu` finds "kiểm thử" |
| Vietnamese input | While letters are composed (`isComposing`, key code 229) Enter and the arrows belong to the input method |
| Results | Grouped by workflow, collection and guide with a count each. Ten at first; up to three places are kept for collections and guides. "Xem cả 70 kết quả" shows the rest in place |
| Selection | The first result is selected. Arrows go round, Home and End jump, the pointer selects too. Enter opens. Results are links, so Ctrl click opens a tab |
| Spoken | The count is a status message. The field is a `combobox` with a `listbox`; `aria-activedescendant` names the selected result and focus never leaves the field |
| Nothing found | Says so, gives a tip, offers the fields |
| Loading, failed | Words first. After a failure: try again, reload the page, or go on with the fields |
| Closes | Escape, the close button, a press outside, or Back. Focus returns to where it was |
| History | It is open exactly while the address holds `search`. Opening adds one entry, so Back closes it, also on a phone, and never changes the page underneath. Closing by hand takes that entry away again |
| A result is followed | The entry keeps the query as `?search=`, then the page opens. Back returns to the same list, Back once more to the page below it |

**How the site keeps `/?q=`.** Home stays the page of a search: its field writes `/?q=`, which can be shared, reloaded and gone
back to, as today. The overlay is the short way from any page. It must not use `q`, because on Explore `q` is a filter, so it uses
`search`, empty until a result is followed. "Lọc workflow theo từ khóa này" leads to `/vi/explore/?q=`. The header link of
today, which jumps to the field on Home, stays in the HTML as the address of the button for pages without JavaScript.

Demo: `#/vi/?search=kiem%20thu`, `&demo=loading`, `&demo=error`, `&demo=empty`.

## Dialogs, panels, messages

- **Dialogs** are native `<dialog>` opened with `showModal()`: focus stays inside, Escape and a press outside close, focus returns.
  Used for search, the map on narrow screens and questions. Never for messages.
- **Questions** replace `window.confirm`. The title names what is lost, the button names the act ("Xóa tiến độ", never "OK"),
  focus starts on the safe answer. Used for reset, restart, changing a branch that has later progress, using or replacing a saved
  copy, deleting progress and importing data.
- **Undo instead of a question** where nothing is lost for good: removing a bookmark.
- **Toasts** say what has just happened, one at a time, bottom left. Without an action they leave after 6 s. With "Hoàn tác" they
  stay until used, closed, replaced or the page changes, so no one races a clock. The region is always in the page.
- **Notices** stand beside the work they concern and stay: unsaved progress, a newer copy from another tab, a failed load.
- **Dropdowns** (theme) close with Escape, a press outside, or when focus leaves.
- **Filters on phones** open in place, above the results.

## Workflow

| Action | Result |
| --- | --- |
| Start | First step opens, focus on its title. Progress is saved in this browser |
| Tick an item | At once. The line under the button counts what is left |
| Press the locked button | Nothing is completed. Missing items are marked with a thick outline and words, and the reason is spoken |
| Complete a step | Next step opens, focus on its title, scroll only if the title is out of view. The map marks the new place |
| Choose a branch | The next step opens. The way not taken becomes a dashed line |
| Change an earlier choice | Asks only when later progress would go, and says how many steps |
| Open another step on the map | A preview: progress does not change, a line says so and leads back |
| Checkpoint | Needs its required items and "Đã kiểm tra kết quả theo hướng dẫn" |
| Finish | What you should have now, your choices, the next workflow of the path. No party |
| Return | The unfinished step opens and says how many steps were done |
| Saving fails | A notice stays beside the work with "Thử lưu lại". Work goes on |
| Another tab saved | The newer copy is shown, or both are offered when this tab has unsaved work |

The step on screen, the large map and the map over a small screen are in the address (`step`, `view`, `map`). Sharing and the language switch
keep the first two.

**History in the workspace.** Every step the reader picks, on the map, with Previous and Next or with J and K, is one entry: Back returns to the
step before, with focus on its title. Starting, ticking, choosing and completing add no entry; they change the present one. Back therefore never
undoes work, and an entry without `step` shows the current step as it is now. The map on a phone is an entry as well: Back closes it, and a step
picked there takes its place.

## Language and theme

- **Language** is a link to the same page. Filters, step and view go with it; keyword (`q`), page number and `search` do not,
  because they belong to one language. A page without a translation leads to the library, and the link is named "English library".
  Progress has no language: the workflow goes on in the other language at the same step.
- **Theme**: system, light or dark, as today, saved under `watlas:theme`. A menu on wide screens, three buttons in the phone menu.
  It changes at once. The icon shows the choice, the name says it: "Giao diện: Hệ thống".
- The theme script must run before the first paint. `light-dark()` in the tokens needs only `data-theme` on `html`.

## Motion

| What | Property | Time |
| --- | --- | ---: |
| Hover on a control | `background`, `border-color`, `text-decoration-color` | 140 ms (`--fast`) |
| Press | `translate` 1 px | 0 |
| Way taken on the map | `stroke-width` | 240 ms (`--calm`), `cubic-bezier(.3, 0, .2, 1)` |
| Another sample on Home | `opacity` | 180 ms |
| Panels, dialogs, toasts, menus, tooltips, theme, page change | none | 0 |
| Loading | none: words and quiet lines, no shimmer | – |

`prefers-reduced-motion: reduce` turns off every transition and animation, also on pseudo-elements. Nothing is lost: each end
state is complete. Scrolling to a step is always a jump.

## Keyboard

| Key | Where | Does |
| --- | --- | --- |
| Tab, Shift Tab | everywhere | next, previous control in reading order |
| Enter, Space | everywhere | open, press |
| `/` | everywhere but in a field | search |
| `Ctrl K`, `Cmd K` | everywhere | search |
| ↑ ↓ | search | previous, next result, going round |
| Home, End | search | first, last result |
| Enter | search | opens the selected result |
| Escape | search, dialog, menu, dropdown, tooltip | closes it, focus returns |
| J, K | workspace | next, previous step to read |
| X | workspace | ticks the next open item |
| Space | checklist | ticks |

`/`, J, K and X have no Ctrl, so one switch turns them off together (WCAG 2.1.4). It is in the search panel and in the workspace.
Shown keys disappear with it. Ctrl K always works.

## Six flows

Checked by `flows.mjs` at 1440 and 390 px in both languages: `node docs/design/mockups/flows.mjs`. It also checks six cases of the
independent reviews: Back closes the search, Back returns to the step before without changing progress, going on from the demo reader, a conflict of two tabs, texts and buttons on Home that must not touch (30 widths,
three fields), and workflows with no choice, two, three and four ways from start to finish with the keyboard alone.

1. **Home, Explore, detail, start.** Home names a workflow or a field; Explore lists; the detail page says what it gives, needs and
   how long it is; one button starts it.
2. **Search, result, detail.** From any page; Back returns to the results.
3. **Start, decision, checkpoint, complete.** Locked until the required items are ticked; the branch changes the map; the last step
   says what you have and what comes next.
4. **My workflows, resume.** The latest unfinished workflow is the first thing on the page; one press opens its step.
5. **Switch the language and go on.** Same workflow, same step, same ticks.
6. **Phone: menu, Explore, guided workspace.** One column, one button in reach.

## What the mockup simulates

- Addresses are in the hash, and there is no server: a page change is no page load.
- Search builds its index at once, so loading and failure appear only with `?demo=`.
- Demo states stay in memory. Real use is saved under `mockup:` keys, never under the keys of the site.
- The texts of all steps are in the mockup only for the translated workflows and a few others.
- It needs JavaScript. The site must keep its static lists, overview and steps in the HTML.

## Rules for people who build it

- Mount status regions once and change only their text.
- Handle `isComposing` before any key in a text field.
- After an action removes the focused control, move focus on purpose: next row, else the heading of the list.
- On phones the keyboard covers the lower half of the search. Set `interactive-widget=resizes-content` in the viewport meta, or the
  last results hide behind it. Not tested on a device.
