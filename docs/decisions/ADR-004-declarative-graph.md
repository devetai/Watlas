# ADR-004: Declarative workflow graph

Status: Accepted direction (project-owner planning discussion); implementation details subject to Phase 0 evidence.

## Context
Watlas MVP needs reliable interactive, content-first workflow delivery while limiting operational complexity.

## Decision
Versioned JSON Schema plus DAG semantics; MDX presentation. No loop or parallel MVP.

## Alternatives
Defer or use a larger/general-purpose architecture. Chosen scope is specific to Watlas MVP;
re-evaluate with evidence through a new ADR, not silent replacement.

## Consequences
Respect the module boundaries and validation tests. The decision is not a claim that dependencies
have already been tested or production deployed.
