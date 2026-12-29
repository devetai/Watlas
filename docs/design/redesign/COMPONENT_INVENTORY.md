# Component inventory — Phase 19.1

What the interface is built from at `c38bc8d`, and how risky each part is to restyle. Counts come from
searches over `apps/web/src`, `packages/diagram/src` and `packages/design-system`, and from the built
site. Everything here is Observed unless it says Hypothesis. What must survive a redesign is in
[FEATURE_PRESERVATION](FEATURE_PRESERVATION.md).

Coupling: **none** = text and links only; **reads** = shows catalog, session or stored data; **writes** =
changes a session, storage, the address or the focus. Risk is the chance that restyling breaks behaviour
or a gate, not the amount of work.

## Summary

- One layout, 14 page files (12 with their own route pattern under `[locale]`, plus `/` and 404),
  8 Astro components, 11 React components in the app and one in the diagram package.
- Seven stylesheets and three scoped `<style>` blocks. They define 112 class names of our own, plus
  overrides for 5 React Flow classes. Only 5 of the 112 come from the design system: `.button`,
  `.primary`, `.quiet`, `.sr-only` and `.skip`. It has nothing for layout, cards, lists or fields.
- Styling is plain CSS with custom properties. Tailwind, Radix and Lucide, named in
  [ARCHITECTURE](../../architecture/ARCHITECTURE.md) line 5, are not installed.
- What is good: every `var()` resolves, colours are tokens with a value for both themes, spacing is nearly
  all on the scale, and one `.button` class serves every button.
- What is missing: tokens for type, weight, elevation, motion, layer, width and control height, and
  primitives for card, list, chip, field, notice and page heading.

## Layout

| Part | Renders | Props | Coupling | Styles | Risk |
| --- | --- | --- | --- | --- | --- |
| `layouts/Shell.astro` | `<head>`, skip link, header (brand, language switch, theme, navigation), `<main>`, load error. No footer | `locale, title, summary, errorPage, image, structured` | Reads release policy, language pairs, stored theme (inline script, line 57) | tokens, primitives, `site.css` | High: every page; a change to the inline script changes its reviewed hash |

## Pages

All are static Astro. "Island" means React with `client:load`; no other directive is used. Every page also
carries the `Theme` island.

| Page file | Renders | Islands | Risk |
| --- | --- | --- | --- |
| `pages/index.astro`, `[locale]/index.astro` | `Home` | GlobalSearch | High |
| `[locale]/explore/index.astro`, `explore/[domain].astro`, both `page/[page].astro` | `ExplorePage` | Explore | High: smallest HTML headroom |
| `[locale]/collections/index.astro` | Learning paths and collections as cards | – | Low |
| `[locale]/collections/[id].astro` | Heading, ordered or plain list, editorial text, related cards | CopyLink | Medium |
| `[locale]/guides/index.astro` | `.document-list` with a scoped override | – | Low |
| `[locale]/guides/[id].astro` | Article and closing links | – | Low |
| `[locale]/workflows/[id].astro` | Crumbs, metadata, actions, facts, workspace, static steps, rights, related | Bookmark, CopyLink, Workspace | Very high |
| `[locale]/my-workflows/index.astro` | Heading and dashboard | MyWorkflows | High |
| `[locale]/about/index.astro` | `AboutVi` or `AboutEn` | – | Low |
| `404.astro` | One page for all languages, in Vietnamese with an English line | – | Low |

## Astro components

| Component | Renders | Props | Used by | Coupling | Styles | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| `Home` | Intro, search, domains, topics, featured, paths, collections, guides | `locale` | Two home pages | Reads; an unknown featured ID stops the build (line 22) | `site.css` | High: `site.css:193` depends on its section order |
| `ExplorePage` | Intro, domains, first 30 entries, pagination | `locale, domain, page` | Four Explore pages | Reads | `site.css` | High |
| `DomainLinks` | Domain chips with counts | `locale, current, page` | Home, ExplorePage | Reads; `Explore` rewrites the links by position | `site.css` | High for its size |
| `CollectionList` | Card grid | `locale, collections` | Home, both collection pages | Reads | `site.css` | Low |
| `EditorialSections` | Headed paragraphs and links | `locale, sections` | Collection, guide | Reads | `.guide-article` | Low |
| `Metadata` | Domain, minutes, difficulty | `locale, domain, minutes, difficulty` | Workflow page only | Reads | `.metadata` | Low |
| `AboutVi`, `AboutEn` | Article text | `title, summary, workflows, collections` (`all` in English) | About | None; anchors `giay-phep` and `license` are link targets | `.guide-article` | Low |

## React components

| Component | Renders | Main props | Used by | Coupling | Styles | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| `Theme` | Label and native select | `locale` | Shell | Writes theme; rewrites `header a[hreflang]` (line 28) | `.theme` | Medium |
| `GlobalSearch` | Field, resume link, results, empty, error | `locale, untranslated` | Home | Writes address and focus; reads progress | `site.css` | High |
| `Explore` | Filter form, chips, results, pagination | `locale, initialDomain, page, total` | ExplorePage | Writes address and focus; edits DOM outside itself (line 111) | `site.css` | High |
| `DiscoveryList` | `ul` or `ol` of workflow rows; server-rendered in pages, live in Explore | `locale, workflows, empty, ordered` | Home, Explore, collection, workflow | Reads | `.catalog`, `.entry` | Medium: the most repeated element |
| `Workspace` | Progress bar, map or dialog, step, choices, checklist, completion | `locale, data, outputs, next` | Workflow page | Writes session through `workflow-core` and `useSession` | `workspace.css` | Very high |
| `Content` | Normalized blocks: headings, lists, code, notes | `blocks, locale` | Workspace | Reads; never raw HTML | `workspace.css` | Medium |
| `MyWorkflows` | Up to five sections of rows, undo, jump links | `locale, workflows` | Dashboard | Writes progress, bookmarks, focus | `my-workflows.css` | Very high |
| `BackupPanel` | Export, import, review | `locale, workflows, unusable, unchecked, message, setMessage, onImported` | MyWorkflows | Writes | `my-workflows.css` | High |
| `Bookmark` | Toggle, status, warning | `locale, workflowId, title, onRemoved` | Workflow page, MyWorkflows | Writes bookmarks | `bookmark.css` | Medium |
| `CopyLink` | Button, status, fallback field | `locale` | Collection, workflow | None (clipboard) | `bookmark.css` | Low |
| `Titled` | Sentence with a marked foreign title | `text, workflow` | MyWorkflows, BackupPanel | None | – | Low |
| `WorkflowDiagram` (`packages/diagram`) | React Flow canvas, zoom, step list | `locale, workflow, session, view, onPreview, overview` | Workspace | Reads; reports only through `onPreview` | React Flow `style.css`, `diagram.css` | Very high |

Hooks without markup: `useSession` (session, tabs, failed saves) and `useDiscoverySearch` (search states).

## Stylesheets

| File | Lines | gzip alone | Holds |
| --- | ---: | ---: | --- |
| `design-system/tokens.css` | 34 | 515 | 28 custom properties |
| `design-system/primitives.css` | 61 | 953 | Reset, `h1`, `h2`, `.button`, `.sr-only`, `.skip`, motion |
| `web/src/site.css` | 194 | 2,771 | Header, pages, lists, cards, filters |
| `web/src/components/workspace.css` | 143 | 1,720 | Workspace, dialog, step content |
| `web/src/components/my-workflows.css` | 50 | 799 | Dashboard and backup |
| `web/src/components/bookmark.css` | 6 | 212 | Save and copy |
| `diagram/src/diagram.css` | 93 | 949 | Nodes, controls, step list |
| React Flow `style.css` | vendor | 3,324 | Canvas; its `base.css` is 2,772 |
| Scoped blocks: workflow page, guide, guides index | – | 361, 135, 109 | One page each |

The build makes two files. `Shell` (3,504 bytes by the same measure) loads on every page and contains the
dashboard styles too. `_id_` (4,602) loads only on the 113 workflow pages.

Main classes by group:

- **Header:** `bar brand mark header-tools main-nav theme theme-label wrap`
- **Page headings:** `intro home-intro home-how page-intro compact-intro explore-intro about-title section-heading
  back crumbs`
- **Lists:** `catalog numbered entry metadata steps static-steps document-list document-meta saved-list saved-row`
- **Cards and boxes:** `editorial-grid editorial-card collection-meta overview-facts discovery-empty backup-plan
  code-block`
- **Search and filters:** `global-search search-row search-results discovery-filters advanced-filters facet-grid
  facet filter-actions applied-filters explore-results result-count explore-pagination domain-links topic-links
  resume`
- **Workspace:** `workspace` and its `-loading -bar -status -progress -actions -notice -warning -grid -map -guide
  -hint -unsaved`, `step-kind step-content step-nav step-next choices choice completion-list completion-links
  skip-map`
- **Diagram:** `watlas-diagram diagram-canvas diagram-label diagram-state diagram-controls diagram-steps still
  active completed inactive preview terminal`

`explore` (Explore.tsx) and `global-search-results` (GlobalSearch.tsx) appear in markup without any style;
the scale test uses the second one.

## Token gaps

**Unused:** `--error` and `--space-9` have no use. Errors use `--warning` (`site.css:125`,
`workspace.css:45`), so failure and caution look the same.

**Missing scales:**

| Missing | Evidence |
| --- | --- |
| Type sizes | 12 different `font-size` values in 39 declarations, plus 8 `font` shorthands. The browser computes 26 different sizes over the 246 captured states |
| Weights | 400, 500, 600, 650, 750. The declared fonts are not shipped, so what 650 and 750 show depends on the reader's system font |
| Letter spacing | `-.03em`, `-.04em`, `-.055em`, tuned to no known font |
| Line height | `1.65 1.4 1.35 1.3 1.2 1.1 1 26px` |
| Elevation | None. One `box-shadow` exists and it is a ring (`diagram.css:43`) |
| Motion | No transition or animation of our own; no duration or easing token. The reduced-motion rule exists (`primitives.css:51`) |
| Layers | `z-index` 1, 1 and 2 |
| Breakpoints | 24, 40, 48, 56.25 and 70rem, repeated by hand. 48rem (`site.css:31`) is missing in [DESIGN_SYSTEM](../DESIGN_SYSTEM.md) |
| Widths | 52rem, 55ch, 62ch, 65ch, 70ch, 70rem |
| Control height | `44px` written 14 times as `min-height` |
| Text on accent | `--surface` is used as text colour on the primary button (`primitives.css:32`) |
| State tints | `color-mix` with 8%, 12% and 85%, repeated in place |

**Contrast of the palette is sound:** the lowest text pair is `--success` on `--paper` in light, 5.38:1;
`--control-line` is at least 3.42:1. `--paper` against `--surface` is 1.07:1 in light and 1.14:1 in dark,
and `--line` is 1.36–1.94:1. A box is therefore seen almost only by its hairline.

**Hard-coded values that matter:**

| Value | Where | Why it matters |
| --- | --- | --- |
| `"✓ Đã chọn"` | `workspace.css:72` | Vietnamese in CSS. English pages show it: [ws-chosen-en-1440-light](../evidence/phase-19.1/ws-chosen-en-1440-light.webp) |
| Node 230 × 84 px | `model.ts:5` | Layout is computed in JavaScript; the font (17px, `diagram.css:14`) is in CSS. A wider font cuts labels sooner |
| Zoom 0.6 | `index.tsx:22` | Chosen for 17px labels; must move with that size |
| Edge colours and 16px label | `index.tsx:118-126` | Styled in JavaScript, not in the stylesheet |
| `max-width: 899px` | `Workspace.tsx:36` | Pixel copy of the 56.25rem breakpoint; see below |
| `40px` radius, `26px` line | `diagram.css:32`, `site.css:92` | Off the scale |

**The two breakpoints disagree when the reader enlarges text.** Measured at 1280 px with the browser font
set to 24 px: CSS gives one column, JavaScript still draws the desktop map, so the current step starts
903 px below the top of the map (1,133 px in a second measurement), and there is no button that opens the map in a dialog. At 16 px both agree.

## Duplicated and one-off styling

| Pattern | Copies |
| --- | --- |
| Bordered list with hairlines | `.catalog`/`.steps`, `.document-list`, `.saved-list` |
| Item title in a list | 24.8px (`.entry h3`), 22px (`.editorial-card`), 18.4px (`.saved-row h3`), 16px (`.document-list strong`) at 1440 px |
| Bordered box on surface | `.editorial-card`, `.discovery-filters`, `.overview-facts`, `.backup-plan`, `.workspace`, `.code-block`; dashed `.discovery-empty` |
| Link with 44px height | `.brand .back .main-nav a .topic-links a .domain-links a .saved-jump a`, scoped `.guide-links a`, `.crumbs a` |
| Chip | `.domain-links a`, `.applied-filters .button` |
| Visually hidden | `.sr-only` rewritten in `.theme-label` (`site.css:174`) and `.skip-map` (`workspace.css:143`) |
| Metadata row | `Metadata.astro`, `DiscoveryList.tsx:20`, `MyWorkflows.tsx:40`; domain names again in `MyWorkflows.tsx:15`, on purpose, to save script |
| Error with retry and reload | `Explore.tsx:241`, `GlobalSearch.tsx:135` |
| Pagination | `ExplorePage.astro:36` (links), `Explore.tsx:258` (buttons) |
| Large heading | Same `clamp()` at `site.css:27` and `site.css:131` |
| `.bar` gap | Set at `site.css:3`, `38` and `171` |

One-offs: the guides index overrides `.document-list` so that the same list looks different there
(`guides/index.astro:27`); the fallback address field of CopyLink is an input with the class
`saved-warning` (`CopyLink.tsx:31`); `h3` has no base style, so it takes browser defaults in About and in
the backup review.

## Missing primitives

Card, list row, chip, text field, select, checkbox, notice (information, warning, error), empty state,
page heading, link with target size, dialog, progress bar, disclosure, icon, footer. Confirmation uses
`window.confirm` in nine places: five in `Workspace`, three in `MyWorkflows`, one in `BackupPanel`. The
browser draws those, so no redesign reaches them without a dialog primitive.

There is no icon set and no image in any page. Signs are text characters (`← → ✓ ○ – + − ×`) or CSS
borders (`.mark`, `.entry::after`). No page has a favicon.

## Where markup and behaviour depend on each other

| Dependency | Breaks when |
| --- | --- |
| `Explore.tsx:111` takes `.domain-links a` by position | A link is added, removed or reordered |
| `site.css:193` hides `.home-intro ~ section` while searching | Home sections are wrapped or moved |
| `site.css:96` counts exactly four cards | The grid gets another child |
| `site.css:13` styles `article > p` | A wrapper is added |
| `GlobalSearch.tsx:83` finds the header link in `.main-nav` | The navigation is renamed or search leaves it |
| `Workspace.tsx:47,54,98,243` use `.static-steps`, `#workflow-jump`, `#related-workflows` | Those are renamed |
| `workspace.css:8-13` scroll offsets match the sticky bar | The bar changes height |
| `my-workflows.css:2` must outweigh `bookmark.css` | Specificity changes; file order is not fixed |
| `.entry` is one link around the whole row | A second control is put inside a row |
