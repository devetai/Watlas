# Phase 9 — Public deployment hardening and launch readiness

Status: owner authorized continuing on the already-public website and Public
platform repository on 26 December 2026, including PR integration. This supersedes
the private-only target for the live website; private candidate tools stay
fail-closed. It does not authorize a content repository license, indexing,
or publication of new content.

## Scope

- Keep the current public website and existing content; do not turn on indexing.
- Use the verified static output, per-page CSP and restrictive security headers,
  conservative cache policy, exact routing, and negative artifact checks.
- Ensure a reproducible Vercel Git build from the web project root, using Node
  24.x and pnpm 11.25.0. Never serve the source tree or release manifest.
- Rehearse synthetic public metadata in isolation; verify HTTP responses and
  exact artifact bytes on the intended production origin where possible.
- Independent review, local tests, PR/main CI, safe branch cleanup and provider
  verification. Preserve rollback path and existing browser saved progress.

## Acceptance gates

- Local tests, fresh audits, exact checked revision and independent reviewer.
- Verified static bytes, noindex headers and metadata, security headers, no
  unsafe inline scripts, real 404, canonical slash routing and no-store cache.
- Preview and production provider behavior verified; no claim of live acceptance
  based solely on a READY deployment. If provider route or build semantics differ,
  report and resolve before declaring the release accepted.
- Owner approval of real canonical origin, public content remote/license, and
  indexing remains separate. No new runtime dependencies, content or scope.

[Evidence and outstanding gates](../reports/PHASE-09.md).
