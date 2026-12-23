# ADR-009: pnpm workspace

Status: Accepted direction (project-owner planning discussion); implementation details subject to Phase 0 evidence.

## Context
Watlas MVP needs reliable interactive, content-first workflow delivery while limiting operational complexity.

## Decision
Private modular workspace, no Nx/Turborepo/microservices. Add packages when needed.

## Alternatives
Defer or use a larger/general-purpose architecture. Chosen scope is specific to Watlas MVP;
re-evaluate with evidence through a new ADR, not silent replacement.

## Consequences
Respect the module boundaries and validation tests. The decision is not a claim that dependencies
have already been tested or production deployed.
