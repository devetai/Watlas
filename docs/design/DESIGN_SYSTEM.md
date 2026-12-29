# Editorial Atlas design system

Modern editorial + technical documentation. Calm, readable, systematic. Avoid decorative SaaS
dashboard clutter. Concept wordmark watlas, connected W nodes; not final trademark/logo.
Colors live in `packages/design-system/tokens.css`; that file is the source, not this page.
`--line` separates, `--control-line` outlines controls (3:1 on both surfaces). Domain accents:
AI violet, development blue, creation orange. Dark mode has its own values for every token.

Proposed Be Vietnam Pro (UI/body), Source Serif 4 (editorial headlines), IBM Plex Mono (code);
validate Vietnamese glyphs, licensing/weights, and performance. Body 15–16px with generous
line-height; readable lines. Spacing 4/8/12/16/24/32/48/64/96, radius 4/8/12px.
Tokens → primitives → Watlas-specific components. No hard-coded style drift.
Search-first homepage, list-based Explore, semantic metadata, minimal shadows.
Theme system defaults to OS, persisted preference; mobile-first responsive.

## Shared component classes (`primitives.css`)

| Class | Use |
| --- | --- |
| `.button` | Every button and link that looks like one; at least 44 px high |
| `.button.primary` | The one main action of a view or panel |
| `.button.quiet` | Secondary or destructive action beside another button |
| `.button` with `disabled` or `aria-disabled` | Same look; the second stays focusable to explain itself |
| `.sr-only` | Text for assistive technology only |

Components add layout to these classes, not new colors, borders or heights. `↗`-shaped arrows mark
list entries, `→` marks cards and step navigation.

Breakpoints: 24rem (tightest phone), 40rem (phone), 56.25rem (workspace becomes two columns; below
it the map opens in a dialog), 70rem (header in one row).

The fonts named above are declared but not shipped, so readers see system fonts. Titles use Cambria before
Georgia, because Georgia has no stacked Vietnamese letters. Whoever changes `--display` must keep a face with full
Vietnamese first; a browser test measures the letters.
