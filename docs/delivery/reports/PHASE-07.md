# Phase 7 — Product and UX review

Date: 25 December 2026 (Asia/Saigon).
Base: Phase 6 squash merge `765aafb3806ae04bea7aa31bb4b458e70173a855`.
Canonical companion content revision unchanged: `abb91b1691907e06cbe4dd0f6f35b13fa2a2a433`.

## User journey findings and changes

- Discovery: baseline Explore at 390×844 placed the first result row around
  y=1306; six stacked filters hid browsing. Optional facets now use a native,
  keyboard-operable disclosure, closed by default and after submit/reset.
  Applied filter labels remain visible and URL/history/reload behavior is
  preserved. Independent final browser check places first title at y=772 in
  dark 390×844 (row top 713px; desktop row 633px vs 819px baseline). Desktop/home entry whitespace and metadata columns tightened;
  collections have semantic headings and explicit link affordance. Static
  global search anchor links to Explore without JavaScript.
- Workspace: overview now exposes a direct guide jump and bookmark before
  prerequisites, while preserving prerequisites and outputs. Start and
  step transitions align the workspace and focus the active heading.
  Previews explain that progress does not change, decision revisit warns of
  downstream invalidation, and disabled completion explains required checklist
  and checkpoint actions. The pre-session diagram start is no longer marked
  as preview. Actual 320/390/1024/1440 viewport light/dark checks covered guided
  steps and diagram, with no page horizontal overflow in measured views.
- My Workflows: shorter intro, persistent explore action, explicit loading
  and no-script states (mobile CTA y407–452, desktop y287–331), corrupted progress presented first and no misleading
  counts when storage is unavailable. Known totals use a named native progress
  element; unresolved branching totals remain text without guessed percentages.
  Explicit Resume/Review/Check actions land on the workspace anchor while title
  links retain the full overview. Guide and About add direct navigation.
- Cross-journey regressions start at home, search a collection, open Technical
  Blog, save and make progress, resume from dashboard, complete and verify
  separate bookmarks/completion plus related discovery. Desktop light and
  mobile dark both pass without page errors. No new product features, runtime
  dependencies, storage/engine contract or content snapshot changes.

## Independent review

Three implementation areas were assigned separately and reviewed across agents.
Discovery reviewer checked filter state, native details and no-JS navigation;
expanded accessibility contrast coverage was retained, and close-on-apply
added with focus recovery. Workspace reviewer independently reviewed the
integrated journey and identified direct resume landing; follow-up implementer
added anchor actions and independently tested 8 saved/journey cases.
An independent final reviewer inspected all changes vs Phase 6, tested final
dist on isolated loopback: keyboard Enter/Space/apply/focus, difficulty
filter 4/9, URL/reset/reload/back, no-JS global search and workspace links at
320/390/1440, and actual mobile/desktop resume/completion with active heading
at y=102/118. No blocking findings. Integration coordinator reviewed diff,
ran full verification and inspected screenshots from built browser during
initial review. Hardware/device and human usability research not performed.

## Verification

- Fresh `pnpm security:audit` PASS: platform and independent Phase 0, no known
  advisories. `pnpm --dir ../watlas-workflows audit --audit-level low` PASS,
  no known advisories; companion clean worktree.
- `ASTRO_TELEMETRY_DISABLED=1 WATLAS_PUBLIC_INDEXING=0 WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium pnpm check`
  PASS: governance/boundaries, lint, typecheck 46 files (zero errors/warnings/hints),
  154 unit tests, pinned 9 workflows/3 collections/1 guide, 23-page build,
  SVG ESM guard, 42 E2E, release budget, artifact negative test and manifest verify.
  Local Chromium 158.0.8127.0 restored from registry with verified SHA-512;
  local isolated sandbox exception only, CI uses standard sandboxed browser.
- `WATLAS_SVG_TEST_PHASE0=1 pnpm security:svg` PASS 2/2.
- Release artifact: 43 files, 1,244,401 raw bytes (limit 1,572,864);
  JS gzip 193537/235520, CSS 6994/12288, HTML max 10269/18432,
  search 4802/12288. Exact route set and private indexing metadata passed.
- `node scripts/quality/measure-browser-performance.mjs` PASS: 24 cold
  samples, 4 routes × 2 viewports × 3 runs, unthrottled loopback, 750ms
  after readiness. Worst LCP 336ms / CLS 0.0803 across all cases, within
  2500ms / 0.1 budgets. Not field Core Web Vitals, INP or remote performance.

## Release boundary

Still private, noindex, no production deployment or public content release.
WCAG 2.2 AA remains a target, not certification; screen-reader/human usability,
other engines/real devices, field performance and provider HTTPS/header
verification remain outstanding. Hosting/CDN, origin/domain, public
repository/license and launch approval require owner decisions. PR CI, merge,
post-merge CI and branch cleanup recorded in the PR; never infer those from
local checks.
