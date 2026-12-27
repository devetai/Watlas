# ADR-012: Scoped SVG dependency security bridge

Status: Phase 6 owner-authorized, locally accepted after independent review; PR integration and CI pending.

## Context

The pinned Astro 7.5.3 resolves SVGO 4.1.0. Its advertised css-select ^6 and
css-what ^7 ranges exclude the patched major versions. Published advisories
cover css-what below 8.1.0 and domutils through 4.0.2; an ordinary compatible
upstream update was unavailable at review time (25 December 2026).

## Decision

Pin only these edges in both the platform and isolated Phase 0 workspace:

- SVGO 4.1.0 → css-select 7.0.0 and css-what 8.1.0.
- css-select 7.0.0 → domutils 4.1.2 and css-what 8.1.0.

The second pair conforms to css-select 7's own requirements. The first pair
crosses SVGO's declared major ranges; this is an explicitly tested temporary
security bridge, not upstream endorsement. Node 24.24 meets the new engines.
No direct dependency/architecture change, new network runtime or execution of
user SVG. Production SVG optimizer stays disabled; only trusted fixtures
exercise Astro's actual dynamic ESM optimizer in tests.

Verification includes a clean lockfile audit, registry integrity, selector
semantics and SVG fixture with real Astro import; runtime resolution tracing
confirms the patched ESM graph, and source/output checks reject browser bundle
use. SVGO's published browser bundle embeds dependency code which ordinary
dependency audits/overrides cannot update. It must remain unused/unshipped;
the CJS entry is also outside the supported application path. The overrides
do not constitute a blanket guarantee for all SVGO exports or arbitrary SVG
input; the XAST adapter is separate from domutils. No external/unreviewed SVG
is accepted by the content pipeline.

## Alternatives

- Wait for an upstream SVGO release: leaves known advisories in the current
  lock and blocks launch preparation.
- Blind global overrides or ignore advisories: rejected; affects unrelated
  consumers and/or suppresses evidence.
- Change the framework or vendor private forks: unnecessary scope/maintenance
  given existing static site and verified narrow bridge.

## Upgrade and removal

When SVGO releases compatible dependency ranges covering both patched packages,
propose ordinary supported upgrade and remove the scoped overrides in both
workspaces; regenerate locks, update exact graph guard and rerun audit, SVG
compatibility, full browser/regression and artifact checks before merge.
If a new advisory or regression is detected, stop release and reevaluate.
No permanent audit exception; registry errors fail the security gate.

## Rechecks

- 27 December 2026 (Phase 15): SVGO 4.1.0 is still the newest release and asks for css-select ^6 and
  css-what ^7. Without the overrides the audit reports 9 advisories (2 high). The bridge stays. The daily
  `Production` workflow now warns when a newer SVGO is published.
