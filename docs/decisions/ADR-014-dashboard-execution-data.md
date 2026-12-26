# ADR-014: Separate dashboard metadata and execution data

Status: Accepted for Phase 12 under the owner's delegated authority. Refines ADR-008.

## Context

My Workflows embeds every execution graph to replay saved sessions. That is 12.7 KB gzip
at 30 workflows and 82 KB at 300, although a reader usually has progress in a few.

## Decision

- The page embeds only ID, title, domain and duration. Summaries of saved entries come
  from the shared catalog and are optional.
- `/vi/data/execution/<id>.json` holds one execution projection. It is fetched only when a
  session exists for that ID, with bounded concurrency.
- Session format, keys, replay and graph signature are unchanged. Reading never writes.
- Fetched graphs are validated (`parseExecution`) before replay. A graph that is missing or
  damaged means *data unavailable*; only a valid graph can show that progress is corrupt.

## Alternatives

- **Trust the stored status without a graph.** Rejected: bypasses replay validation.
- **Bundles of several graphs.** Fewer files, but downloads unrelated graphs.
- **Cache graphs in localStorage.** Rejected: new stored data and invalidation rules.

## Consequences

One small static file per workflow. A dashboard opened offline cannot load (the site has no
service worker), but losing the network after load keeps titles, links and progress intact.
