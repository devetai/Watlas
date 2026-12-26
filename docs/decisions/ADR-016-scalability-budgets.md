# ADR-016: Per-visit and per-build scalability budgets

Status: Accepted for Phase 12 under the owner's delegated authority.

## Context

Release budgets mixed two concerns: what a reader downloads, and how large the build is.
The second grows with content by design; the first should hardly grow at all.

## Decision

- **Per-visit budgets** (gzip): initial HTML of each page type, JavaScript and CSS each page
  loads, first search, one search shard, the catalog and one execution file.
- **Per-build budgets**: raw bytes, file count and route count, sized per workflow, plus a
  generous build-time ceiling. Routes must stay well under Vercel's documented limit of
  2,048 per deployment.
- Limits are set per corpus tier (30, 100, 300) from lab measurements plus stated headroom.
  A release is checked against its own tier. No limit for the 30 tier is raised.
- Latency is reported; only a coarse ceiling is enforced because CI machines vary.

## Alternatives

One set of limits sized for 300 would hide regressions today. Limits computed from the
current build would never fail.

## Consequences

Publishing more than 30 workflows selects the next reviewed tier automatically. Changing a
tier needs new measurements and review.
