# ADR-024: The new look is published once, from an integration branch

Status: Accepted by the project owner on 30 December 2026.

## Context

Every push to `main` is online at once. The pages move to the new design in Phases 19.5 to 19.9. Moving them one by one on `main` would show readers two headers, two palettes and two kinds of type for
weeks.

## Decision

- `release/watlas-v2` collects the redesign. It began at `0415abe`. `main` and production keep today's look until Phase 19.10, which opens the final pull request to `main`.
- Work of a phase is done on a feature branch from `release/watlas-v2` and comes back by pull request, after independent review, green CI and a working Vercel preview.
- Nobody promotes a preview to production. Mockup and showcase are not part of the site.
- **CI** runs on every pull request, whatever its base, and on every push to `main` and `release/watlas-v2`. The `Production` workflow follows `main` only.
- **Repairs of the site of today** still go to `main` as AGENTS says. `main` is merged into `release/watlas-v2` afterwards, never the other way before Phase 19.10.
- **Cleanup.** The cleanup workflow serves the default branch only, and stays so: a job with the right to write must run trusted code of the default branch. A branch merged into the
  integration branch is removed with `node scripts/release/delete-merged-branch.mjs <branch>`. It refuses `main` and every `release/*` branch, refuses a branch with a commit that the integration
  branch does not have, and deletes with a lease, so that a push in the last moment is not lost.
- `release/watlas-v2` is kept until the new look is on production and verified.

## Alternatives

- **Groups of pages on `main`:** two looks at the same time. Refused by the owner.
- **A switch in the code:** both looks in every build. The limits of size and number of files leave no room, and each page would be tested twice.
- **Cleanup workflow for both branches:** needs a job with write rights that starts from another branch. The gain is one command less.

## Consequences

On the integration branch pages with the old and the new look stand side by side until Phase 19.9. It can fall behind `main`; the merge of `main` is part of the start of each phase. The final change is large, so
19.10 needs a rehearsal of the way back.
