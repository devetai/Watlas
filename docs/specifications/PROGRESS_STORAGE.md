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

Phase 12 ([ADR-014](../decisions/ADR-014-dashboard-execution-data.md)): keys, format, replay
and graph signature are unchanged. The dashboard fetches the execution graph only for
workflows with a stored session. A graph that cannot be loaded or fails validation is
"data unavailable": the stored session is neither written nor offered for reset, and
progress counts are withheld. Only replay against a valid graph can report corrupt progress.

Phase 14 ([report](../delivery/reports/PHASE-14.md)): keys, format, replay and signature are
unchanged; two behaviours and one key are new.

**Several tabs.** A page remembers the stored text it last read or wrote. `storage` and `pageshow`
events load newer progress. Before each write the stored text is compared again: if another tab
changed it, nothing is written, the newer progress is shown and the reader is told. If this page
holds work that could not be saved, neither copy is discarded: the reader chooses, with confirmation.
localStorage has no transactions, so two writes in the same instant remain possible in theory.

**Order.** `watlas:recent:v1` holds `{storageVersion:1, workflowIds}`, newest first, at most 100.
It only sorts and offers a resume link; damaged or missing data means "no order known".

**Backup file.** `{format:"watlas-backup", version:1, exportedAt, bookmarks, recent, sessions}`; `recent`
is optional. The file
version is independent of the storage version. Import reads and checks everything first and writes
nothing: every session is replayed against its current graph, as on load. Unknown, damaged or
incompatible entries are counted and skipped. Bookmarks are merged. Progress that differs from the
browser's is kept unless the reader confirms replacing it. A failed write restores what was there.
The file stays on the device.

Progress of a workflow this page does not know is deleted only if the site itself answers 404 for that
workflow at that moment: a page opened before a release does not know newer workflows.

Deleting progress removes one workflow's key after confirmation; bookmarks are not affected.

Phase 15 ([report](../delivery/reports/PHASE-15.md)): keys, format and replay are unchanged. Progress
with a **newer** `progressVersion` than the page, as after a rollback, is kept and described as newer,
not as outdated. Before deleting progress of an unknown workflow the page says that the workflow may
have been withdrawn only for a time.

Phase 18 (ADR-021): keys, format and replay are unchanged and know no language. A reader who switches language continues
the same session with the same bookmarks; a backup from one language imports in the other. My Workflows in English also
lists progress of workflows without translation, by their Vietnamese title, and links to the page where it can continue.
