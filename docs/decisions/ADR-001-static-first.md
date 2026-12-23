# ADR-001: Astro + React static-first

Status: Accepted direction (project-owner planning discussion); implementation details subject to Phase 0 evidence.

## Context
Watlas MVP needs reliable interactive, content-first workflow delivery while limiting operational complexity.

## Decision
Use Astro static pages and React interactive islands; keep diagram and guide in one workspace. Validate runtime integration in Phase 0.

## Alternatives
Defer or use a larger/general-purpose architecture. Chosen scope is specific to Watlas MVP;
re-evaluate with evidence through a new ADR, not silent replacement.

## Consequences
Respect the module boundaries and validation tests. The decision is not a claim that dependencies
have already been tested or production deployed.
