# Phase 5 — Release readiness completion report

Date: 24 December 2026 (Asia/Saigon).
Base: Phase 4 squash merge `99fe736a27c3cdc2397f695bf37f7fbe60a96b41`.
Content revision unchanged: `abb91b1691907e06cbe4dd0f6f35b13fa2a2a433`.

## Verdict

Technical release preparation is ready for independently reviewed PR integration.
Public go-live is **blocked**, not accepted: dependency security findings, hosting,
origin, content license and owner launch approval remain open. No deployment,
public remote, indexing activation on a real domain or license grant performed.

## Security

- Trusted content importer serializes mutations, sanitizes ambient Git context,
  denies transport and lazy fetch, bounds subprocesses and verifies Git object
  integrity before reading the reviewed commit; original schema/taxonomy, blob
  allowlist and atomic write/rollback retained. Seven integration tests cover
  lock, environment, wrong taxonomy, symlink, missing object, replacement ref
  and tampered loose object. Source must be a stable private local clone; no
  guarantee against concurrent adversarial mutation by a local filesystem actor.
- Trusted loopback server enforces CSP with per-page inline boot-script hashes,
  script attribute denial, same-origin assets/connect, no frame/objects/base,
  nosniff, referrer and permissions policy. Inline style exception documented for
  Astro/diagram positioning. No unrestricted inline script. Actual browser
  injection blocked while workspaces hydrate. GET/HEAD only, realpath containment,
  response 404 and safe headers verified. Provider headers/TLS are not tested.
- `pnpm audit --json` completed, exit 1: 2 high, 7 moderate, 0 critical. Current
  Astro 7.5.3 / SVGO 4.1.0 dependency tree includes domutils 3.2.2
  (2 high GHSA-42h4-gpjh-8xhf, GHSA-67qx-9g9r-35qr and 4 moderate),
  css-what 7.0.0 (3 moderate). Patched ranges domutils >=4.1.0, css-what >=8.1.0;
  current compatible upstream ranges do not admit these versions. Build-time
  SVG/XML path only; content importer rejects arbitrary images/raw SVG and no
  server/runtime workflow execution. No forced incompatible major override.
  These findings remain release-blocking pending compatible fix or explicit
  documented owner-scoped risk decision. CI code integration is not an audit pass.

## Accessibility

Corrected desktop visual/tab order, semantic notes, controls/border and success
state contrast, Vietnamese diagram names, inert static hydration placeholders.
Six Chromium browser tests cover 22 index routes, named controls/CDP accessibility
tree, unique IDs and reference integrity, text/control contrast in both palettes,
44px target checks for selected controls, keyboard focus order/ring, mobile
native modal Tab/Escape/return focus, and no-JS fallback. Expanded check detected
4.44:1 success contrast; corrected and reran. WCAG 2.2 AA is the target, not a
conformance certification. Human screen-reader testing, SVG contrast coverage and
other browsers/older scripting media-query implementations remain untested.

## SEO and performance

- Private default noindex/nofollow, robots disallow, empty sitemap; no domain invented.
  Public configuration requires explicit flag and validated HTTPS DNS origin.
  Per-route descriptions, canonical and social metadata, proper 404, normalized
  URL dedup/XML escaping; dashboard/error remain noindex, omitted from sitemap.
- Public fixture build using example.com verifies 23 HTML files, 21 public URLs;
  no live site. Artifact budget gate verifies the exact expected route set.
- Local lab: Chromium 158.0.8127.0, 3 cold contexts per page/viewport (24 samples),
  unthrottled loopback, 750ms observation after ready. Worst LCP/CLS:
  home mobile 116ms/.062, desktop 88ms/.073;
  Explore mobile 112ms/0, desktop 144ms/.005;
  RAG mobile 72ms/0, desktop 92ms/.036;
  dashboard mobile 48ms/0, desktop 120ms/.005.
  Each <=2500ms/.1 in this lab. Initial Explore CLS .302 mobile/.154 desktop
  and RAG .259 desktop improved by reserving static form/workspace layout.
  Timing is diagnostic, not remote field CWV/Lighthouse/INP or deployment evidence.

## Release and rollback

Provider-neutral [release and rollback runbook](../../development/RELEASE_RUNBOOK.md)
with static-only allowlist, SHA-256 exact inventory, tampered/missing/extra
files and unsafe path/link rejection. Previous Phase 4 dist (40 files,
1,193,370 bytes) copied to isolated root and verified against original manifest;
local rollback rehearsal only, no provider pointer rollback or user data reset.
CI pins private indexing and runs budget and integrity checks. Private manifest
is not a digital signature or public artifact.

## Independent reviews

- Security reviewer accepted static headers, server, artifact and runbook after
  containment, unsafe methods, allowlist and hardlink findings were resolved.
- Security reviewer accepted SEO after stricter DNS validation, XML escaping and
  normalized dedup. Exact route-set checking additionally implemented.
- Accessibility reviewer independently verified importer seven tests and inspected
  security boundaries and performance lab; confirmed stable source assumption.
- Integration coordinator independently inspected accessibility changes/tests;
  keyboard, contrast, semantic labels and no-JS regression pass.

## Aggregate verification

- `ASTRO_TELEMETRY_DISABLED=1 WATLAS_PUBLIC_INDEXING=0 WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium pnpm check` PASS:
  lint/governance/boundaries, typecheck (zero errors/warnings), 153 unit tests,
  content validation, 23 HTML pages, 34 E2E tests and artifact integrity test (1).
  Local browser sandbox exception only; CI uses default browser sandbox.
- `pnpm release:budget` PASS: JS gzip 192831/235520, CSS gzip 6739/12288,
  max HTML gzip 10157/18432, search gzip 4802/12288, total raw
  1223050/1572864 bytes; exact route set and private SEO metadata validated.
- `pnpm release:manifest` and `pnpm release:verify` PASS: 43 files, 1223050 bytes.
  Negative artifact test rejects changed bytes, extra/excluded files, symlinks
  and hardlinks; restores exact reviewed inventory.
- Phase 0 isolated `node_modules/.bin/vitest run`: 40 tests PASS.
- Peer governance and companion clean worktree verified. No runtime or dev
  dependency change; lockfile unchanged.
- Dedicated browser lab script `node scripts/quality/measure-browser-performance.mjs`
  (local Chromium executable and explicit isolated sandbox opt-in) PASS, 24/24
  samples. Lighthouse not installed/not run. Final public fixture output
  independently checked after DNS/XML/dedup fixes (21 URLs, 23 HTML pages).
- GitHub PR/push CI and safe source branch cleanup to be verified on integration
  and recorded in the PR. Public release blockers persist.
