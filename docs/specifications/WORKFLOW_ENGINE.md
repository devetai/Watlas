# Workflow engine specification

Metadata and stable IDs in JSON; localized overview/step content in Restricted MDX.
Node types MVP: start, action, decision, checkpoint, end. DAG, exactly one entry/start,
one or more ends, unique stable node and edge IDs, no missing references, every node
reachable from start and capable of reaching an end, no cycles. A decision option must
resolve exactly one outgoing edge; non-decision actionable nodes have deterministic next edge.
Loop, parallel, subworkflow deferred. The v1 schema and semantic validator in the Phase 1 contracts package require distinct targets per decision option. The local companion repository holds an identical schema snapshot pending public publication. Phase 0 remains experimental.

One immutable definition drives overview, diagram and guided experience.
Engine pure deterministic transition(definition,state,action). UI dispatches actions;
does not mutate execution state. Separate previewed node from active execution node.
Required checklist/checkpoint gate completion. Manual checkpoint in MVP (no real execution).
Branch change from an earlier decision clears invalidated downstream decisions, checklist
and completion, including shared descendants where previous completion may depend on branch.
Preserve unaffected upstream progress. Back/preview must not silently remove progress.
Completion only when selected active path reaches end through required steps.
Show completed selected-path steps; do not use all nodes as denominator.

Session: workflowId, workflowVersion, progressVersion, storageVersion, active node,
completed nodes, decisions, checklist/checkpoint state, status. Stable IDs across locales.
No silent migration/reset if incompatible; user explicitly chooses reset. Corrupt storage
must be handled safely. Version and graph changes subject to tests.

Phase 2 public API: start, transition, restore, selectedPath, canComplete,
progressSummary and wouldInvalidate. Action discriminants: toggle, confirm,
complete and choose. Explicit reset creates a new start session after consent;
back/preview is UI view state and does not change execution. The progress summary
counts actions/checkpoints/decisions on the selected path and reports unknown total
while a decision remains unresolved.
