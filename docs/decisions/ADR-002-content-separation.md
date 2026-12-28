# ADR-002: Public content / private platform

Status: Accepted direction (project-owner planning discussion); implementation details subject to Phase 0 evidence.

## Context
Watlas MVP needs reliable interactive, content-first workflow delivery while limiting operational complexity.

## Decision
Maintain peer repos. Public content contracts and contributors; private platform. Pin reviewed revisions, independently validate.

## Alternatives
Defer or use a larger/general-purpose architecture. Chosen scope is specific to Watlas MVP;
re-evaluate with evidence through a new ADR, not silent replacement.

## Consequences
Respect the module boundaries and validation tests. The decision is not a claim that dependencies
have already been tested or production deployed.

## Note, 28 December 2026
The platform repository has been public since 26 December 2026 by decision of the owner. Its licenses differ per asset ([LICENSE](../../LICENSE)); the platform code is reserved. The
separation stays: content and platform are peer repositories with different owners, rules and licenses. See ADR-020.
