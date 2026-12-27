# ADR-019: The indexing policy is committed

Status: Accepted for Phase 16 under the owner's delegated authority. Turning indexing on is not part of
this decision; it needs the owner.

## Context

Indexing was an environment variable that only local rehearsals could use: CI and the host output always
forced noindex. A variable at the host would have been the obvious way to open the site, but it leaves
no review, no history, and a rebuild of the same commit could give another site.

## Decision

- `apps/web/src/release-policy.json` decides. Build, host output, CI and production check read it.
- `WATLAS_PUBLIC_INDEXING=0` closes any build. `1` works in local rehearsals only and stops a build at the
  host. An indexed deployment also needs `VERCEL_ENV=production`.
- A unit test pins the committed value. The indexed variant is built and checked in every CI run on a
  synthetic address.
- The private candidate and staging are always closed and are tested on a closed build.

## Consequences

Opening or closing the site is a reviewed commit and is part of the reproducible bytes. A rollback to an
older release takes back the policy of that release as well, so a rollback across the switch changes
indexing: check it before promoting. When indexed, CI builds the site twice more.
