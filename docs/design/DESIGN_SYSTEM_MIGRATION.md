# Moving the site to Design System 2.0

For the agents of Phase 19.5 and later. Rules: [design system](../../packages/design-system/AGENTS.md). Looks: [mockup](mockups/docs/HIGH_FIDELITY_DESIGN.md).
What must survive: [FEATURE_PRESERVATION](redesign/FEATURE_PRESERVATION.md). Today's parts and their risks: [inventory](redesign/COMPONENT_INVENTORY.md).

## State today

The site uses version 1: `tokens.css`, `primitives.css` and four stylesheets of the app. Version 2 is complete beside it and no page uses it.

## Rules for a move

1. **A page has one version.** Version 2 needs its own layout file (`layouts/Page.astro`) next to `Shell.astro`. The two never meet on one page, because
   they share names.
2. **Behavior stays.** Hooks (`useSession`, `useDiscoverySearch`), saved data, addresses, IDs, `data-*` attributes that tests use, metadata, structured data
   and the theme key are kept. Only markup and CSS change.
3. **Tests move with the page.** A test that names an old class is changed to test the same behavior by role or name. No test is dropped.
4. **Words** stay in `apps/web/src/i18n`. The approved design has new words; they are listed in the page specifications and need both languages.
5. **Every move** measures the CSS and script of its page type, and passes `pnpm check`.

## Groups

| Order | Pages | Why here | Main risk |
| --- | --- | --- | --- |
| 1 | Layout, header, footer, theme, search panel; about, guides, 404 | Everything else needs the frame; these pages have little behavior | Head script, language links that `Theme` rewrites, load error |
| 2 | Collections, collection detail | Static, tests the drawings | Reader's progress in a path is new and needs a small script |
| 3 | Home, Explore, fields | Most visited | HTML limit of Explore, script that edits links outside itself |
| 4 | Workflow detail, workspace | Most behavior | 8 KiB of CSS; map: see below |
| 5 | My workflows, backup | Needs the drawings of a session | Messages, undo, focus |
| 6 | Remove version 1 | Nothing uses it any more | – |

**Decision for the owner before group 1.** Every push to `main` is online at once, so moving in groups shows two looks for some time. Alternative: collect
the groups on one branch with its own preview and publish once. Recommended: one branch, one publication, because header and colors differ on
every page.

## Tokens

| Version 1 | Version 2 | Note |
| --- | --- | --- |
| `--paper` | `--ground` | |
| `--surface`, `--ink`, `--muted` | same names | New values |
| `--line`, `--control-line` | `--rule`, `--edge` | Edge has 3:1 |
| `--accent` | `--act` for actions, `--route` for a field, `--here` for the reader's place | One color had three jobs |
| `--success`, `--warning` | none | Told by sign and words; `--error` stays |
| `--creation` | `--content-creation` | Equals the ID of the field |
| `--body`, `--display`, `--code` | `--sans`, `--serif`, `--mono` | In version 2 `--display` is a size |
| `--space-1` to `--space-9` | `--s1` to `--s8` | rem in place of px: they grow with the text |
| `--radius-*` | `--r-s`, `--r-m`, `--r-l`, `--round` | |

## Parts

**Retain:** content is kept as it is, only its markup changes. **Refactor:** behavior stays in the app, the look comes from a part. **Replace:** the part takes over
both. **Deprecate:** goes with version 1.

| Today | Way | Version 2 |
| --- | --- | --- |
| `Shell.astro` | Refactor | `site-header`, `site-footer`, `themeScript`. Head, metadata, structured data and load error stay |
| `Theme` | Replace | `createThemeStore("watlas:theme")` with `dropdown` and `option-list`. The rewriting of `header a[hreflang]` stays in the app |
| `GlobalSearch` | Replaced in Phase 19.5 | `components/home/HomeSearch`, `Results` and `Latest` with `search-field`, `workflow-entry`, `resume`; the header has `search-dialog`; `useDiscoverySearch` stays |
| `Explore`, `ExplorePage` | Refactor | `search-field`, `select`, `chip`, `workflow-table`, `pagination`, `empty`, `error-state`; pattern `discovery` |
| `DiscoveryList` | Kept for old pages (19.6) | Explore uses `workflow-table`: title with at most two lines of summary, topic, difficulty, time, bookmark. Its columns for steps and drawing are gone, as the catalog of a filtered list has neither |
| `DomainLinks` | Removed (19.6) | `field-nav`, `topic-nav`. `field-nav` leaves a count out where it would mislead |
| `CollectionList` | Replaced in Phase 19.6 | `components/collections/parts` with `collection-entry`, `collection-forms`, `collection-cover`, `path-entry`; Home uses the same |
| `Metadata` | Replace | `facts` |
| `EditorialSections` | Replaced in Phase 19.6 | Collections: `Answer` in `components/collections/parts`; guides: pattern `reading` with `page-nav`, `section-links` and `sign-legend` |
| `AboutVi`, `AboutEn` | Retain | `prose`; patterns `reading`, `editorial`. Anchors `giay-phep` and `license` stay |
| `Workspace` | Refactor | `step-heading`, `decision-options`, `checklist`, `checkpoint`, `step-action`, `step-turn`, `strip`; pattern `workspace`. `useSession` stays |
| `Content` | Refactor | `prose`, `code`, `callout` |
| `MyWorkflows` | Refactor | `resume`, `dash-list`, `progress-summary`, `confirm-dialog`, `toast`, `empty`; pattern `desk` |
| `BackupPanel` | Refactor | `button`, `checkbox`, `notice` |
| `Bookmark` | Refactor | `bookmark-button`; messages and storage stay |
| `CopyLink` | Refactor | Collections since Phase 19.6: `components/collections/CollectionTools`, with `button`, `text-field` and all save buttons of the page. The old one serves the workflow page |
| `WorkflowDiagram` | Retain, later replace | `@watlas/diagram/map`, see below |
| `site.css`, `workspace.css`, `my-workflows.css`, `bookmark.css`, scoped styles | Deprecate | Removed with the last page that uses them |
| `tokens.css`, `primitives.css` of version 1 | Deprecate | Removed in group 6 |

Two parts were split in Phase 19.5, so that Home does not carry looks that it does not show: `path-entry` is the large look of `path-row` (Collections; the one inside running text is `path-brief` since Phase 19.6), `collection-forms` the three
other arrangements of a group of collections (Collections page). A dialog has its title bar as a part of its own since Phase 19.5: `<DialogHead title closeLabel onClose />` is the first child of `Dialog` (workspace map, questions).

Used once, so built with their page and not in the package: Home opening, topic groups of Explore, saved and completed rows, bars of the workspace, step list of
the detail page, 404.

For Explore: `discovery.css` calls its container `results`. The sort control beside the wide table is hidden with
`@container results (min-width: 46rem)`; that rule comes with the page. A frame that lets `WideRoute` scroll must be reachable by keyboard.

## CSS: decide before group 1

Astro writes small CSS files into the HTML of a page. The release check counts only linked files, so today it would not see them. Measured in real builds of seven
test pages with the parts of version 2 (gzip; the list of parts for each page is an estimate):

| Page | Linked | In the HTML | Together |
| --- | ---: | ---: | ---: |
| Home | 4,229 | 2,826 | 7,055 |
| Explore | 6,321 | 1,766 | 8,087 |
| Collections | 4,229 | 2,346 | 6,575 |
| Guides | 4,229 | 1,204 | 5,433 |
| Workflow with map and workspace | 7,352 | 1,961 | **9,313, over 8,192** |
| My workflows | 4,229 | 2,137 | 6,366 |
| About | 4,229 | 860 | 5,089 |

- The workflow page is within the limit only when its CSS is grouped in one file: 7,838 bytes, 354 left for its own bars and step list.
- Explore has 386 bytes of HTML left, so nothing may be written into its HTML.
- Therefore: set `build.inlineStylesheets: "never"`, group the CSS by page type, and let the check count CSS inside the HTML as well. The last makes the check stricter; all changes
  to limits and checks need the owner.

## Release checks that a move touches

| What | Where | Needed |
| --- | --- | --- |
| Number of files: 274 of 290 today | `scale-budgets.mjs` | Ten fonts make 284; nine CSS files in place of two make 291. Group CSS, or ask the owner |
| Kinds of files | `scripts/release/artifact.mjs` | Knows only js and css under `_astro`: add woff2. Also smoke test and host emulator |
| Hash of the inline script | `scripts/quality/release-contract.mjs` | `themeScript` has a new hash. This is security policy: ask the owner. The listener for `astro:hydration-error` stays |
| Preview images | `scripts/content/social-images.mjs` | Reads `tokens.css` of version 1. Move it to version 2 and draw the images again before group 6 |
| Rehearsal of a rollback | `scripts/release/rehearse-rollback.mjs` | Waits for `.workspace-guide` in the new and the previous release: accept both names for one release |

## The map

React Flow stays until the nine conditions of [ADR-023](../decisions/ADR-023-diagram-architecture.md) are met. Group 4 therefore has two ways:

- **Conditions met:** use `@watlas/diagram/map`.
- **Not met:** the workspace keeps `WorkflowDiagram`. Its CSS does not fit beside the new page into 8 KiB, so it must load after the page. That needs a
  measured solution first; the page limit is not raised.

## Fonts

The cut files are in `packages/design-system/src/foundations/fonts/` (150,948 bytes) and `foundations/fonts.css` loads them. In group 1:

- import `fonts.css` in the new layout, and preload Newsreader upright and Be Vietnam Pro 400, Latin; on Vietnamese pages their Vietnamese files too;
- add the three fonts to the third-party notices and check `font-src 'self'` and the cache rules for `.woff2`;
- measure the whole artifact: about 10,000 bytes remain in its limit. The limit is not raised.

## Going back

Each group is one change that `git revert` can take back alone. Saved data has the same form before and after, so nothing is lost for a reader.
