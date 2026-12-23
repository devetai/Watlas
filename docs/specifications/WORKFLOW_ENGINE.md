# Workflow engine specification

Metadata and stable IDs in JSON; localized overview/step content in Restricted MDX.
Node types MVP: start, action, decision, checkpoint, end. DAG, exactly one entry/start,
one or more ends, unique stable node and edge IDs, no missing references, every node
reachable from start and capable of reaching an end, no cycles. A decision option must
resolve exactly one outgoing edge; non-decision actionable nodes have deterministic next edge.
Loop, parallel, subworkflow deferred. The Phase 0 experimental schema also requires distinct targets per decision option to avoid unsupported parallel-edge rendering. Final machine-readable schema to be frozen in Phase 1
after Phase 0; Phase 0 fixture contracts are experimental.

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

Candidate API actions: START, COMPLETE_NODE, SELECT_OPTION, TOGGLE_CHECKLIST_ITEM,
CHECKPOINT_CONFIRM, GO_BACK, RESET. Exact names freeze in Phase 1/2 specs.
