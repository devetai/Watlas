# Visual design audit — Phase 19.1

Build audited: main `c38bc8d`, real Chrome on Windows, 320, 390, 768, 1440 and 1920 px, light and dark.
Method: one AI designer looked at a selection of the captured screens covering every state, not all 246
combinations, then checked the impressions against `metrics.json`, the CSS and a small script (glyph widths,
contrast, hover and focus). No real users took part. Statements are **Observed** unless marked
**Hypothesis**. The user-impact column of the issue table is Hypothesis unless it states a measurement.

## Verdict

Watlas is orderly, calm and accessible, and it has almost no face. The home title is the only moment
of character; under it, every page is system sans-serif text, grey rules and white boxes. The product's one
distinctive object, the workflow map, is absent from every discovery page and drawn small and plainly on the
page where it does appear. Worst of all, the element that carries the brand, the large serif title, is
visibly broken in Vietnamese on Windows. The owner's judgement, "unattractive and generic", is fair. The cause is
missing decisions, not messy execution: the foundations are worth keeping.

## P0: Vietnamese titles are broken on Windows

[workflow-1440-light](../evidence/phase-19.1/workflow-1440-light.webp) reads ``phâ`n mê`m`` instead of "phần mềm".
[collection-1440-light](../evidence/phase-19.1/collection-1440-light.webp) and
[notfound-1440-light](../evidence/phase-19.1/notfound-1440-light.webp) show the same with an acute accent. It happens at
every width and in both themes.

- **Cause.** `--display` names Source Serif 4, which is never loaded (no `@font-face` in the source), so Windows uses
  Georgia. Its character map has no ơ, ư or any letter of the Vietnamese Unicode block (U+1EA0–1EF9). For eight of them, ầ ấ ề ế ồ ố ằ ắ, the browser
  draws a Georgia base letter and a detached Georgia accent; the others come from Times New Roman (inferred from the
  character map and the rendered result).
  At 64 px "ầ" takes 64.3 px where "a" takes 32.3 px. The text is correctly composed (NFC); the font is at fault.
- **Reach.** 70 of 138 Vietnamese pages have such a letter in the title, including 60 of 100 workflow titles. The
  404 page has it too. It was reproduced in Chrome and Edge, and on production.
- **Second defect.** Other marked letters (ạ ệ ộ ư ơ ủ ẫ) come from Times New Roman inside a Georgia word. "Thư viện
  workflow" is drawn as Georgia 8 glyphs, Times 2, Georgia 7. The thinner, narrower letters are visible at 80 px in
  [home-1440-light](../evidence/phase-19.1/home-1440-light.webp).
- **Limits.** Only `h1` uses `--display`, so body text and `h2` are sound. macOS, iOS, Android and Linux were not tested.

In a Vietnamese-first product this looks like a careless error on the most prominent line of the page. No art
direction can be judged until the display face covers Vietnamese.

## 1. Brand identity

**Personality.** The documents say "Editorial Atlas". The screens deliver "editorial" once, in the italic blue
*workflow* of the home title, and "atlas" never. No map, route, landmark or place appears outside the
workspace. Inner titles are the same serif in plain ink, without the italic accent.

**Logo.** The mark is two rotated CSS borders forming a zigzag "W" (`site.css`, `.mark`). It is simple and legible. It
does not show the "connected W nodes" described in `DESIGN_SYSTEM.md`: there are no nodes. Next to a heavily
tightened bold system sans it reads as a placeholder. There is no favicon link in the page head, so the brand is
missing from tabs and bookmarks. The wordmark changes with the reader's system font, because it is live text.

**Recognition and differentiation.** Hide the header of [explore-1440-light](../evidence/phase-19.1/explore-1440-light.webp)
and nothing says Watlas. Off-white paper, one mid-blue, a serif title over a grotesque and 8 px bordered boxes
is a widely used combination. No page has an image, illustration or icon set; every `svg` counted belongs to the diagram.

**An idea already exists.** The social image `apps/web/public/social/watlas.png` has a blue edge and a line of
four connected stops, the first filled. That is a clearer identity than anything on the site, and the site never uses it.

**Consistency.** The header, colours and controls are the same everywhere, which is good. There is no footer on the
pages checked, so pages simply stop, with neither a closing brand moment nor a home for licence and secondary links.

## 2. Typography

**Rendered fonts (measured).** Titles: Georgia with Times New Roman. Headings: Segoe UI Semibold. Code: Consolas.
None is a chosen face. Another system will show another product.

**Scale and hierarchy.** The top jumps and the middle is flat.

| Level | 390 px | 768 px | 1440 px |
| --- | --- | --- | --- |
| Home title / inner title | 40 / 36 | 46.1 / 38.4 | 80 / 64 |
| Section heading (`h2`) | 20 | 23.0 | 28 |
| Workflow row title (`h3`) | 18 | 23.0 | 24.8 |
| Card title | **22** | 22 | 22 |
| Row and card description | 16 | 16 | 16 |

All three heading levels are weight 600 in one family and colour. At 768 px a section heading and the rows
beneath it are the same size. On a phone the card title is larger than the heading of its section, so
the hierarchy is reversed ([home-390-light](../evidence/phase-19.1/home-390-light.webp) for the heading,
[collections-390-light](../evidence/phase-19.1/collections-390-light.webp) for both together). At 1440 px the scale falls
from 64 or 80 straight to 28, and the title alone does the work of design.

**Too many sizes.** The workflow page at a decision uses 13 text sizes at 1440 px, among them 12.5, 12.75, 14, 14.45, 15
and 16. The differences are too small to mean anything. Declared weights 650 and 750 sit beside 600 and 700.

**Line height and measure.** Body 16/1.65 leaves room for stacked Vietnamese marks and is comfortable; descriptions stop
near 62ch. Keep both. The tight tracking (-0.04em on titles, -0.03em on headings) is less suited to
Vietnamese, where marks already crowd the letters. **Hypothesis:** a looser value will read better with a proper font.

**Vietnamese and English.** [home-en-1440-light](../evidence/phase-19.1/home-en-1440-light.webp) looks better than the
Vietnamese page because it is one font throughout. The primary audience gets the poorer page. Vietnamese navigation is also
longer and wraps to a second line on phones. Domain names stay English in Vietnamese ("Development", "Content Creation").

**Density.** Page rhythm is loose but text is heavy: 790 words on the home page and 1,390 on Explore. On a phone the home
page is 5,349 px tall, more than six screens.

## 3. Colour

**Accents.** One blue (`#2855c5`) carries links, primary buttons, row arrows, the selected chip, the current step, travelled
paths, focus and the italic title. It is also the Development domain colour: `--development: var(--accent)`. So
"Development" looks like a link and AI and Content Creation do not. Colour cannot point at anything when it is everywhere.

**Domain colours** are well chosen as a triad (violet, blue, burnt orange) and have dark values. They appear only as one
14 px word per row. On [domain-1440-light](../evidence/phase-19.1/domain-1440-light.webp), the AI page, nothing is violet
except the same small label, and the selected chip is blue.

**Neutrals and layers.** The light paper and surface differ by a ratio of 1.07, so depth depends wholly on outlines. This is
the direct cause of the many borders. Dark mode separates better (1.14, plus a cooler surface) and
[ws-decision-1440-dark](../evidence/phase-19.1/ws-decision-1440-dark.webp) is the more convincing of the two themes.

**Contrast** is a strength. Text tokens measure 5.4 or more on paper in light and 8.0 or more in dark. `--control-line` is
3.4 to 4.8 against its backgrounds. `--line`, at 1.36 on light paper, is decorative only, which is correct.

**Semantics.** Success, warning and error are distinct, and state is always in words and symbols too. One clash: the
previewed node has a thick brown warning ring although nothing is wrong
([ws-chosen-en-1440-light](../evidence/phase-19.1/ws-chosen-en-1440-light.webp)).

**Dark mode** is a real palette, not an inversion ([home](../evidence/phase-19.1/home-1440-dark.webp),
[Explore](../evidence/phase-19.1/explore-1440-dark.webp)). One fault: the dialog backdrop mixes from `--ink`, which is light in
dark mode, so the page behind turns pale grey and glows
([map-dialog-768-dark](../evidence/phase-19.1/map-dialog-768-dark.webp)).

## 4. Layout

**Grid.** One centred 1,120 px column serves every page. Alignment to its left edge is strict and tidy. There is no second
structure: no wide area, side column or full-width band.

**Whitespace is left over, not placed.** Intros, guides and About fill the left 600 px and leave the right half blank
([about-1440-light](../evidence/phase-19.1/about-1440-light.webp)). In a list row, text ends near 910 px and the arrow
stands at 1,265 px, with nothing between. In the workspace, over 500 px of the right panel is blank before the start
([workflow-1440-light-full](../evidence/phase-19.1/workflow-1440-light-full.webp)), while the map beside it is cramped.

**Rhythm.** The home page stacks five sections with the same heading, the same right-hand link and the same gap
([home-1440-light-full](../evidence/phase-19.1/home-1440-light-full.webp)). Nothing speeds up, slows down or stands out.

| Width | Judgement |
| --- | --- |
| 320 | No overflow. The header takes 149 px, or 193 px in English, which is 30% of a 640 px screen |
| 390 | Sound single column. Six navigation links in two rows and a boxed theme menu outrank the content |
| 768 | Best proportioned: the column fills the screen and the rows balance. The map is hidden behind a button |
| 1440 | Tidy, with an empty right half on most first screens |
| 1920 | Same 1,120 px column as at 1440, 58% of the width, 400 px empty on each side |

At 1920 px the map panel stays 414 px wide
([workflow-1920-dark](../evidence/phase-19.1/workflow-1920-dark.webp)): the page most able to use the space gains only a taller map.
[guides-1920-light](../evidence/phase-19.1/guides-1920-light.webp) is two links on an empty sheet.

**Density on the way to work.** The workspace begins at 645 px at 1440 and 1,122 px at 390. Breadcrumb, metadata, title,
summary, path, collection, three buttons and a facts box come first.

## 5. Components

| Component | Judgement |
| --- | --- |
| Buttons | Clear primary, secondary and quiet levels, 44 px high. The secondary style is used for everything: copy, save, reset, zoom, steps, choices, chips. The workflow page shows two primary buttons for one task: go to the guide, then start |
| Cards | One recipe for paths and collections: white box, title, two or three lines, count, arrow. The card is the same for a path (ordered) and a collection (a set). Only the section heading, column count and wording mark a path; the order is not drawn |
| List rows | The best discovery pattern: scannable, with metadata in its own column. Every row is equal and the arrow suggests an external link |
| Inputs | Legible, labelled and strong in outline. The home search is the same field as any form; it has no presence as the main tool |
| Filters | The Explore panel is a full form with Apply and Clear before any result. Results start at 633 px of 900. Six native selects look like administration software |
| Tabs / chips | Domain links, applied filters and step rows are all the same outlined box, though they navigate, remove and preview |
| Navigation | Current page is clear. Language and theme sit beside the logo, before the main links, and the boxed theme menu is the heaviest thing in the header |
| Badges | Few, which is good. Metadata is plain text and does not need boxes |
| Tooltips | None seen except the native `title` on diagram labels. No need shown |
| Dialog | Works, with a sticky close button. See the dark backdrop above |
| Workflow nodes | States differ by border, tint, symbol and words: excellent. Type does not: a decision is the same rectangle as an action. At 0.6 zoom, usual at 1440 px, labels are about 10 px (short workflows such as `technical-blog` reach 18 px) and states under 9 px; in the phone dialog (0.44) about 7.5 px |
| Step list | Repeats the map directly below it as a stack of outlined buttons. A third list, "Các bước trong quy trình", follows the workspace |
| Progress | A native bar with "1/5 bước". Clear but anonymous, and unrelated to the path drawn beside it |
| Search results | A different design from the catalogue rows: 16 px titles, no domain colour, time or level ([search-1440-dark](../evidence/phase-19.1/search-1440-dark.webp)) |
| Empty, error, loading | Always offer a way on. Dashed box or plain text; loading is one line over a large blank box |

**Two visible slips.** The two links on the 404 page touch and read as one: "Về thư viện workflowKhám phá workflow"
([notfound-1440-light](../evidence/phase-19.1/notfound-1440-light.webp)). The English workspace shows the Vietnamese label
"Đã chọn" on a selected choice, because the text is in CSS (`workspace.css:72`).

## 6. Polish

- **Radius:** 8 px nearly everywhere, 12 px on the workspace. Consistent, and undistinguished.
- **Shadows:** none, except the preview ring. This suits an editorial direction, but then colour or scale must give depth.
- **Icons:** no set. Two arrow styles, a native disclosure triangle, typed `+`, `−`, `✓` and `×`. They differ in weight.
- **Illustration:** none.
- **Hover:** blue and underlined on rows; black, underlined and blue-edged on cards; underlined on chips. Every element answers,
  each in its own way. Map nodes, which are clickable, showed no change except the pointer.
- **Focus:** a 3 px ring with offset on every element tried. Clear and worth keeping.
- **Transitions:** zero in all measured states. Reduced motion is respected, but there is no motion to reduce. Completing a step
  or workflow has no visual moment ([ws-complete-1440-light](../evidence/phase-19.1/ws-complete-1440-light.webp)).
- **Third-party trace:** "React Flow" stands on an opaque patch in the map corner. Attribution may be required; the patch is not.

## 7. The symptoms, one by one

| Symptom | Present? | Where and why |
| --- | --- | --- |
| Generic template | Yes, strongly | Explore, collections, guides, saved. Default fonts, one blue, 8 px boxes. The home title partly escapes |
| Looks like ordinary documentation | Yes | Guides and About fully; Explore largely. The workspace does not: it is a tool |
| Weak visual hierarchy | Partly | The title is strong. Between title and body, levels are 1.13 apart or equal, and reversed on phones |
| Too many identical cards | Yes | [collections-1440-light-full](../evidence/phase-19.1/collections-1440-light-full.webp): 22 of one kind. Home has 10. Explore has none, but 30 identical rows |
| Needless borders | Yes | 52 bordered elements on Explore, 48 on the workflow page at a decision, 31 of them full boxes; 24 of those boxes are in the workspace. Boxes inside boxes: workspace, panel, canvas, node |
| Needless badges | No | Metadata is plain text. Do not add badges |
| Too much text | Yes | Home and collections: every item has a full description. Within a workflow step the text is the product and is justified |
| No focal point | Partly | Home and Explore have a title, not a focus: search, chips, topics and rows compete. A step in progress has a clear focus |
| No brand identity | Yes | No memorable element, no working logo system, no favicon, no typeface |
| Pages disconnected | Partly | One shell and one style. But a workflow looks different as a home row, a search result and a saved row, and nothing visual links a card to its map |

## 8. Root causes

1. **The type decision was never finished.** Three fonts were named and none shipped. This breaks Vietnamese titles, hands the
   voice to the operating system and removes the strongest brand tool a text product has.
2. **The core idea stops at the workspace door.** Watlas is about routes through work. Discovery shows titles and
   paragraphs, never shape, length or branches. So the site presents itself as a document list, and text must do all the selling.
3. **One treatment for every role.** A thin outline marks cards, inputs, choices, chips, panels and nodes; one blue marks links,
   actions, states and a domain. Surfaces 1.07 apart make outlines the only available tool. Uniformity replaced hierarchy.
4. **One layout for every task.** Reading, browsing, comparing and working share a 1,120 px column, which is too wide for
   prose, too repetitive for browsing and too narrow for the map.

Earlier phases rightly put correctness and accessibility first (see [UX_AUDIT](../UX_AUDIT.md)). No phase has yet set an art direction.

## 9. What works and must be kept

- Contrast, focus ring, 44 px controls, no horizontal overflow at any width, and layout shift of at most 0.02 in every measured state.
- State shown by word, symbol, line style and colour together.
- The two-column workspace: map beside the current step, with a sticky progress bar.
- Body size, line height and measure for long Vietnamese text.
- Warm paper, near-black ink and a designed dark palette.
- The serif title with a blue italic word: right idea, wrong font file.
- List rows with a metadata column, and plain metadata without badges.
- The three domain colours, and no decorative shadows or gradients.
- The connected-stops motif in the social images.

## 10. Issues

IDs are temporary. Severity: P0 critical, P1 major, P2 inconsistency, P3 optional. Direction is not a finished design.

| ID | Page / component | Category | Screenshot | Problem | User impact | Severity | Direction | Complexity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V-01 | Vietnamese `h1`, Windows | Typography | workflow-1440-light | Georgia lacks the Vietnamese Unicode block (U+1EA0–1EF9); eight detach their accent, the rest change font. 70 of 138 pages have a detached accent | Titles look misspelled; trust falls | P0 | Ship a display face with full Vietnamese, or use a fallback that has it. Test all marked letters | M |
| V-02 | All text | Typography | home-1440-light | Declared fonts never load; the voice depends on the system | No recognisable typography | P1 | Decide faces, licence, subset and payload once; ship few weights | M |
| V-03 | All discovery pages | Brand | explore-1440-light | No distinctive element outside the home title | Site is hard to remember or tell apart | P1 | Build identity from the route idea, starting with the social-image motif | L |
| V-04 | Home, Explore, collections | Brand | home-1440-light-full | The map and branches are never shown before a workflow opens | Visitors may take it for a set of articles | P1 | Show real workflow shape on entry, derived from graph data | L |
| V-05 | Headings, rows, cards | Typography | collections-390-light | 28, 24.8 and 22 px at one weight; equal at 768 px; reversed on phones | Sections are hard to scan | P1 | Fewer levels, larger steps, contrast by face or weight as well as size | M |
| V-06 | Collections, home | Components | collections-1440-light-full | 22 cards of one design; path cards look like set cards | 22 equal cards do not help to choose; order can be missed | P1 | Separate forms for ordered path and set; vary weight; shorten text | M |
| V-07 | Map in workspace | Layout | workflow-1920-dark | 414 px panel at 1440 and 1920; at 1440 px labels are about 10 px in most workflows, states under 9 px | The key object is the hardest to read | P1 | Give the workspace its own wider layout; treat the map as the hero | L |
| V-08 | Explore | Hierarchy | explore-1440-light | Form with Apply comes first; results at 633 px | Browsing feels like filling a form | P1 | Compact filter bar; bring results into the first screen | M |
| V-09 | Whole site | Colour | domain-1440-light | One blue for links, actions, state, focus, the Development domain and the title accent | Colour gives no direction | P1 | Reserve the accent for action; separate the domain and state roles | M |
| V-10 | Phone header | Layout | home-390-light | 149 px, up to 193 px, with six links and a boxed menu | Content is pushed down | P1 | Fewer visible links; move language and theme to a secondary place | M |
| V-11 | Cards, panels, workspace | Components | ws-step-1440-light | Outlines nest up to four deep; surfaces differ by 1.07 | Visual noise; no depth | P2 | Clearer surface tones and spacing; outlines for controls only | M |
| V-12 | All pages at 1440 and 1920 | Layout | guides-1920-light | One column; empty right half; 1920 gains nothing | Pages look unfinished | P2 | Page types with their own grid: reading, browsing, working | L |
| V-13 | Logo | Brand | home-1440-light | Placeholder mark without the described nodes; no favicon link | No identity in tabs or at small sizes | P2 | Draw a proper mark and outlined wordmark; derive the favicon | M |
| V-14 | Map nodes | Components | ws-decision-1440-dark | A decision has the shape of an action | Branch points do not stand out | P2 | Distinct shape or marker for decisions, not colour alone | S |
| V-15 | Workspace | Components | workflow-1440-light-full | Steps appear as map, button list and a further list | Duplication and weight | P2 | One visual primary; lighter list. Keep the accessible and no-script versions | M |
| V-16 | Workflow header | Hierarchy | workflow-1440-light | Eight items and two equal primary buttons before the work | No single starting point | P2 | One primary start; group context as secondary | M |
| V-17 | Rows: home, search, saved | Consistency | search-1440-dark | Three designs for one object | A workflow is not recognised across pages | P2 | One workflow item with compact and full variants | M |
| V-18 | Guides index, home guides | Consistency | guides-1920-light | Blue underlined 28 px titles; bold 16 px on home | Unrelated look for the same links | P2 | One document-link style | S |
| V-19 | English workspace | Consistency | ws-chosen-en-1440-light | Vietnamese "Đã chọn" on the English page | Text not understood | P2 | Move the label from CSS to localized text | S |
| V-20 | 404 | Components | notfound-1440-light | Two links touch and read as one | Unclear way out | P2 | Space or stack them; give the page a brand moment | S |
| V-21 | Dialog, dark | Colour | map-dialog-768-dark | Backdrop is lighter than the page | Glare; focus goes to the edges | P2 | Dark scrim in both themes | S |
| V-22 | Previewed node | Colour | ws-chosen-en-1440-light | Warning colour marks a neutral preview | Suggests an error | P2 | A neutral or accent marker that differs from current | S |
| V-23 | My workflows, empty | Components | saved-empty-1440-light | Three headings with "(0)" and one line each | An empty form, not an invitation | P2 | One guided empty state until there is data | S |
| V-24 | Completion | Polish | ws-complete-1440-light | Same look as any step; half the panel blank | No sense of achievement | P3 | A quiet finish that shows the route taken | M |
| V-25 | Icons, arrows | Polish | home-1440-light-full | Two arrow styles and typed symbols | Unfinished feel | P3 | Small icon set with one stroke; no external-link arrow for internal links | S |
| V-26 | Hover and motion | Polish | home-1440-light-full | Hover differs by element, absent on nodes; no transitions | Interface feels static | P3 | One hover rule; brief motion for state change only, reduced-motion safe | S |
| V-27 | Page end | Layout | home-1440-light-full | No footer | Pages stop abruptly | P3 | Small footer with brand, licence and secondary links | S |

Order suggested: V-01 and V-02 first, since every later judgement depends on the font. Then V-03, V-04, V-07 and V-09, which set
the direction. V-19, V-20 and V-21 are small and need no direction.

## 11. Limits

- Windows only. The fonts and the P0 defect may differ on other systems.
- Hover and focus were tried on a few elements in the light theme, not on every control; their images are not kept as evidence.
- Contrast was computed from tokens, not from every rendered pair. Animation, print and forced colours were not judged.
- Whether visitors find Watlas generic, or misread it as a set of articles, is untested.
