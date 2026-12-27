# ADR-013: Term-partitioned search data

Status: Accepted for Phase 12 under the owner's delegated authority. Refines ADR-007. Encoding and size thresholds
refined by ADR-017.

## Context

One index file holds postings and result text. With non-repeating text it grows from
9.6 KB (30 workflows) to about 70 KB gzip (300), all of it needed for the first query.
The 42.7 KB Phase 11 lab figure used repeated text and understated this.

## Decision

- Result text moves to one shared `catalog.json`, also used by Explore filters.
- `search/core.json` holds corpus statistics and every term. Postings are split by term
  range into `search/terms-N.json`. Below 48 KiB raw, postings stay inside the core.
- The client matches a query against the term list using the same MiniSearch engine and
  options, loads exactly the shards containing matching terms, then runs the query.
- Terms whose postings are not loaded stay in the tree, so equal-score order is unchanged.
- All files of a build carry one revision. A mismatch discards everything and retries once.

## Alternatives

- **Split by domain or document kind.** Rejected: BM25 uses corpus-wide document counts and
  lengths, so per-shard scores differ and cannot be merged into the same ranking. Global
  search would also need every shard.
- **Always shard.** Rejected: at 30 and 100 workflows the extra round trip saves little.
- **Two-letter shards.** Rejected: about 146 files and up to 9 requests per query.
- **Keep one file.** Simplest, but every first query pays for the entire index.
- **Server search.** Needs a backend; not authorized.

## Consequences

Shard bounds are data, so the threshold can change without a client change. Popular fuzzy
queries touch several shards. The catalog becomes the largest search download at 300 and
is the next candidate to split. `/vi/search-index.json` no longer exists.
The client builds a plain MiniSearch v2 index object: re-run the parity tests before
changing the pinned MiniSearch version.
