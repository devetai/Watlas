# Progress storage

MVP repository interface keyed by stable workflow ID, backed by namespaced localStorage.
Store session/checklist/decisions and bookmarks, theme preference separately. Validate reads,
handle parse errors, version mismatches and unavailable storage with a useful explicit warning.
Storage version is independent from workflow content/graph version; text-only changes must
not erase compatible progress. No account or cross-device guarantees; do not store secret
prompt values or personal user content. Future cloud adapter is not implemented during MVP.
