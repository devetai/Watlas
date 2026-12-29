# Competitive design research, Phase 19.1

Accessed: 29 December 2026. Input for the art direction in Phase 19.2. Principles only: nothing here is a
design to copy, and no third-party screenshot or asset is stored in this repository.

## Summary

- Every product observed has one recognisable visual idea. Watlas has a sound structure but no such idea
  outside the small W mark. That, more than any single color or font, is the likely source of "generic" (Hypothesis).
- The products closest to Watlas (n8n, React Flow, and parts of Linear and Mintlify) use the flow diagram
  as the picture. Watlas owns 100 real diagrams and shows one only after a reader opens a workflow.
- Before any art direction: on the audited Windows machine the serif headline breaks Vietnamese. "phần mềm" is
  drawn with the grave accents floating beside the letters, and 60 of the 100 workflow titles contain an affected letter.
- The site policy blocks web fonts and image files today, even from the same origin. A new typeface or
  image is therefore a policy and budget decision, not only a visual one.

## Method and limits

A fresh headless Chrome (Playwright, `channel: "chrome"`), 1440 × 900, `en-US`, no login, opened two pages per product.
Each page was captured at the top and after one 1,100 px scroll, viewed, and measured with computed styles.
A second pass measured the home page in two settings: light with normal motion, and dark with reduced motion.
A third pass hovered one large link and pressed Tab twice on the content page. Hover changes are reported only where
one was measured: Raycast, Mobbin, n8n, React Flow and GitBook had no matching link, Notion and Framer showed no change.

- **Observed** means seen in those captures or measured. **Hypothesis** means a judgement about effect; no reader was studied.
- One moment, one width, one machine. Sites run experiments and may differ tomorrow. Mobile was not captured.
- Cookie banners were left untouched and covered part of some pages. Some lazy media had not loaded: the second
  Vercel home capture shows a broken image, and the n8n template page shows an empty area where a preview may belong.
- Products behind a login were not opened. Nothing here describes the Linear, Notion, Raycast, n8n or Framer applications.
- Transition times were read from styles. How an animation feels was not judged from still images.
- No bot protection was met. Read.cv was closed; see its section.

## Measurements

Home page unless the row says otherwise. "Main width" is the most frequent wide container, not a design token.

| Product | h1: font, size / line height, weight | Text sizes seen most | Main width | Page and accent colors |
| --- | --- | --- | --- | --- |
| Linear | Inter Variable, 44 / 44, 590 | 18, 15 px | 1344 px | Near black `#08090a`, white pill button |
| Raycast | Inter, 64 / 64, 600 | 14, 16 px | Not measured | Near black `#07080a`, red light effect |
| Vercel | Geist Sans, 64 / 64, 400 | 24 px | 1392 px | `#fafafa`, black; pure black in dark |
| Mintlify | Arizona Flare (serif), 50 / 52, 400 | 14, 18 px | 1088 px | White, black button, green |
| Mobbin | Saans, 80 / 80, 652 | 24, 44, 16 px | 1045 px | White, black pill; color comes from content |
| Notion | Die Grotesk, 80 / 80, 500 | 16 px | 1252 px | White, black; blue `#0075de` in templates |
| Stripe | Söhne, 48 / 55, 300 | 16, 22 px | 1232 px | White, violet `#533afd`, one large color wave |
| n8n | Baumer Uniwidth, 64 / 54, 500 | 16 px | 1392 px | `#fafafa`, pink `#ffbcca`, dot grid |
| React Flow | "Dapper", 60 / 60, 900 | 16 px | 1260 px | White, pink `#ff0073`, dot grid |
| GitBook | General Sans, 90 / 90, 700 | 16, 18 px | Not measured | White, orange, one drawn ribbon |
| Framer | GT Walsheim, 54 / 54, 500 | 12, 18 px | 1200 px | Black, white button, blue glow |
| **Watlas** | Georgia (fallback), 80 / 88, 500 | 14, 16, 15 px | 1120 px | `#f7f7f2`, blue `#2855c5` |

Content pages set a quieter headline than the home page in eight of eleven products: Vercel templates 48 px,
n8n workflows 56, Notion templates 54, React Flow examples 36, Stripe docs 32, Linear docs 40, GitBook docs 30, Framer templates 30.
Watlas uses 64 px on content pages.

| Home page, first 5 s | Transfer | Distinct hosts | Elements with inline style | Animations running: normal, reduced motion |
| --- | --- | --- | --- | --- |
| Linear | 2,964 KB | 6 | 398 | 3, 1 |
| Raycast | 3,443 KB | 5 | 752 | 6, 15 |
| Vercel | 2,833 KB | 4 | 84 | 0, 0 |
| Mintlify | 2,904 KB | 26 | 168 | 8, 4 |
| Mobbin | 7,547 KB | 4 | 638 | 9, 1 |
| Notion | 2,292 KB | 7 | 443 | 2, 0 |
| Stripe | 2,104 KB | 6 | 220 | 3, 4 |
| n8n | 2,950 KB | 7 | 587 | 1, 0 |
| React Flow | 1,358 KB | 2 | 120 | 4, 4 |
| GitBook | 1,850 KB | 32 | 1,346 | 15, 0 |
| Framer | 3,526 KB | 35 | 2,156 | 16, 16 |
| **Watlas** | 295 KB | 1 | 0 | 0, 0 |

The Watlas row comes from the local server, so its transfer is not directly comparable to a hosted site. The host count may
include one entry for `data:` addresses. An animation that keeps running under reduced motion is not proof of an
accessibility fault: its kind was not identified.

## Products

### Linear — [home](https://linear.app/), [docs](https://linear.app/docs)

- **Hierarchy and type:** short left-aligned headline, two buttons, then the product itself. Section headings put the claim in
  white and the explanation in gray at the same size, so one heading carries two levels.
- **Color and density:** almost monochrome; small icons bring the color. Large empty areas alternate with a dense product view.
- **Navigation:** docs use a grouped side column with icons, 14–16 px text, and a fixed footer group.
- **Content and diagrams:** docs start with cards of equal size. The home page draws intake, plan, build and review as four
  boxes joined by arrows: a process told as a line drawing.
- **Interaction:** the docs card changes background and border on hover. Keyboard focus is a 1 px violet outline.

### Raycast — [home](https://www.raycast.com/), [store](https://www.raycast.com/store)

- **Hierarchy and type:** centered headline, one download action. The store page gives the first 558 px to an icon collage before its title.
- **Color:** near black with one red diagonal light that returns on both pages. Extension icons carry the rest.
- **Navigation:** floating header. The store search field shows its keyboard shortcut.
- **Content and density:** store entries show icon, name, author, install count and one button in a stable order.
- **Storytelling:** a working-looking clipboard window demonstrates the claim instead of describing it.
- **Interaction:** transitions of 0.15–0.3 s are set on most links.

### Vercel — [home](https://vercel.com/), [templates](https://vercel.com/templates)

- **Hierarchy and type:** the strongest typographic restraint of the set: weight 400 at 64 px with −3.84 px letter spacing.
- **Color and density:** gray scale, no accent on the first screen. The mark is the only picture in the home hero.
- **Navigation:** sticky header; templates place search and filters beside the title, not below it.
- **Content:** three equal columns; every card is a picture, a title and up to two lines. Pictures come from the item itself.
- **Interaction:** card background shifts from white to light gray; 2 px blue focus outline. Light and dark both follow the system.

### Mintlify — [home](https://www.mintlify.com/), [docs](https://www.mintlify.com/docs)

- **Hierarchy and type:** a serif headline with sans-serif text, the same pairing idea that Watlas has, but with a chosen and
  delivered typeface.
- **Color:** green is used for meaning (active page, live numbers) and in one field of fine lines behind the product view.
- **Navigation:** docs combine tabs, side column and a search field with shortcut.
- **Content and diagrams:** section title in a narrow left column, content on the right. Each docs card has a small drawing of
  what the page does, including a miniature flow diagram. These drawings make a plain card grid easy to tell apart (Hypothesis).
- **Interaction:** the small drawing scales by 4% on hover. Home and docs change with the system's dark setting (home measured).

### Mobbin — [home](https://mobbin.com/), [screens](https://mobbin.com/explore/web/screens)

- **Hierarchy and type:** 80 px centered headline with app icons set inside the sentence.
- **Color:** white and black interface; all color comes from the collected screens.
- **Navigation and content:** categories first, then three groups per category, each with a picture, a name and a count, then "See more".
- **Density:** pictures large, text minimal. Without a login the page is an index, not the full library.
- **Interaction:** 0.15 s transitions; no visible focus outline was measured on the second Tab stop.

### Notion — [home](https://www.notion.com/), [templates](https://www.notion.com/templates)

- **Hierarchy and type:** centered 80 px headline, two buttons, then a product window on a painted green and orange background.
- **Content:** the template page opens with editorial features of different sizes ("How restaurants run on Notion"), not with a uniform
  grid. A second level of navigation separates the marketplace from the product site.
- **Color and density:** soft gray panels without borders; blue is kept for actions in the templates area.
- **Storytelling:** examples are named after a situation. Moving scenes have a visible pause button.
- **Interaction:** 2 px blue focus outline.

### Stripe — [home](https://stripe.com/), [payments docs](https://docs.stripe.com/payments)

- **Hierarchy and type:** weight 300 at 48 px; the first sentence is dark and the rest lighter, all within the h1.
- **Color:** one large wave of orange, pink and violet against white. Below it, thin vertical lines hold a strict grid.
- **Navigation:** docs change character completely: system fonts, two header rows, deep side column, no decoration.
- **Content:** docs cards contain a linked title and two lines, grouped in tabs such as "Most popular" and "Online".
- **Lesson:** marketing and working pages may differ in volume while color and structure keep them related.
- **Interaction:** docs links change color on hover in 0.1–0.24 s.

### Read.cv — closed

[read.cv](https://read.cv/) answered with status 402 and the text "This deployment is temporarily paused". The
[IndieWeb wiki](https://indieweb.org/Read.cv) records that the service closed on 16 May 2025 after its team joined Perplexity;
search results for [TechCrunch's report](https://techcrunch.com/2025/01/17/perplexity-acquires-read-cv-a-social-media-platform-for-professionals/)
agree on the acquisition, but the article itself could not be opened. Neither source describes the visual design.
Hierarchy, type, color and interaction: **not observable**. From general knowledge, not observed: it was known for quiet,
text-led profile pages. No principle below depends on it.

### n8n — [home](https://n8n.io/), [workflows](https://n8n.io/workflows/), [one template](https://n8n.io/workflows/6270-build-your-first-ai-agent/)

- **Hierarchy and type:** very tight 64 / 54 headline. Labels, menus and buttons use uppercase monospace.
- **Color:** light gray, dot grid and one pale pink; dark panels are kept for the workflow canvas.
- **Navigation:** the workflow page is a search field with category buttons. Connector lines run from the field to the page
  edges, which makes the search part of a diagram.
- **Content:** a template page keeps facts (author, date, category) in a side column and explains "How it works" before setup.
- **Diagrams:** the home page shows a small workflow drawing itself inside a dark panel, with a person and a job title beside it.
- **Lesson:** the closest neighbor in subject. Its catalogue cards show app icons and an author, not the shape of the workflow.

### React Flow — [home](https://reactflow.dev/), [examples](https://reactflow.dev/examples), [one example](https://reactflow.dev/examples/nodes/custom-node)

- **Hierarchy and type:** the hero is a live diagram: three inputs joined to an output. The page contained four React Flow instances.
- **Color:** one pink, a dot grid, dark mode follows the system.
- **Navigation:** side column of examples; the example page places the diagram directly after two or three lines of text.
- **Content:** example cards show a miniature of the diagram itself, then category, title and one line.
- **Interaction:** the canvas has zoom controls, a minimap and dashed edges. Focus outline is the browser's own.
- **Lesson:** a miniature diagram is enough to tell many entries apart. This is directly relevant to Watlas.

### GitBook — [home](https://www.gitbook.com/), [docs](https://gitbook.com/docs)

- **Hierarchy and type:** the largest headline of the set, 90 px, centered.
- **Color and storytelling:** one drawn orange ribbon crosses the hero and returns, cropped, in a corner of the docs.
- **Navigation:** tabs and side column; the docs home asks "What are you trying to do?" above everything else.
- **Content:** three cards answer "How do you want to work?", each followed by direct links. Links have an orange underline.
- **Interaction:** 26 animations existed on load in normal mode, none ran under reduced motion.

### Framer — [home](https://www.framer.com/), [templates](https://www.framer.com/marketplace/templates/)

- **Hierarchy and type:** left-aligned 54 px headline, then a large product panel on black.
- **Color:** black, with a blue glow around the main field; the gallery supplies the rest.
- **Navigation:** the gallery prints its categories as ten small text columns, so 40 links use about 130 px of height.
- **Content and density:** four columns of pictures; name, author and price in one line.
- **Interaction:** 0.15 s transitions on most links. The page set the most inline styles and used the most hosts of the set.

## Comparison with Watlas

| Area | Observed in the set | Observed in Watlas | Reading |
| --- | --- | --- | --- |
| Visual idea | One per product: ribbon, wave, triangle, dot grid, light | Only the W mark. No image file in any of the 246 measured states; the map is the only drawing | Main gap |
| Headline type | A deliberately named typeface on all eleven home pages | Declared fonts are not shipped; Georgia and Times New Roman are mixed | Defect, see below |
| Scale | Content pages mostly 30–56 px | 64 px on content pages, 80 px at home | Loud where work starts |
| Catalogue | Picture, icon or miniature per entry, except Stripe docs | Title, text and metadata, the same shape 100 times | Hard to tell apart (Hypothesis) |
| Search | Next to the title or in the header on content pages | Home: under the introduction, clear. Explore: a boxed form with two buttons | Home good, Explore heavy |
| Containers | Areas, spacing or pictures separate content | Entry lists use lines. The workflow page at a decision has 31 fully outlined elements, 24 in the workspace | Outlines carry too much |
| Diagram | Hero (React Flow, n8n), card (React Flow, Mintlify) | Inside the workspace at 0.6 zoom, beside the current step | Best asset, hidden |
| Motion | 0.1–0.3 s color changes | No transition in any measured state | Calm, but state changes are abrupt |
| Themes | Three of eleven home pages changed with the system setting (Vercel, Mintlify, React Flow) | Both themes complete | Ahead |
| Weight and privacy | 1.4–7.5 MB, 2–35 hosts, frequent cookie banners | One host, no banner | Ahead |

What is already good and should survive:

- The warm paper background and serif headline are not the usual look of this set: only Mintlify uses a serif headline.
- The list layout of [Explore](../evidence/phase-19.1/explore-1440-light.webp) puts metadata in its own column and is easy to scan.
- [The decision step](../evidence/phase-19.1/ws-decision-1440-light.webp) keeps map, position and choice on one screen. No public page in the
  set offered the reader a guided run through a diagram.
- Focus is a 3 px outline, wider than every visible outline measured in the set (one Tab stop per site).

What looks generic, with evidence:

- [Home](../evidence/phase-19.1/home-1440-light.webp) contains a headline, a field, filter buttons, links and rows. Hide the logo and
  it could be any documentation index.
- [Collections](../evidence/phase-19.1/collections-1440-light.webp) presents an ordered path of seven or eight workflows in the same
  outlined card as an unordered collection. The order, which is the point of a path, is not drawn.

### Defect: Vietnamese headline on Windows (P0, complexity S for an interim repair, M for a shipped font)

Observed: in [the workflow page](../evidence/phase-19.1/workflow-1440-light.webp) and
[on a phone width](../evidence/phase-19.1/workflow-390-light.webp), "phần mềm" is drawn as if written "phâ`n mê`m".
Chrome reports two fonts in that one headline: Georgia for 36 glyphs, Times New Roman for 2. The page text is correctly composed Unicode.

Cause: Georgia has no ơ, ư or any letter of the Vietnamese Unicode block (U+1EA0–1EF9). For ằ ắ ầ ấ ề ế ồ ố and their capitals the browser uses a Georgia base and a
separate accent, which measures half an em wider than ă â ê ô. Letters such as ỗ come from Times New Roman instead. Of 100 Vietnamese workflow titles, 60 contain an
affected letter. Not verified: macOS, iOS, Android and other Windows versions of Georgia.

## Principles that fit Watlas

1. **One visual idea, repeated with discipline.** GitBook's ribbon and Vercel's triangle work through repetition, not effects.
   Watlas needs one idea that can appear at home, in a list row, on a path and at completion.
2. **Let the content draw the picture.** Vercel, React Flow and Mobbin take card pictures from the item. For Watlas this means the graph.
   It needs no photographs, no illustrator per entry and no translation.
3. **Two volumes, one system.** Like Stripe and Linear, home and collections may be expressive; the workspace and lists should be quiet.
   A smaller headline on working pages gives the step more room.
4. **Say two things in one heading.** Linear and Stripe use tone, not another size, for the second thought. This suits Vietnamese
   titles, which tend to be long, provided the lighter tone keeps text contrast.
5. **Show structure through position before drawing a box.** Mintlify's side title and Watlas's own metadata column do this. Keep
   outlines for things a reader can operate.
6. **Name entry points after situations.** Notion and GitBook lead with a goal. Watlas already has reviewed goals and collections to use.
7. **Short, purposeful feedback.** Color or border changes of about 0.1–0.2 s for hover, choice and completion, removed under reduced motion.
8. **Color carries meaning.** Mintlify uses green for active and live. Watlas has domain colors, but they appear only in small labels.

## Principles that do not fit

| Principle | Seen in | Why not in Watlas |
| --- | --- | --- |
| Dark, glowing stage | Raycast, Framer, Linear | Reading long instructions is the work; both themes are required; the result would look like its models |
| Large canvas, video or 3D hero | Raycast, Notion, Stripe, React Flow | Home JavaScript is limited to 92 KiB and page CSS to 8 KiB, compressed; it also delays search |
| Live diagram in the home hero | React Flow | React Flow belongs to the workflow page (200 KiB limit). A static drawing gives the same signal |
| Screenshot gallery | Mobbin, Framer, Vercel | Workflows have no screens to show; invented pictures would add weight, translation work and no information |
| Very tight headlines | n8n (0.85), many at 1.0 | Vietnamese stacks accents above and below. In Georgia, ẫ above ặ or g needs 1.07 em; with capitals 1.11 em |
| Strong negative letter spacing | Vercel (−0.06 em) | Watlas already uses −0.04 em; accents of neighbors come closer. Test real titles before going tighter |
| Uppercase monospace labels | n8n | Accented capitals are taller and denser; the chosen font must first prove full Vietnamese coverage |
| Logo walls, live counters, install counts | Most home pages | Watlas has no such evidence and must not invent it |
| Assistant field as the main entry | GitBook, n8n, Mintlify | No such feature is in scope; a static site has none to offer |
| Animated story while scrolling | Framer, GitBook | Conflicts with calm reading; needs script and inline styles |

### Constraints the art direction must respect

- **Policy.** `scripts/quality/static-headers.mjs` sets `default-src 'none'` and names neither fonts nor images. Self-hosted fonts and
  image files are blocked until someone extends it on purpose. Style attributes in HTML are blocked, and so is every other origin.
- **Possible without a policy change:** SVG written into the page with presentation attributes or classes, and CSS drawing without image files.
  React may set styles through the DOM, as the diagram does today.
- **Budget.** `scripts/quality/scale-budgets.mjs`: HTML 18 KiB per page, Explore 9.5 KiB, CSS 8 KiB per page and 12 KiB in total, all compressed.
  Thirty different drawings on Explore must be measured before they are promised. Fonts have no budget yet.
- **Language.** A font is acceptable only after a test with every Vietnamese letter, both cases, in every weight used.

## Where Watlas can be distinctive

**Position (proposal):** the set sells tools, collects pictures or documents a product. Watlas can be the place that shows how work is
done, including where it branches. Its name already means an atlas, so a map language is earned, not applied.

**The workflow map as signature.** Each workflow has a real, deterministic graph with steps, decisions and an end. A small static drawing of
that graph could serve as its emblem:

| Place | What the drawing does | Information gained |
| --- | --- | --- |
| Explore row | Replaces nothing; sits beside the title | Length and number of branches before opening |
| Workflow title | Larger version of the same shape | Links the entry to the workspace map |
| Learning path | Seven or eight stations on one line | Order, which is missing today |
| Saved work | Completed part filled | Progress at a glance |
| Completion | The route actually taken | A result that belongs to this reader |

Why this is hard to imitate: the shape comes from reviewed content, not decoration. n8n shows app icons on its catalogue cards, and React
Flow's miniatures illustrate features of a library. Neither shows how a person proceeds (Observed on the pages visited only).

Risks to test in Phase 19.2:

- The graphs are less varied than the idea needs. Measured from `content-release/`: 99 of 100 have exactly one decision, 88 have
  8 to 11 nodes, and there are 32 different shapes; the largest group shares one shape 18 times. So the graph can be a common
  visual language that shows length, branch position and progress. It cannot identify a workflow on its own. Draw all 100 first.
- At row size the drawing is a sign, not a readable diagram. It must be hidden from assistive technology and its facts given as text.
- A map theme can become costume. Avoid compasses, contour lines and paper texture; use only marks that mean something.
- A dot grid and pink accent would point to n8n and React Flow. Avoid both as the signature.

**Second opportunity: Vietnamese typography as craft.** All observed pages were in English. A typeface chosen for Vietnamese and set with
room for its accents would be a visible sign of care, and it would repair the defect above. Whether readers notice it is a hypothesis.

## Questions for art direction

1. Should the workflow graph become the signature of the whole site, or stay a tool inside the workspace?
2. Keep the serif headline? If yes, may the project ship one self-hosted Vietnamese font, extend the policy and set a font budget?
   If no, a safe system font repairs the headline at once but gives up part of the editorial character.
3. How far may home and collections differ in volume from the workspace?
4. Should domain colors grow from label text to a real part of the drawing, or should one Watlas color lead everywhere?
5. How much motion fits "calm": none, state feedback only, or also a single drawn route on completion?
