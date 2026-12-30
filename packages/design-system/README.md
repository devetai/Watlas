# @watlas/design-system

Two versions live here until all pages have moved.

| | Files | Used by |
| --- | --- | --- |
| 1, legacy | `tokens.css`, `primitives.css` | The site today. Repairs only |
| 2 | `src/` | The showcase. Pages from Phase 19.5 on |

A page loads one version, never both: they share names such as `--ink` and `.button`.

## Direction

```
tokens -> foundations -> primitives -> cartography -> components -> patterns -> pages of the app
```

A layer imports only from layers to its left. `tests/architecture.test.ts` checks it. The package knows no other package of Watlas: no engine, no
content, no search, no storage, no interface texts. It gets words, numbers and addresses through properties.

## Use

- Import one part by its path: `@watlas/design-system/primitives/button`. There is no index file: it would put the CSS of every part on every page.
- A part imports its own CSS. Astro then sends a page only the CSS of the parts it shows, small files inside the HTML: see "CSS" in the migration plan.
- In Astro a part without `client:*` becomes plain HTML and sends no script. Hydrate only what reacts.
- Pages import `foundations/base.css` once, in the layout.

## Commands

```
pnpm design:tokens      writes src/tokens/tokens.css from tokens.ts
pnpm design:showcase    builds showcase/dist; then open showcase/index.html
pnpm design:test        browser tests: accessibility, widths, pictures
```

Options: `PLAYWRIGHT_CHROMIUM_EXECUTABLE` names the browser; without it the Chromium of Playwright runs. `DESIGN_TAKE` names a folder: pictures are then only
taken and written there, not compared. CI does that. The tests of the map run in the same command (`--project=map`). axe must find nothing against WCAG 2.2 AA; what goes
beyond, such as contrast of 7 : 1, stands in the report.

**Pictures** in `tests/browser/pictures` were made with Chrome 159 on Windows. Another browser or system draws letters a little differently, and a computer with a touch screen gets larger parts, so compare only there. CI takes
the same pictures for people to look at and compares nothing. If a picture differs, first run the test on the commit before your change: when it differs there too, the browser has changed. New pictures are made with
`--update-snapshots` only after somebody has looked at the difference and wants it.
