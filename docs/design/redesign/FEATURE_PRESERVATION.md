# Feature preservation — Phase 19.1

What a redesign must keep, where it lives, what guards it and where nothing does. Read from the code at
`c38bc8d`. Budgets were measured with `pnpm release:budget` on the existing build. The browser tests were
read, not run, for this document. Parts are described in [COMPONENT_INVENTORY](COMPONENT_INVENTORY.md).

Short names: a test file `x` is `apps/web/e2e/x.spec.ts`; "contract" is `scripts/quality/release-contract.mjs`.

## The four facts that shape 19.2

1. **CSS has 86 bytes left on workflow pages** (8,106 of 8,192 gzip). Other pages have about 4,690.
2. **The security policy blocks every font and every image**, `data:` included, and the release inventory
   refuses the files. Inline SVG, gradients and CSS motion work today.
3. **An Explore page has 385 bytes of HTML left.** Thirty rows repeat whatever is added to one row.
4. **39 of our class names and most Vietnamese labels are test selectors.** Renaming is possible, but
   the test must change in the same commit, and that needs a reviewer who checks that nothing got weaker.

## Checklist

### Workflow engine
- **Keep:** `packages/workflow-core` decides every transition. Required items and checkpoints lock a step;
  changing a choice removes only later progress and asks first; previewing changes nothing; progress counts
  the chosen path, or a range while a decision is open.
- **Where:** `workflow-core/src/index.ts`; called from `Workspace.tsx:58-160`.
- **Guard:** `core.test.ts`; `workspace` "branch switching, preview, required gates…", "keyboard and pointer
  diagram previews do not advance progress"; `ux-journeys` "the whole workflow works from the keyboard…".
- **Gap:** none found in the rules themselves.

### Interactive diagram
- **Keep:** read-only; only `onPreview` leaves it; states differ by shape, sign and text as well as colour;
  every node is also a button in the step list; the wheel scrolls the page; zoom at least 0.6 on desktop;
  below 900 px it opens in a dialog that traps and returns focus; the React Flow attribution stays.
- **Where:** `packages/diagram/src/index.tsx`, `model.ts`, `diagram.css`; dialog in `Workspace.tsx:200`.
- **Guard:** `model.test.ts`; `ux-journeys` "the diagram is readable…", "a map enlarged by double tap…";
  `workspace` "mobile guided-first diagram fits…"; `content` "largest new diagrams fit mobile…".
- **Gap:** colours inside SVG (edges and arrows) are skipped by the contrast test. Cut labels inside
  `.react-flow` are skipped by the clipping test, so a wider font would not fail anything.

### Search
- **Keep:** `/?q=` holds the search; Back, reload and sharing repeat it; the index loads on focus, not
  before; the header link focuses the field; ten results, then all; retry and reload after a failure.
- **Where:** `GlobalSearch.tsx`, `useDiscoverySearch.ts`, `lib/data-client.ts`, `packages/search`.
- **Guard:** `discovery` "global search lazy-loads index…"; `ux-journeys` "home search lives in the
  address…"; `search-retry`; `failure-states` "search offers a reload…"; `languages` "each language
  searches its own library".

### Filters
- **Keep:** parameters `q, domain, topic, difficulty, intent, duration, tool, page`; a domain has its own
  route; filters survive a change of domain; chips remove one filter; focus goes to the results heading;
  the filter panel starts closed.
- **Where:** `Explore.tsx`, `lib/explore.ts`.
- **Guard:** `explore.test.ts`; `discovery` (facets, history, pagination, loading and error); `ux-journeys`
  "filters can be removed one at a time…". "mobile Explore shows results before optional facets…" needs the
  results heading and the first row title inside 390 × 844. The first row starts at 745 px today, so a
  taller header or intro fails here first.

### Collections and guides
- **Keep:** a learning path is an ordered list with the position named on each workflow; related
  collections; editorial sections; the closing links of a guide.
- **Where:** `collections/`, `guides/`, `EditorialSections.astro`.
- **Guard:** `ux-journeys` "a learning path keeps its order…" (`ol.catalog`, `.path-places`); `content` "all
  collections contain…"; `release-seo` "a pillar page explains…"; `saved` "about and guides link readers…".

### Bookmarks, progress and local data
Exact keys. The earlier draft left all but the theme key unnamed.

| Key | Value | Limits | Source |
| --- | --- | --- | --- |
| `watlas:theme` | `light`, `dark` or `system`; anything else counts as system | – | `Shell.astro:59`, `Theme.tsx:46` |
| `watlas:session:v1:<workflowId>` | `storageVersion: 1, workflowId, workflowVersion, progressVersion, graphSignature, status, activeNodeId, completedNodeIds[], decisions{}, checklist{}, checkpoints{}` | 2,000,000 bytes | `lib/progress.ts:5` |
| `watlas:bookmarks:v1` | `{storageVersion: 1, workflowIds[]}`, exactly two fields | 1,000 IDs, 80,000 bytes | `lib/bookmarks.ts:7` |
| `watlas:recent:v1` | `{storageVersion: 1, workflowIds[]}`, newest first | 100 IDs | `lib/recent.ts:4` |

`status` is `in-progress` or `completed`. A checklist key is `<node>.<item>`. No key contains a language.
The event `watlas:bookmarks-changed` tells the other parts of a page about a change. The backup file is
`{format: "watlas-backup", version: 1, exportedAt, bookmarks, recent, sessions}`.

- **Keep:** damaged data stays until the reader agrees to a reset; a newer copy from another tab is never
  overwritten; a failed save is shown beside the work; removal can be undone or is confirmed first.
- **Guard:** `progress`, `bookmarks`, `recent` and `backup` unit tests; `progress-safety`, `saved`,
  `dashboard-data`, `failure-states`; `rehearse-rollback.mjs`, which carries real saved data to the previous
  release and back.
- **Rule for 19.2:** a new preference such as density or accent colour needs its own versioned key.

### Languages
- **Keep:** `/` and `/vi/…`, `/en/` and `/en/…`; the switch keeps filters and the place in the workspace;
  text lives in `src/i18n`; foreign titles are marked with `lang`.
- **Guard:** `languages`; `texts.test.ts`, `locale.test.ts`; contract `verifyLanguage`, `verifyLocales`.
  "the switch stands beside the name of the site on common phones" compares `.brand` and
  `header a[hreflang]` by exact vertical position.
- **Gap, and a defect today:** text in CSS is seen by none of these. `workspace.css:72` prints "✓ Đã chọn" on
  English pages: [ws-chosen-en-1440-light](../evidence/phase-19.1/ws-chosen-en-1440-light.webp).

### Static navigation without JavaScript
- **Keep:** lists, pagination, overview and all steps with their branches are in the HTML; controls that
  cannot work are hidden by `@media (scripting: none)`.
- **Guard:** `foundation` "static catalog and branch labels…"; `discovery` "discovery remains navigable…";
  `accessibility` "static browsing stays usable…"; `workspace` "the overview jump reaches the static
  fallback…"; contract `verifyLinks`: no broken link and no page without a link to it.

### Accessibility
- **Keep:** the rules in [ACCESSIBILITY](../ACCESSIBILITY.md).
- **Guard:** `accessibility` checks every built page: one `h1`, one `main`, names, unique IDs, contrast in
  both themes, control height; `ux-journeys` checks overflow, clipping, layout shift under 0.1 at five
  widths, forced colours, and text at 200%; `progress-safety` checks that nothing covers the focused control.
- **Gaps:**
  - The contrast test resolves solid colours only (its comment says so). Text over a gradient or image, text
    with transparency, SVG text, placeholders, `::before` text and hover colours are not measured.
  - Outline and 44 px height are tested only for `.button`, `.domain-links a`, `.theme select` and the search
    and filter fields. A new control with a new class is not tested. Width is never tested.
  - The workspace has two breakpoints that disagree with enlarged browser text; the 200% test covers only 320
    and 390 px.
  - No screen reader, no physical device, only Chromium (`playwright.config.ts` names no other browser).

### Search engines and sharing
- **Keep:** unique titles (70 characters) and descriptions (200), exactly one `h1`, canonical, `hreflang`,
  robots, JSON-LD, sitemap, and a preview image of 1200 × 630.
- **Guard:** contract `verifyPages`, `verifyStructuredData`; `release-seo`.
- **Note:** `scripts/content/social-images.mjs` draws the four previews from `tokens.css`. After a palette or
  font change, someone must run it by hand and commit the result; no test notices when that is forgotten.

### Performance budgets

Limits from `scripts/quality/scale-budgets.mjs`, bytes. Vietnamese has the 100-workflow tier. Script, style,
page and execution limits are the same in every tier.

| Metric | Now | Limit | Left |
| --- | ---: | ---: | ---: |
| CSS of one page, gzip | 8,106 | 8,192 | **86** |
| Explore HTML, gzip | 9,343 | 9,728 | **385** |
| Largest other HTML, gzip | 13,483 | 18,432 | 4,949 |
| Dashboard HTML, gzip | 8,487 | 18,432 | 9,945 |
| Script: home / Explore, gzip | 84,357 / 80,751 | 94,208 | 9,851 / 13,457 |
| Script: dashboard, gzip | 87,841 | 94,208 | 6,367 |
| Script: workflow, gzip | 186,094 | 204,800 | 18,706 |
| All script, gzip | 215,640 | 235,520 | 19,880 |
| All CSS, gzip | 8,106 | 12,288 | 4,182 |
| Whole site, raw | 5,606,227 | 5,767,168 | 160,941 |
| Files / routes | 274 / 415 | 290 / 440 | 16 / 25 |
| First search / with all shards / catalog | 16,338 / 26,388 / 12,582 | 26,624 / 26,624 / 12,800 | 10,286 / 236 / 218 |

- **Guard:** `release:budget`, also inside `build:vercel`, so the host refuses a build that exceeds a limit.
- **Gaps:** fonts and images have no per-visit limit; only total bytes and file count would notice them.
  Loading time is measured by hand (`measure-browser-performance.mjs`), not in CI.

### Security policy

Sent with every page, from `scripts/quality/static-headers.mjs:28`:

```
default-src 'none'; script-src 'self' <hashes>; script-src-attr 'none'; style-src 'self' <hashes>;
connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'
```

- **Keep:** no `style` attribute, `on…` attribute or `srcdoc` in built HTML; no `javascript:`, `data:` or
  `vbscript:` address; scripts only from `/_astro/`; only the three reviewed inline script hashes
  (`release-contract.mjs:40`). React may set styles after loading. In a server-rendered component the same
  `style` prop becomes an attribute and stops the build.
- Changing the inline script in `Shell.astro`, for example for a third theme, changes its hash and needs review.
- **Guard:** contract `verifyMarkup`; `security-headers`; `vercel-output.test.mjs`; `public-smoke.mjs`.
- **Gap:** `security-headers` watches for violations on four pages. A blocked image or font elsewhere shows
  only as something missing.

## What tests hold on to

448 `getByRole` and 49 `getByText` calls name the visible Vietnamese or English words. These classes are used
as selectors:

| Area | Classes | Specs |
| --- | --- | --- |
| Lists | `.entry .catalog .document-list .path-places .guide-article` | accessibility, content, discovery, foundation, languages, release-seo, ux-journeys, scale |
| Search, filters | `.global-search .global-search-results .search-results .result-count .resume .discovery-filters .advanced-filters .applied-filters .explore-results .domain-links` | accessibility, discovery, languages, ux-journeys, scale |
| Workspace | `.workspace .workspace-bar .workspace-guide .workspace-progress .workspace-unsaved .workspace-loading .choice .code-block .step-nav` | accessibility, content, languages, product-journey, progress-safety, saved, ux-journeys, workspace |
| Diagram | `.watlas-diagram .diagram-canvas .diagram-steps .still .active`; React Flow's `.react-flow .react-flow__node .react-flow__viewport` | accessibility, content, security-headers, ux-journeys, workspace |
| Dashboard | `.my-workflows .saved-row .saved-status .saved-warning .saved-loading .bookmark-status` | dashboard-data, failure-states, release-seo, saved |
| Header, controls | `.brand .theme .button .quiet` | accessibility, languages, product-journey |

- **IDs:** `main load-error global-query explore-query workflow-jump workflow-workspace workflow-gate-help
  related-workflows my-data my-in-progress my-saved my-completed`; anchors `tim-kiem`, `search`, `giay-phep`,
  `license`. Some are also in shared links and in code.
- **Structure:** `.my-workflows > section`, `h3 + p` in a saved row, `ol.catalog > li`, `.workspace-guide h2`,
  the count of six rows on the home page, header Tab order equal to left-to-right order.
- **`.workspace-guide` is special.** The rollback rehearsal looks for it in the new build and in the previous
  release. If it is renamed, the script must accept both names for one release.

## Components that depend on business logic

| Component | Depends on |
| --- | --- |
| `Workspace`, `useSession` | Engine, session storage, tabs |
| `WorkflowDiagram` | Graph, session, computed layout |
| `MyWorkflows`, `BackupPanel` | Session replay, bookmarks, recent, backup, execution files |
| `Bookmark` | Bookmark storage and its event |
| `GlobalSearch`, `Explore`, `useDiscoverySearch` | Search engine, catalog, address, unfinished progress |
| `Theme` | Theme storage, language links |
| `Shell`, `ExplorePage`, `Home` | Release policy, routes, curated IDs |

Presentation only: `DiscoveryList`, `CollectionList`, `Metadata`, `EditorialSections`, `AboutVi`, `AboutEn`,
`Content`, `CopyLink`, `Titled`. These are the safest first targets.

## Technical constraints for 19.2

### What the policy allows

Tested in Chrome with the project's own header function:

| Works today | Blocked today |
| --- | --- |
| Inline `<svg>`, also with `fill` and `stroke` attributes; `<symbol>` with `<use href="#id">` in the same page | Any `@font-face` file (`font-src`) |
| Gradients, transitions, keyframes, `@view-transition` rules | `<img>`, CSS background or mask from a file or `data:` (`img-src`) |
| | `<use>` from another file, favicon (`img-src`) |
| | `style="…"` in HTML (`style-src-attr`) |

### Fonts

Sizes are those of the Fontsource 6.0 packages (`woff2`); a subset made for this site could differ.
Vietnamese text needs the Latin and the Vietnamese file.

| Style | Latin + Vietnamese | Files |
| --- | ---: | ---: |
| Be Vietnam Pro 400 | 34,488 | 2 |
| Be Vietnam Pro 600 | 36,444 | 2 |
| Source Serif 4 500 | 29,696 | 2 |
| IBM Plex Mono 400 | 19,812 | 2 |
| All four | 120,440 | 8 |

All four fit the raw limit (160,941 left) and the file limit (16 left), and use three quarters and half of
them. Compared with a first visit to the home page (84,357 bytes of script), they would more than double the
download. The `@font-face` rules of two text weights and one serif add about 820 bytes of gzip CSS, almost
ten times the 86 that are left; one weight adds about 460.

Shipping a font needs all of these: `font-src 'self'` in the policy; `.woff2` in the inventory
(`scripts/release/artifact.mjs:13`); its type in `public-smoke.mjs:16`, `staging-smoke.mjs:21` and
`vercel-emulator.mjs`; the cache rule (`static-headers.mjs:20` covers only `js` and `css`, so a font would be
fetched again on every page); a per-visit limit; a licence decision; and a check of Vietnamese marks and
layout shift.

### Icons, illustrations, motion, theming

- **Icons.** Inline SVG fits the policy. Test: three small icons spread over the 30 rows of the largest
  Explore page add 266 bytes of gzip HTML; a shared `<symbol>` adds 285. That leaves about 100 bytes on that
  page. A React icon package also adds script; the dashboard has least room. Not measured: any real package.
- **Illustrations.** Inline SVG counts as HTML of its page. A file needs `img-src 'self'`, an inventory entry
  and the shared 160,941 bytes; the four preview images already use 177,461. Hypothesis: small inline drawings
  on home and collection pages are the cheapest route, because those pages have the most HTML room.
- **Motion.** CSS motion is allowed and costs only CSS bytes. It must stop under `prefers-reduced-motion`; one
  test counts zero animations on the workflow page in that mode. Another waits 300 ms and expects a locked
  button to look unchanged under the pointer. A motion library competes for the script room above.
- **Theming.** Every colour is `light-dark(…)`, which holds two values. Changing values is cheap. A third
  theme needs another structure, a new inline script hash and a rule for the stored value.
- **Room for CSS.** Joining the two built files would measure 7,497 bytes instead of 8,106, but would send
  React Flow's styles to every page. React Flow's `base.css` is about 550 bytes smaller than `style.css`; what
  it would change on screen was not tested.

### Licences

- `license-policy.mjs:7` accepts MIT, ISC, BSD, Apache-2.0, BlueOak, CC0 and 0BSD. **All three fonts are
  OFL-1.1, which is not on the list**: installing them as packages fails `pnpm security:licenses` until
  someone decides.
- The build writes notices only for bundled script packages. A font or drawing needs its notice added by hand;
  [IP_AUDIT](../../community/IP_AUDIT.md) says licences go with the fonts if they ever ship.
- The site design, name and logo are reserved. The logo has no recorded origin or trademark search.
- Not in the current policy: generated or stock images. Their origin and licence would need the owner.

### Decisions that would need changing

| Change | Decision |
| --- | --- |
| Any higher limit, or a new one for fonts and images | [ADR-016](../../decisions/ADR-016-scalability-budgets.md) and [SCALE_READINESS](../../development/SCALE_READINESS.md): new measurements and review |
| Fonts, logo | Open in [OPEN_DECISIONS](../../development/OPEN_DECISIONS.md) ("Production logo/font verification"); [DESIGN_SYSTEM](../DESIGN_SYSTEM.md) |
| Fonts or images in the policy | `static-headers.mjs` asks for a change "on purpose"; no ADR exists, one is advisable |
| Long cache for fonts | [OPERATIONS](../../development/OPERATIONS.md): the owner approved scripts and styles only |
| Another diagram library | [ADR-006](../../decisions/ADR-006-diagram.md) |
| Optimizing SVG in the build | [ADR-012](../../decisions/ADR-012-svg-security-bridge.md) keeps the optimizer off |
| Filters or lists without static pages | [ADR-015](../../decisions/ADR-015-static-explore-pages.md) |
| Tailwind, Radix, Lucide | Named in ARCHITECTURE, never installed. Either adopt them within the limits or correct the document |

## Guards worth adding before the redesign

1. A comparison of screenshots per page type, width and theme. None exists; today only overflow, clipping and
   shift are caught.
2. A language check for text in CSS.
3. The outline and target-size check for every interactive element, not a list of classes.
4. A policy check on every page type.
5. A limit for fonts and images per visit, in the same change that allows them.
