# Phase 6 — Security remediation completion report

Date: 25 December 2026 (Asia/Saigon).
Base: Phase 5 squash merge `395805fae4510eb362515225207af754e161f701`.
Canonical companion content revision unchanged: `abb91b1691907e06cbe4dd0f6f35b13fa2a2a433`.

## Scope and outcome

Fresh dependency audit reproduced the Phase 5 findings: two High, seven Moderate,
zero Critical advisories in both platform (481 dependency entries) and exact
isolated Phase 0 lockfile (444 entries); companion content repository had zero.
All were in Astro 7.5.3 → SVGO 4.1.0 → CSS selector dependencies.

| Dependency | Before | After |
|---|---|---|
| css-select | 6.0.0 | 7.0.0 |
| css-what | 7.0.0 | 8.1.0 |
| domutils | 3.2.2 | 4.1.2 |

The same four scoped overrides are pinned in both workspace YAML/lockfiles.
Additional changes are only required transitive boolbase, nth-check, domhandler,
dom-serializer, domelementtype and entities deduplication. No direct dependency
changes. Node 24.24 meets the new packages' >=20.19 engines.

Reference advisories: domutils GHSA-42h4-gpjh-8xhf and GHSA-67qx-9g9r-35qr
(high), GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762, GHSA-5pwf-qwq7-cwxj,
GHSA-pvqx-4ghw-x6gp (moderate); css-what GHSA-4x64-245j-54h4,
GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff (moderate).
The patched ranges are domutils >=4.1.0 and css-what >=8.1.0.
Published SVGO 4.1.0 still declares css-select ^6 and css-what ^7; no compatible
upstream upgrade identified. See [ADR-012](../../decisions/ADR-012-svg-security-bridge.md)
for the scoped, tested cross-major security bridge and its removal conditions.

## Independent review and compatibility evidence

- Registry candidate manifests and advisory scope reviewed independently; target
  tarballs' SHA-512 digests matched generated lock integrity. Selector ASTs compared
  for ten representative selectors; identical ASTs and round-trip semantics.
- Separate temporary Astro fixture genuinely imports a trusted SVG with
  experimental optimizer enabled, inlineStyles and removeDeprecatedAttrs;
  actual build passed and styles/selection/nonmatch behavior verified. Four ESM
  optimization cases yielded byte-identical old vs patched output. Fixture audit 0.
- Persistent guard `pnpm security:svg` uses Astro's actual lazy optimizer and Node
  resolver hook to verify ESM versions/edges, default and CSS selector optimization,
  redundant/selected xml:lang preservation. It verifies disabled production
  optimizer, no direct app-source dependency import, and no known bundle markers
  in published JS. `WATLAS_SVG_TEST_PHASE0=1 pnpm security:svg` checks both paths.
- Independent reviewer confirmed final root and Phase 0 lock scopes, audited both
  locks with real registry responses, checked the actual dual-workspace guard,
  reviewed CI, ADR and runbook. No blocking findings.

## Audit and regression evidence

- Platform fresh audit JSON: exit 0, all severity counts 0, 480 entries.
- Phase 0 fresh audit JSON: exit 0, all severity counts 0, 443 entries; nested
  pnpm-workspace.yaml isolates its lock, confirmed via actual --dir audit counts.
- Companion fresh audit JSON: exit 0, all severity counts 0, 86 entries; no changes.
- `pnpm security:audit`: exit 0, two clean registry results. CI runs it on PR and
  main without ignore switches, production-only filters or registry failure bypass.
- Phase 0 frozen install, typecheck 16 files/zero errors/warnings/hints, 40 tests,
  build 3 pages, 5 E2E (existing Astro compiler directive build warning). All pass.
- Local Chromium 158.0.8127.0 restored from registry verified SHA-512 artifact;
  local isolated sandbox opt-in only; CI uses standard sandboxed Playwright.

- Platform frozen install and full `pnpm check` passed: governance/boundaries,
  lint/typecheck (45 files, zero errors/warnings/hints), 153 unit tests, pinned
  content validation (9 workflows, 3 collections, 1 guide), 23 HTML pages,
  actual SVG ESM guard, 34 E2E, metadata/asset budgets and artifact test.
- `WATLAS_SVG_TEST_PHASE0=1 pnpm security:svg` PASS 2/2.
- `pnpm release:manifest` and `pnpm release:verify` PASS: 43 files, 1223050
  bytes. Exact previous Phase 5 SHA-256 inventory compared byte-for-byte
  with Phase 6: IDENTICAL. No public app output change.
- Full combined check and both audits exited 0. Peer governance passed; companion
  clean. No runtime dependency addition or production configuration change.

## Boundaries and launch status

Audit covers known published vulnerabilities in the resolved package graph, not
all bundled bytes or unknown issues. SVGO's prebuilt browser bundle contains old
embedded dependency code; it is NOT covered by the override, is not used/shipped
by Watlas, and remains unsupported. CJS is outside the supported ESM path (CSS
dependencies are external in the CJS entry). SVGO's separate XAST adapter is not
domutils; no untrusted SVG/XML ingestion is authorized. Bundle marker scanning is
supplemental rather than proof about all minification. Reassess on import or input
scope change. Remove overrides on compatible upstream release and retest both locks.

The previously identified lockfile-advisory release blocker is resolved at this
revision, subject to a fresh successful audit before release. No production deploy,
public domain, public repository, content license or other launch gate approved.
Hosting/domain/license, actual staging HTTPS/headers, UX review and release approval
remain outstanding. PR CI, merge and branch deletion are separately recorded in PR.
