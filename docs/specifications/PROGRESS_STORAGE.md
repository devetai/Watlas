# Progress storage

MVP repository interface keyed by stable workflow ID, backed by namespaced localStorage.
Store session/checklist/decisions and bookmarks, theme preference separately. Validate reads,
handle parse errors, version mismatches and unavailable storage with a useful explicit warning.
Storage version is independent from workflow content/graph version; text-only changes must
not erase compatible progress. No account or cross-device guarantees; do not store secret
prompt values or personal user content. Future cloud adapter is not implemented during MVP.

Phase 2 session key: watlas:session:v1:<workflowId>. Storage version 1 stores the
workflowId, version, progressVersion, graphSignature, activeNodeId, ordered completedNodeIds,
decisions/checklist/checkpoints and status. The exact execution-semantic graph signature
ignores localized text, display order and edge IDs. Replay validates every completed
transition from fresh start and reconstructs canonical data. A compatible text-only
version is normalized to the current workflow version. Incompatible graph/progress
versions or corrupt data require consent before reset. Unreadable storage allows
a memory-only session; failed writes warn without blocking the guide.
The Phase 0 experimental storage key is separate and never automatically migrated.
Bookmarks and multi-workflow dashboard are Phase 3; concurrent tab synchronization
and cloud storage are outside the current implementation.

Phase 3: bookmarks use independent key `watlas:bookmarks:v1` with
`{storageVersion:1, workflowIds: string[]}`. IDs are stable, validated and deduplicated;
unknown IDs are retained for future content versions. Read denial disables writes;
invalid data is preserved until explicit confirmation of a bookmark-only reset.
The dashboard independently replays each known session via the Phase 2 adapter and
shows saved, in progress, completed and sessions needing attention. Bookmark removal
does not delete progress. Browser events refresh the view where possible but do not
provide atomic cross-tab writes or any cross-device storage guarantees.
