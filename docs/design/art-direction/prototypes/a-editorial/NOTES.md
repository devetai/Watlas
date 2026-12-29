# Direction A: Editorial Atlas

## Concept

Watlas is a reference atlas in print, read on a screen: type leads, a margin holds the facts, and lines separate where other
sites draw boxes. The route is a typographic rule with one bold line for each way through the work: two, three or four lines
run together, part at the decision and close again; once the reader has chosen, one line remains. The fine lines between the
bold ones are shading and carry no data; they give the place of the choice a tone, and appear only in plates and covers.

## Layout rules

- Twelve columns, 32 px gap, 64 px edge at 1440. The margin is on the left: three columns on Home, two in Explore, four in the
  workspace, where it holds the map as a figure with a caption.
- A black rule opens a part, a grey rule separates items inside it. Filled fields: buttons, code and the preview notice.
- One large figure per page: the plate on Home, the map in the workspace. Explore has none on purpose; it is an index.
- Home: search is the primary action, right under the statement. It lists up to five results while typing and links to all.
- The workspace has three places: where am I (map), what do I do (text, 528 px measure), what is left (checklist and button).
  All three are in the first screen at 1440 x 900.
- A plate lies flat for up to three branches and eight stages. Longer or wider graphs stand upright, as on a phone.
- Phone: language and theme stay beside the Menu button. The workspace map is a strip with every state in it; the labeled map
  opens below it. The checklist comes before previous and next.
- Explore: search and three selects (field, topic, level) in one row at 1440. 36 workflows per page, all in the address.
- One rule for counting everywhere: steps on a way from start to end, without these two; a range if the ways differ.

## What each color does

| Token | Light | Dark | Job |
| --- | --- | --- | --- |
| paper | `#FBFCFA` | `#101512` | Page |
| tint | `#EEF2ED` | `#1A211D` | Code, locked button, preview notice |
| ink | `#17211D` | `#EEF0E9` | Text, routes, main rules |
| muted | `#55615B` | `#A5B0A9` | Second-rank facts, the branch not taken |
| rule | `#C3CBC5` | `#38433D` | Lines between items |
| act | `#0E5A49` | `#84CBB2` | Buttons, checks, links that act |
| here | `#8A5A00` | `#E6B45C` | Where you are: current step, current page |

Domains have no color. They have a sign and their name: two tildes (about equal: close, to be checked) for AI, braces `{ }` for
Development, pilcrow `¶` for Content Creation. All three are Newsreader.
State is told by fill and line first: filled is done, ringed is current, hollow is ahead, dashed is not taken. Type is told
by shape. The green fields on
the board (sign, cover) are printed matter, not interface; if this direction wins, that exception should be decided openly.

## Type

Newsreader for titles, step text, workflow names; its italic for questions, options and captions.
Be Vietnam Pro for the interface.
IBM Plex Mono for code only.

| Use | Size / line |
| --- | --- |
| Statement on Home | 42 to 88 px / 1.12, weight 400, -0.02em |
| Page title | 30 to 44 px / 1.15, weight 500 |
| Part title | 26 to 34 px / 1.2 |
| Step text | 19 px / 1.6 |
| Workflow name in a list | 18 px / 1.35 |
| Interface | 16 and 15 px; facts 14 and 13 px |

## Strengths

- The parting lines are ours, come from real graph data and work at 18 px and at 1,440 px.
- The map holds every graph of the library. A script took each of the 240 options of the 99 workflows with a decision to the
  end: every stop lies on its line and no way left behind is drawn as taken.
- The drawing explains a branch without a legend (hypothesis, not tested with readers).
- Long Vietnamese titles look good and get room. There is little decoration that could age.

## Weaknesses

- The Explore figures look alike, because the graphs are alike. They help to compare length; the title does the identifying.
- The signs must be learned. The double tilde is the least known of the three; the name always stands beside it.
- A serif at 19 px feels like reading, not like operating a tool. Some developers may find it slow (hypothesis).
- Select filters hide their options until opened. Visible toggles would be faster and noisier.
- With twelve stops the upright map is 720 px high and passes the first screen at 1440 x 900.
- White space carries much of the quality. Every banner or box added later will cost more here than in the other directions.
- Facts under Explore titles are 13 px. They pass contrast but are at the lower limit.

## Feasibility

- **CSS.** `style.css` is 7473 bytes gzip with the board, 6139 without it, before the `@font-face` rules. The limit is 8,192 per
  page with about 70 left, and today's styles (React Flow included) would have to be replaced, not extended.
- **Policy.** No inline `style` in the HTML, no `data:` image, no external SVG. The script sets two custom properties for the
  columns of the plate; static HTML would need a class for each shape instead. The map needs no measurement in script.
- **HTML.** Explore holds 36 workflows a page; production has 30. The figure for `debug-reproduction` is about 0.6 KB before
  compression; measured by the reviewer on the real page: 30 drawings fit only without
  the row summary (8,522 bytes of 9,728; with it 10,935).
- **React Flow** is not needed for this map. Replacing it touches ADR-006.
- **Fonts do not fit as they are.** All ten files are 243,048 bytes; the whole site has 160,941 left.

| Files (Latin + Vietnamese) | Bytes | If it goes |
| --- | ---: | --- |
| Newsreader roman, variable | 73,092 | The direction goes with it |
| Newsreader italic, variable | 79,212 | Statement, question of the decision and captions turn roman; a clear loss of voice on Home |
| Be Vietnam Pro 400 | 34,488 | The interface falls to a system font |
| Be Vietnam Pro 600 | 36,444 | Buttons and topic headings in 400 or in Newsreader 600; small loss |
| IBM Plex Mono 400 | 19,812 | Code in the system monospace; nearly no loss |

  Recommended: drop the italic and Plex Mono, keep 144,024 bytes. Dropping Be Vietnam Pro 600 too leaves 107,580. Keeping the
  italic instead of both sans weights, 152,304, saves the voice but gives up the interface face. A static italic cut to the
  letters of one weight could be smaller; not measured. Needs `font-src 'self'` and the OFL decision in any case.

## Limits of the prototype

Every workflow opens with its real map, step names and branches; only `debug-reproduction` has step text and checklists.
Collections, guides and English are placeholders. Progress is not stored.

## Next

1. Measure an italic cut to size.
2. Test with five readers: do they see that parting lines mean a choice, do they find the filters, do they read the signs?
3. Build the collection page from the cover drawing, the only place where the shapes differ from page to page.
