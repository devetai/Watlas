# Page design specifications — Phase 19.3

What a frontend developer needs to build each page. The source is the mockup itself: open `app.html`, and read a page in
`src/pages/<page>.tsx` and its CSS in `src/styles/<page>.css`. This document gives the decisions, the measures and the rules that a
picture does not show. Shared parts (buttons, fields, dialogs, header, search panel) are in `src/ui.tsx` and `src/shell.tsx`.
Values such as `--s5` or `--title` are tokens in `src/styles/tokens.css`. Pixel values assume 16 px text.

Contents: [Frame](#frame-for-every-page) · [Home](#home) · [Explore](#explore) · [Domain pages](#domain-pages) ·
[Collections](#collections) · [Collection detail](#collection-detail) · [Guides](#guides) · [Guide detail](#guide-detail) ·
[Code and callouts](#code-blocks-prompts-and-callouts) · [Workflow detail](#workflow-detail) · [Workspace](#workspace) ·
[My workflows](#my-workflows) · [Limits and simulated parts](#limits-and-simulated-parts)

## Frame for every page

| Property | Rule |
| --- | --- |
| Container | `.wrap`: at most 1,408 px (`--page`), side padding `--edge-x` = 20 to 64 px, centered |
| Grid | `.grid`: 12 equal columns, gap `--gap` = 16 to 32 px. Below 960 px: one column |
| Grounds | `--ground` (grey-green) to find your way; `.sheet` (`--surface`, white) to read and compare lists. A sheet spans the whole width, corners 28 px. Grounds and sheets alternate; that replaces boxes |
| Space | Between sections `--s8` (72 px), on phones `--s7` (48). Title to its list `--s5` (24). Rows 16 to 24 px |
| Lines | 1 px `--rule` between rows of one list and between groups. No box around an item, no shadow |
| Breakpoints | 960 px (columns end), 768 px (filters collapse), 640 px (bookmark moves beside the title), 480 px (tighter chips). Three parts use **container queries in rem** instead, so that enlarged text gets the narrow form too: the large route (608 and 1,088 px), the Explore list (256, 336, 736 and 1,056 px) and callouts |

### Type roles

| Role | Size and face | Used for |
| --- | --- | --- |
| Display | `--display` 42 to 88 px, Newsreader 400, line 1.08, on phones and tablets below 960 px 1.13; second line italic | Home statement only |
| Title | `--title` 30 to 44 px, Newsreader 500, line 1.15 | `h1`; lead workflow; field names on Home |
| Head | `--head` 24 to 34 px, 500, line 1.2 | `h2`; title of the large sample; large collection |
| Sub | `--sub` 22 px, 500, line 1.3 | `h3`; workflows in a collection; topic groups |
| Read | `--read` 19 px, 400, line 1.5 to 1.65 | Introductions and running text, at most 41 rem |
| Entry | `--entry` 18 px, 500, line 1.35 | Titles in lists; labels of the route |
| UI | 16 px Be Vietnam Pro 400, 600 for actions | Controls |
| Note, small, tiny | 15, 14 and 13 px, `--muted` | Summaries in lists, facts, counts |

### Color roles

`--ink` text and actions; `--muted` facts and summaries; `--rule` lines; `--edge` borders of controls. `--ai`, `--development` and
`--content-creation` reach a drawing or sign only through `data-field` and `--route`, and the field name stands beside them.
**Filled field color** gives the pages their strength and is rationed: the largest cover of a group, the cover of a domain page, and the
pressed field in the Home switch. Ground `var(--route)`, lines and shading `--on-field`. Everything else keeps thin colored lines on
white. At most one large filled area on a screen. Filled covers keep the deep color with white lines in dark mode too
(`color-scheme: light` on the cover), because the light plum, green and ochre would glare on an area that large. White on the three
fields is at least AA for text, although no text stands on a cover. In forced colors the ground goes and the lines are system text color.

`--here` (red) appears only at the reader's current step. `--error` appears only with an icon and words.

### Rules for every list and link

- Order in the markup is the reading order. Titles are links; the whole row is not, so that text can be selected and the bookmark works.
- A title in a list has no visible underline until hover or focus. Links in running text and links alone always have one.
- **Vietnamese words of two syllables stay together** in titles, names of steps and topics: "tính năng", "dữ liệu" get a no-break space
  when the data loads (`data.ts`). Browsers do not know these words. Production should do it at build time, with the same list. Running
  text, search and copied addresses are not changed.
- Targets: 24 px at least by inline padding; 44 px for buttons, fields, pages of a list and bookmarks.
- Focus: 2.5 px ink outline, 3 px away. After a filter, a page or a closed panel, focus goes to the heading of the results
  (`tabindex="-1"`, no outline, because a heading is no control).
- The figure beside a title is hidden from screen readers. The facts say the same: "6 bước, 45 phút, Cơ bản".

## Home

Address `/` and `/en/`. One focal point: the statement and the large route under it. The page answers in this order: what is this,
where do I continue, what does one look like, what else is there.

### Structure

| # | Part | Ground, columns at 960 px and more | Form |
| --- | --- | --- | --- |
| 1 | Statement `h1`, two lines, second in italic | Ground, free width | "Biết việc nào làm trước, chỗ nào phải chọn." / "Know what to do first, and where to choose." |
| 2 | Search 1–8, introduction 9–12, both end on the same line; 20 to 24 px under the statement, which stands 46 px under the edge of the page (24 on phones) | Ground | Field 66 px high, label inside with the real count, round search button 48 px |
| 3 | Resume, only with unfinished work | White panel, radius 20, padding 16 × 24 | Red marker, step name, workflow title, "3/5", main button |
| 4 | Choice of field, then one real workflow as a large route | Ground | See below |
| 5 | Featured workflows | Sheet: lead 1–6, list 8–12 | Lead: title 44 px, summary, larger figure, its real outputs under "Kết quả đầu ra", the name they have on the workflow page and in the workspace. Five others as rows with a line between |
| 6 | Fields and topics | Ground, one row for each field: name 1–4, topics 5–12 | Index: field name in its color, 44 px; topics run inline with counts. One sentence says that a count includes second topics |
| 7 | Learning paths | Sheet, rows: name 1–5, chain and first and last workflow 6–12 | The order is a drawn line, not a card |
| 8 | Collections | Ground: large cover 1–7 over two rows, two smaller 8–12, three as text, four columns each | Three sizes, one group |
| 9 | Guides | Ground after a line: heading 1–4, entries 5–12 | Text only |

### The large route

- Data: one workflow for each field: "Tóm tắt tài liệu dài…" (2 ways), "Khôi phục commit bị mất…" (3), "Xử lý một bài kỹ thuật cũ…" (3). A
  language shows the first of its list that it has; English therefore shows three with 2 ways. A sample with 4 ways was tried and dropped: at this height the name of the third way lies on the fourth line. All words come from the workflow.
- One ordered list carries the words for both forms; two SVGs lie behind it and one is shown.
- **Across**, when its box is 1,088 px or wider, which is a window of about 1,200 px. Height of the drawing: 296 px for all. Columns: 0.75
  parts for the start and 0.85 for the end, whose name may stand wider than its column but never breaks, 1 for a shared step, 1.3 before and after the opening, 2.2 (or 2.7 with three ways) for the opening. Outer ways lie
  half the height less 24 px from the middle. Two outer lines 2 px, 14 shading lines 1 px at 45%, which carry no data. Labels stand
  21 px under the line, centered, balanced; the question stands above the line, right-aligned to the diamond, 26 px italic; labels of a
  branch have the ground behind each line of words, not behind a box, so that they cover shading only and never a way, and the top branch has its label above.
- Above the line stand the title 1–4 at the left and the facts with the main button 10–12 at the right. The question has the space between
  title and opening for itself; it never shares a corner with the button. The key stands at the lower left. The label after the opening
  moves 12 px to the right, away from the closing curve.
- `flows.mjs` case 9 measures it: 30 widths from 768 to 1,920 px (every 40 px) and five for phones, three fields, two languages. No text, button or stop
  touches another, no word is split over two lines, no name lies on a way, and no ground hides a way.
- **Upright** below that: a track 96 px wide at the left, one row of at least 60 px for each step, branches one under another.
  From 608 px the title, facts and button stand at the left and the route at the right.
- Choosing a field changes title, facts and route in place, fades 180 ms (only after a choice, never on load), keeps focus on the choice, and does not change the address.
- The field choice is the shared `Switch` with one difference: the pressed field is filled with its own color, as in the approved picture. Every
  other `Switch` is ink when pressed.
- At 1,440 × 900 the whole drawing with its labels is on the first screen for all three fields in both languages; the last label ends at 885 px.

### Search

- Results appear while typing, in the page, and take the place of the large route. The first letter adds one entry to the history and
  the rest replaces it, so Back returns to Home without the search. The address is `/?q=…`; reload and a shared link repeat it.
- Enter or the button moves focus to the results heading. A search without words puts focus in the field.
- White panel, radius 28, padding 32 × 40. Heading "18 kết quả cho “go loi”", then "Lọc workflow theo từ khóa này" to Explore. Rows:
  title and summary 7 parts, figure, facts and bookmark 5 parts. Ten rows, then "Xem cả … kết quả", which also moves focus to the heading.
- Workflows, collections and guides stay in one list in the order of relevance; what is not a workflow says what it is.
- A `role="status"` line outside the panel says the count; it is always in the page.

### States

| State | What the reader sees | Demo |
| --- | --- | --- |
| First visit | Everything except part 3 | `#/vi/` |
| Unfinished work | Part 3. Its button becomes the one main action and the sample button is outlined | `#/vi/?demo=reader` |
| Loading the index | Heading, "Đang tải chỉ mục tìm kiếm…", grey lines that do not move | `#/vi/?q=api&demo=loading` |
| Index failed | Error notice with "Thử lại" and "Tải lại trang"; the rest of the page still works | `#/vi/?q=api&demo=error` |
| Nothing found | One sentence and the three fields as buttons | `#/vi/?q=zzzz` |
| English | 13 workflows, no learning paths section, one guide | `#/en/` |

### Phones

Statement 42 px, line height 1.13 so that the marks of two lines do not meet; the introduction goes under the search; the field choice stands in one or two lines; the route is upright. Each
field shows 8 topics and "Xem cả … chủ đề" (the field page has all). Covers keep one column, from 640 px two.

### Decisions

- **No "recently updated".** The content has versions but no dates. An invented order would be a lie. Add the section when the content
  contract carries a date.
- **Home shows the size of the library honestly**: the count is in the search field and in the link; the three field counts add up to
  it; a topic count equals what its link shows. A workflow with a second topic counts in both, so topic counts add up to more.
- The hero says "workflow" in the introduction, no longer in the title. The page title for search engines should keep
  "Thư viện workflow cho developer và tech creator".
- "Hướng dẫn sử dụng" became "Hướng dẫn", because in English the heading repeated the only guide.

## Explore

Address `/vi/explore/`. Focal point: the list. The first result stands at 448 px of 900 on a desktop and at **442 px on a phone of 390 px;
it was 745 px**.

### Structure

| Part | Measures |
| --- | --- |
| Head, ground | `h1` and one line 1–6, search 7–12, both end on one line. Padding above 16 to 32 px |
| Fields | Links, 22 px serif, with sign and count; the current one has a line 2.5 px in its color and `aria-current="page"`. They keep every other filter except the topic, and **the counts follow the keyword and the filters**: a count is what its link shows |
| Filters, sheet | Topic, level, goal, duration, tool: five `Select` in one line, gap 24 px |
| Applied | Chips, one for each condition with its name, and "Xóa bộ lọc" |
| Bar | `h2` with the count, 22 px; at the right the `Switch` between list and topics |
| List | See below. 30 for each page |
| Pages | "Trang trước", numbers 44 px, "Trang sau"; the current one ink. Links, with `rel` and "Trang 2/4" as the name |

### Two layouts, compared

Both use all 100 workflows and all filters. `?demo=scale` repeats the library to 300 rows to test size.

| Measured with 30 rows | B, list with columns (default) | A, editorial grid by topic |
| --- | --- | --- |
| Height of one page at 1440 px | 1,589 px, 53 for each workflow | 2,670 px, 89 for each |
| Height at 390 px | 3,076 px | 6,334 px |
| Whole workflows on the first screen, 1440 / 390 | 8 / 3 | 3 / 1 |
| Scan | One edge for all titles; level, time and length are comparable | Large topics first, each with a lead; reads like a catalog |
| Compare and sort | Five columns sort | Not possible; order is that of the fields and the size of their topics |
| Description | Left out | Shown |
| 300 workflows | Ten pages, sorting still helps | Ten long pages, and a topic can continue on the next page |
| Screen readers | A table with row and column headers | Headings to jump between topics |
| HTML, gzip, whole page body | 7,299 bytes | 9,596 bytes |

**Default: B.** People who open Explore have a task and compare a few candidates. B answers how long, how hard and which topic without
opening anything, needs 60% of the height (half on phones), and stays usable at 300. **A stays as "Theo chủ đề"** because it does what B cannot:
it shows descriptions and what a topic contains, for a reader who does not know the words yet. It is not the default on phones either.
With a keyword, A drops its groups and keeps the order of relevance.

### List, form B

| Column | Width | Content |
| --- | --- | --- |
| Workflow | Rest | Sign of the field with its name for screen readers, 32 px, then the title 18 px; under it "Đang làm, xong 3/5 bước" or "Đã xong" |
| Topic | Auto, only from 1,056 px | First topic, `--muted` |
| Level, duration, steps | Auto, one line | "Trung cấp", "45 phút", "4–5 bước" |
| Route | Auto | Figure, same length for one step in every row |
| Save | 48 px | Bookmark |

Row 51 px with its line; two lines of title are allowed. The header has a line in ink. Column headers are buttons: first press ascending,
second descending, third back to library order. `aria-sort` stands on the sorted column, and the arrow is the visible sign.
Sorting goes to `?sort=minutes` or `?sort=-minutes`, and starts at page 1.

**Below 736 px of its own width** the same table becomes a list by CSS: title, then steps, duration, level and figure. The columns
cannot be pressed there, so a `Select` "Sắp xếp" with the same options appears. `role="table"`, `row`, `cell` keep the meaning. Under 336 px
the figure goes; under 256 px (enlarged text) each fact has its own line. The topic is only in form A on narrow pages.

### Topics, form A

Topics have weight. Order: field, then topics by size, equal ones in taxonomy order.

- **Large topic**: a row of its own with a line above. Name 1–4, 30 to 44 px, sticky while its group passes. At 5–12 the first workflow is the
  lead (title 24 to 34 px, longer figure, over the whole width), the others stand in two columns, three others in three; titles 18 px.
- **Small topics** of up to three workflows stand together in rows of three, name 15 px above their entries. Because they are sorted by
  size, the topics of one row have the same number of entries and end together. What is left for the last row takes the free columns and sets
  its entries side by side.
- A workflow stands under its main topic only. Where more workflows have the topic as their second one, "Xem cả 9, gồm chủ đề phụ" stands
  under the name and leads to that filter. With a topic chosen, the workflows about it come first and the rest under "Có thêm chủ đề này". So the
  number in the list of topics, in the filter and in the result is the same.
- With a keyword: no groups, three columns, order of relevance.

### Filters and address

- Every change applies at once. "Áp dụng" is gone. The count changes in the heading and in a status line.
- Parameters stay `q, topic, difficulty, intent, duration, tool, page`, read and written by the real `parseFilters` and
  `serializeFilters`; unknown values are dropped. A domain is a path: `/explore/ai/?topic=rag`. New and only for the view:
  `view=topics` and `sort`. Any filter returns to page 1.
- Removing a chip and changing the page move focus to the results heading. Choosing in a `Select` keeps focus there.
- The search works while typing, like Home, but finds workflows only.
- Below 768 px the five filters are closed behind "Bộ lọc (2)" (`aria-expanded`). Open: one under another, label 96 px, then the main button
  "Xem 28 workflow", which closes them and moves focus to the results.

### States

| State | What the reader sees | Demo |
| --- | --- | --- |
| Loading | "Đang tải kết quả…" and still lines; filters stay usable; `aria-busy` | `?demo=loading` |
| Failed | Error notice: try again, reload, clear filters | `?demo=error` |
| Nothing fits | The sentence, then **which condition is in the way**: "4 workflow nếu bỏ: Từ khóa: “api”", one press removes it; last "Xem tất cả workflow" | `?q=api&difficulty=beginner&duration=up-to-30` |
| Reader with progress | Mark and words under the title | `explore/development?demo=reader` |
| 300 workflows | Same page, 10 pages | `?demo=scale` |

## Domain pages

Address `/vi/explore/ai/`, `development`, `content-creation`. The same page as Explore with an introduction between the fields and the sheet.
As soon as the reader filters or turns the page, the introduction is left out, so the results stand high.

| Part | Columns | Content |
| --- | --- | --- |
| Title | 1–6 | Sign in the field color, then `h1` "Khám phá AI" |
| Sentence | 1–5, 22 px serif | Made from facts: count, shortest and longest duration, largest topic. The last part is left out when no topic has two workflows |
| Way to the list | 1–5 | Link "Đến danh sách 40 workflow", moves focus too |
| Cover, filled | 6–12, 160 px high (112 on phones, above the sentence) | Two routes of the field, cut at their decision, with the signs of the steps |
| Topics | Heading 1–3, links 4–12 | All topics with counts, 16 px, and under the heading "Số đếm gồm cả chủ đề phụ.", `?topic=…`; the first 8 on phones, where the filter has all |
| To see first | 1–6 | The featured workflows of this field with summary |
| Collections | 8–12 | Up to three where most workflows are of this field, paths first, then size; link to all beside the heading |
| List | Sheet | Full list as in Explore |

The white sheet starts at 820 to 880 px at 1,440 (AI 849, Development 879, Content Creation 820), so its filters show on the first screen.
On a phone of 390 px it starts at about 1,450 px; the link under the sentence leads there at once.

Character: sign, one color, filled cover, own routes. Layout, type and grounds are the same for the three fields.

## Collections

Address `/vi/collections/`. Paths and thematic collections must not look alike: **a path is a line with an order, a collection is a cover.**

- **Head**, ground: `h1` 1–6, summary 7–12.
- **Paths**, sheet: four rows with a line between, 32 px above and below. Left 1–5: name 34 px (without "Lộ trình:", because the
  heading says it), summary, "7 workflow, 5 giờ 25 phút". Right 6–12: `Chain`, each stretch one workflow in the color of its field, then
  the workflows as a numbered list in two columns (one below 640 px). Link to the guide "Chọn lộ trình".
- **Collections**, ground: grouped by the field of most of their workflows, inside a group the largest first. Forms: AI large cover at the
  left, two smaller at the right, the rest text; Development mirrored; Content Creation one cover and a column of text. A language with fewer
  than eight collections has one group.

| Size | Columns | Cover | Text |
| --- | --- | --- | --- |
| Large | 7 of 12, two rows | Filled, 208 to 304 px high | Title 34 px, summary, count and time |
| Medium | 5 of 12 | White, colored lines without signs, a strip of 112 px | Title 22 px, count and time |
| Text | 4 of 12 | None | Title 18 px, summary, count and time |

Cover: panel with radius 20 on the other ground. **It is a cut, not an overview**: the part around the decision, from one step before the first opening
to the step after the last one, over the whole width. A large cover shows three workflows, four when the collection has more than six; a strip
shows two. Chosen are those that divide most, one of each shape before a shape repeats, in the order of the collection. A
workflow with more ways gets more height. Large covers carry the signs of the steps in their true place. So each cover has the rhythm of its own
workflows: where they open, how wide, and where they end. Every route has the color of its field. It is decoration with true data, hidden
from screen readers. A collection never has a badge, an icon or a button.

Without paths (English) the head has no space below, because no sheet follows it.

## Collection detail

Address `/vi/collections/<id>/`.

| Part | Path | Thematic collection |
| --- | --- | --- |
| Head | Crumb, full title, summary, main action 1–7 | The same without a main action |
| Drawing | `Chain` over the whole width | Cover 8–12, **filled**, in the shape 530 × 290 at every width, so nothing is cut above or below |
| Main action | "Bắt đầu từ workflow 1"; with progress "Tiếp tục workflow 4" to the open step, or "Làm tiếp workflow 3" to the next one. The title stands beside the button and is in its name for screen readers | None: no order, no first step. "Tiếp tục" when one of them is open |
| Progress | One piece for each workflow, "Đã xong 2/7 workflow", as soon as one was begun | The same |
| List, sheet | `ol`, columns 5–12: numeral 40 px, then **the route of that workflow upright**, down to the next numeral, both in the field color. The chain of the head comes back beside the text, one stretch for each workflow | `ul` over the whole width, two or three columns with a line above each entry; the field name only where it is not the field of the collection |
| Beside it | 1–4: "Thứ tự nên làm", the note about order, total time; then **the first question of the content with its answer**, because in every path it says where to begin (title 22 px, text 16 px); then links to the other questions, sticky while the list goes on. Below 960 px the question stands after the list | Above it in one line: "Workflow trong bộ sưu tập", "Không cần theo thứ tự…", at the right the total time |

- Workflow in the list: title 22 px, summary, figure, facts, bookmark, and the reader's state in words with a mark; "Đang làm" is a link.
- **Questions.** The sections of the content are questions with an answer, so they leave the sheet and stand on the ground. The first one
  is the entry. In a path it stands beside the list. In a thematic collection: question 30 to 44 px at 1–5, answer 19 px at 6–12. The others stand in two balanced columns with a line above each, question 26 px,
  answer 18 px, links with field signs at the end. Below 960 px one column; the links of the side are left out there, because the
  questions follow the list.
- **Related collections**, ground: heading 1–4, up to three at 5–12, by the rule of the site (most shared workflows). A path among
  them is text too. A single one is a line of text without a cover, because one cover alone looks lost. Without any, the section is left out.
- Total time is the sum of the estimates; it says how large the collection is, not how long a day is.
- States: `?demo=reader`; an unknown or untranslated address says so and leads back (`collections/nope`).
- Copy link keeps the behavior of production, also without clipboard access: it offers the selected address.

## Guides

Address `/vi/guides/`. Two guides now, so no cards and no filters. Head as in Collections. Sheet: one row for each guide: title 44 px and summary
1–6; its sections 7–12 with lines between, **as links that open the guide at that section** and move focus to its heading (`?at=section-3`; in
production `#section-3`). The guide about paths shows the four chains under its summary.

The page opens with one drawing that teaches the signs: the real route of "Tái hiện và khoanh vùng lỗi phần mềm" over the whole width, each kind of
step named once, under the place where it comes first. Below 608 px of its width the names stand as a list with the signs. It is
hidden from screen readers; the names are not. Then, on the ground, "Tiếp tục trên Watlas" with the three
links of production.

## Guide detail

A page for reading. Address `/vi/guides/<id>/`.

| Part | Rule |
| --- | --- |
| Head | Crumb 1–12, then `h1` 34 to 52 px and summary in 4–10, on the same edge as the text |
| Contents | 1–3, 15 px, sticky 24 px from the top; an ordered list of links that also move focus. Below 960 px above the text |
| Text | 4–10, 19 px, line 1.65, at most 41 rem: 65 to 70 characters in Vietnamese. 18 px between paragraphs, 48 px before a heading |
| Related | Where a section names them: paths with their chain, count and time; other collections and workflows as links with the field sign |
| End | Previous and next guide in two columns, only those that exist; then the three links of production |

The data of a guide holds paragraphs and links only. Headings inside a section, lists, pictures or code are not possible today.

## Code blocks, prompts and callouts

They exist in the steps of a workflow. If guides get richer content they use the same parts: `Prose`, `Code` and `Callout` in `ui.tsx`.

| Part | Form |
| --- | --- |
| Code | Ground `--tint`, radius 20. Head: language name 14 px `--muted`, at the right "Sao chép" with its icon. Text Plex Mono 14 px, line 1.6, padding 20 px. Lines do not wrap; the block scrolls inside itself and only then takes keyboard focus. No line numbers, no colors for syntax |
| Prompt | Same head, title 18 px serif. No ground, a 1.5 px line `--rule` around. Text wraps, sans 16 px, line 1.65, because it is read and changed |
| Copied | The icon becomes a check and the word "Đã sao chép" for four seconds; a status line says it. Without access the text is selected and the reader is told |
| Inline code | Plex Mono at 84% of the text, ground `--tint`, radius 6 |
| Tip | No ground: name with icon at the left, 120 px, text in italic. Beside the work, may be skipped |
| Warning | 1.5 px line in ink around, icon and name. No red: a warning is not an error, and red is the place of the reader |
| Expected result | Ground `--tint`, check icon and name. What the reader compares with |

From 480 px of their own width callouts have the name in a column at the left, below that above the text. A callout with code inside always
has it above. All are `role="note"`; the name is text, so the kind never depends on color.

## Workflow detail

Address `/vi/workflows/<id>/`, first part of the page. It answers one question: **shall I do this one?** Focal point: the title and one
button. At 1,440 × 900 a reader sees title, summary, facts, outputs, preparation, action and drawing without scrolling.

### Structure

| Part | Columns from 960 px | Measures |
| --- | --- | --- |
| Path | Full | Library / field / topic, 15 px, links 24 px high |
| Title, summary | 1–7 | `h1` 34 to 54 px, line 1.08; summary 19 px serif, at most 38 rem |
| Facts | 1–7 | Length (a range, "6–8 bước", if the ways differ), time, level, tools. Name 14 px, value 18 px serif. No boxes |
| Action | 1–7 | One main button, 52 px. Beside it "Đọc trước" (outlined) before a start, or the current step and count after it. Save and copy link below as text buttons |
| Outputs, preparation | 9–12 | Two lists of at most four entries, 17 px serif, one line between them |
| Drawing | Full | `WideMap names="choice"`: the real graph. Named are only the question and its branches; a graph without a choice names every step. From 1,280 px; no name lies on a line. Distance of the branches 5.5, 4.4 or 3.9 rem for two, three or four |
| Steps, sheet | 1–7 | `h2`, then every step with shape, name, kind, branch, options with their targets, checklist. Steps of a branch are indented 44 px |
| Side, sheet | 9–12 | Place in a path and the next one, collections, related workflows as `Entry`. The license sentence stands in the footer; here only if a workflow has an exception |

### States

| State | Main action | Demo |
| --- | --- | --- |
| Nothing begun | "Bắt đầu workflow" begins and opens the first step, one press less than today | `?demo=new` |
| Under way | "Tiếp tục workflow", with the step and count beside it; the drawing shows the way walked | `?demo=progress` |
| Completed | "Xem lại kết quả" | `?demo=completed` |
| Damaged or outdated progress | A message and "Kiểm tra tiến độ". Nothing is replaced here | `?demo=damaged` |
| No choice, two, three, four branches, early join | – | `technical-blog`, `ai-assisted-development`, `slow-sql-query`, `article-performance-review`, `local-model-trial` |

### Phones and tablets

Below 960 px outputs and preparation stand under the action, side by side if there is room for 17 rem each. Below 1,280 px the drawing becomes
the strip without names, with the question in words under it. With a title of three lines the main button starts at about 545 px of 844.

### Accessibility

The drawing is one image with a name ("6 bước, một điểm chọn, 3 nhánh"); the list of steps says everything that it shows. The strip is
hidden from screen readers. "Bắt buộc" is hidden text in the step list, because the workspace shows it where it matters.

### Decisions

- **It is not the workspace.** Here nothing can be ticked and no step text is shown. Outputs come before preparation, because the result decides.
- The question of the choice says most about a workflow. It is larger than the branch names, and the steps have no names here.
- **One address in production.** How both parts live on one page is in [WORKSPACE_DESIGN](WORKSPACE_DESIGN.md#one-address-two-views).

## Workspace

Layouts, engine states, keys, focus, messages and demo addresses are in [WORKSPACE_DESIGN](WORKSPACE_DESIGN.md); steps, lines and the
question of React Flow are in [DIAGRAM_DESIGN_SPEC](DIAGRAM_DESIGN_SPEC.md).

## My workflows

Address `/vi/my-workflows/`. A desk, not a dashboard: no totals, no charts. Focal point: the workflow that was worked on last.

### Structure

| Part | Ground, columns | Measures |
| --- | --- | --- |
| Head | Ground, full | `h1` in the `--head` size, because the lead title is the focal point. At the right the links inside the page when there are more than three entries, nothing if there are fewer. The note about this browser stands in the footer |
| Go on | Ground, full | `h2` 34 to 56 px; "Đang ở bước … Sau đó: …" with the count, 19 px serif; main button 52 px; "Xóa tiến độ" as text; then the route across the page, as far as the reader has come |
| In progress | Sheet, full | Row: title and step 5 parts, strip and count 4 parts, "Tiếp tục" and "Xóa tiến độ" as quiet text. Newest first, from the real `recent` list |
| Saved | Sheet, 1–7 | Index with a line between rows: title, length and time or the progress; the filled bookmark removes it |
| Completed | Sheet, 9–12 | Index: title, number of steps, "Xem lại", "Xóa tiến độ" |
| Your data | Ground, title 1–4, text 5–10 | Backup, import, review before import, unknown progress |

### States

| State | What the reader sees | Demo |
| --- | --- | --- |
| Filled | The demo reader: three under way, four saved, two completed. Every row opens the step that it names | `?demo=filled` or `reader` |
| Empty | One sentence, two ways on, no picture. The backup panel stays, because a new device needs the import | `?demo=empty` |
| Damaged | "Tiến độ cần kiểm tra" comes first in the sheet; the damaged saved list offers a reset; unknown progress is named under Your data | `?demo=damaged` |
| Storage closed | One notice with the way out. Empty lists would be untrue, so they are not shown | `?demo=unavailable` |
| Workflow data missing | List of names, "Thử lại"; what did load is shown as usual | `?demo=error` |
| Loading | "Đang tải dữ liệu để đọc tiến độ đã lưu…" with still lines; the saved list is already there | `?demo=loading` |

Removing a bookmark can be undone from the toast. Deleting progress asks first in our own dialog, with focus on the safe answer. After both,
focus goes to the heading of the section. All rules come from the real `readMyWorkflows`, `setBookmark`, `removeProgress`, `createBackup`,
`planImport` and `applyImport`; samples run them on a store in memory.

### Phones

One column. The lead keeps its order: title, step, button, then the strip. In a row the strip stands above "Tiếp tục".

### Decisions

- The lead is not repeated in the list below it. If it is the only one, the section "Đang thực hiện" is left out.
- Percent bars are gone: the route shows what is done and the count says it.
- Saved gets more room than completed, because it is what a reader comes back for (hypothesis).

## Limits and simulated parts

### Where each existing feature went

| Feature today | In the design |
| --- | --- |
| Home search, ten results, show all, clear, retry, reload, `/?q=` | Home, part 2. Results come while typing |
| Resume and "n workflow đang làm" | Home, part 3, with the step name and progress added |
| Domain links and the eight largest topics | Home, part 6: all topics |
| Six featured workflows | Home, part 5: the same six; "Tái hiện và khoanh vùng lỗi" leads |
| Paths, six collections, guides | Home, parts 7 to 9 |
| Filter "Lĩnh vực" in the form | The field links above the list |
| "Áp dụng bộ lọc" | Dropped: filters apply at once |
| "Trang đầu", "Trang cuối" | Replaced by page numbers |
| Summary in each Explore row | Only in "Theo chủ đề" and in search results on Home |
| Ordered paths, notes on order, related collections, sections, copy link | Collection detail |
| Closing links of a guide | Guides and guide detail |
| "Đến hướng dẫn workflow" on a workflow page | "Bắt đầu workflow", which also begins, and "Đọc trước" |
| Static list of steps | "Các bước trong quy trình" on workflow detail, always open |
| Links inside My workflows | Kept, in the head |
| Summaries of saved and damaged entries in My workflows | Dropped: length and time, or progress, instead |
| Buttons "Mở", "Tiếp tục", "Xem lại" in the saved list | The title is the link; what is under way or completed has these actions in its own section |

### Without JavaScript

Home: statement, featured, fields, paths, collections and guides are static; the first sample route is static; the search form leads to Explore;
the field choice is hidden. Explore: the first page, field links and page links are static pages, as today; filters, sorting and the
view switch are hidden with `@media (scripting: none)`. The mockup itself needs JavaScript.

### Limits of production

| Limit | Measured in the mockup | What it means |
| --- | --- | --- |
| CSS of one page, 8,192 bytes gzip | `collections.css` is now two files: `sets.css` (covers, groups, links of a section, place of the bookmark) for five pages, and the rest for collections only. Own rules, minified: Home with `sets.css` 2,990, Explore 3,120, collections 2,230, guides 1,810 | Which rules go to which production file, with the fonts and the total of all files, is in [RESPONSIVE_DESIGN](RESPONSIVE_DESIGN.md) and [COMPONENT_DESIGN_BOARD](COMPONENT_DESIGN_BOARD.md) |
| Explore HTML, 9,728 bytes gzip | 7,299 for the body with 30 rows and figures, figures are 1,470 of them; the first page by topic 9,596 | The list fits because the summary left the row. **By topic does not leave room for the head**; it is made in the browser and is not a static page. Head, structured data and island data are not counted; measure again |
| Other HTML, 18,432 bytes | Home 11,202, Collections 11,654, a path 6,798 | Fits. Covers are most of Collections |
| No `style` attribute in static HTML | Home has 10: the steps and columns of the large route | Production needs classes for lanes and columns, for example `.col-3` and `.lane-0`, or CSS made at build time for three workflows |
| CSS of a workflow page, 8,192 bytes gzip | 8,036 with fonts, when the shared file is split | See the cost section of [WORKSPACE_DESIGN](WORKSPACE_DESIGN.md#cost-and-risks) |
| Existing test selectors | `.entry`, `.home-search`, `.domain-links`, `.explore-results` and visible words | Names changed in the mockup; tests must change in the same commit and be reviewed |

### Simulated

- `?demo=reader` lends all pages one reader (`readerSession` in `samples.ts`), played through the real engine in memory. Every link keeps it, so the step on Home, in a collection and in the workspace is the same; `loading`, `error` and `scale` only change what is shown. No
  demo writes saved data.
- Search runs on the real MiniSearch options over the real documents, but in one piece and at once, without the parts that production loads.
- Workflow pages: every `?demo=…` state is played through the real engine by `src/samples.ts` and kept in memory until the page is loaded again. A failed save,
  a closed store and a conflict are simulated; without `demo` a second tab is really noticed. `/work` is an address of the mockup only. The question
  "is it still in the library?" before old progress is deleted is left out.
- Addresses are after `#` so that the file opens without a server.
