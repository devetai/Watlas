# ADR-006: React Flow + Dagre

Status: **Replaced by [ADR-023](ADR-023-diagram-architecture.md)** in Phase 19.7 on `release/watlas-v2`. Production uses it until Phase 19.10.
Before: accepted direction (project-owner planning discussion); implementation details subject to Phase 0 evidence.

## Context
Watlas MVP needs reliable interactive, content-first workflow delivery while limiting operational complexity.

## Decision
Read-only diagram adapter; layout derived, progression from engine. Validate in spike.

## Alternatives
Defer or use a larger/general-purpose architecture. Chosen scope is specific to Watlas MVP;
re-evaluate with evidence through a new ADR, not silent replacement.

## Consequences
Respect the module boundaries and validation tests. The decision is not a claim that dependencies
have already been tested or production deployed.
