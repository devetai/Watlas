# ADR-007: Client-side MiniSearch

Status: Accepted direction (project-owner planning discussion); implementation details subject to Phase 0 evidence.

## Context
Watlas MVP needs reliable interactive, content-first workflow delivery while limiting operational complexity.

## Decision
Build per-locale keyword index, normalize Vietnamese and alias terms, combine facets.

## Alternatives
Defer or use a larger/general-purpose architecture. Chosen scope is specific to Watlas MVP;
re-evaluate with evidence through a new ADR, not silent replacement.

## Consequences
Respect the module boundaries and validation tests. The decision is not a claim that dependencies
have already been tested or production deployed.
