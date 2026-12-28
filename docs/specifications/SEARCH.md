# Search

MiniSearch build-time per-locale index, lazy load. Search title, summary, aliases, topic,
intent, tags, tools; title highest weight. Normalize case, Unicode, diacritics, đ/d consistently
for index and query. Include Vietnamese–English technical aliases. Explore combines facets
with keyword search; filter state in URL. Global search returns workflows, collections, guides.
No semantic search. Performance target <150 ms with representative agreed dataset/device;
measure rather than assume.

Phase 3: `@watlas/search` exposes deterministic metadata validation, MiniSearch 7.2.0
serialization/load and weighted keyword results, URL filter parsing and intersection,
and related ranking (editorial IDs first, then lexicographic topic, intent, tags, tools,
domain; unrelated items excluded). Vietnamese accent/case/đ normalization is applied to
indexed terms and queries. A static index contains search metadata only; the browser
fetches it on demand and caches it in the page (Phase 12 replaced the single file).
The homepage searches workflows, collections and guides. Explore searches workflows and
combines six controlled facets; domain is represented in the static route, remaining state
in URL query parameters, with reload/history navigation. Unknown filters are discarded.
No graph/content compiler or private secrets enter the discovery index.

The private demo sidecar is validated at build time against the two pinned workflows.
The limited demo performance measurement is not the final device/corpus release benchmark.

Phase 4 imports the companion's reviewed discovery metadata and taxonomy as pinned data,
including concrete prerequisites and outputs. Both validation implementations are mirrored
and checked for drift; the index still contains discovery metadata only. The graph v1
contract remains unchanged.

Phase 11: index retains all weighted searchable fields but stores only the
result card fields. Return a typed result shape, not full authoring metadata.
Explore receives a minimal display-and-facet projection; after hydration,
show at most 30 ordered results per page with URL page state. No-script
fallback retains every static link. Editorial related IDs stay authoritative;
fallback ranking is the same deterministic lexicographic order with bounded
top-K work. The scale lab explicitly measures clone-based synthetic data,
not field-device latency or approval to expand the public corpus.

Phase 12 ([ADR-013](../decisions/ADR-013-partitioned-search.md)) replaces the single index
with `/vi/data/catalog.json` (result cards and Explore facets), `/vi/data/search/core.json`
(corpus statistics and all terms) and, for larger libraries, `/vi/data/search/terms-N.json`.
Results and their order must equal the frozen Phase 11 index; that is a test, not a goal.
Focus on the search field may prefetch the core and catalog. A query runs only when all the
shards it needs are present. Missing, malformed or mixed-deployment data is an error with a
retry. The scale lab now uses non-repeating synthetic text. A page left open since before
this release requests the removed file and shows the retry error until it is reloaded.

Phase 13 ([ADR-017](../decisions/ADR-017-compact-wire-data.md)) encodes the same data more
compactly. Fields, normalization, weights, results and order are unchanged. The library of 100
is above the inline threshold, so a query also loads the shards it needs.

Phase 18 ([ADR-021](../decisions/ADR-021-languages.md)): every published language has its own catalog and index under
`/<locale>/data/`, over its own titles, summaries, aliases and taxonomy labels. IDs, facets, weights and filter addresses
are the same. English terms lose accents, plural endings, “-ing”, a final “e” and filler words, in the index and in the query; a query of filler words
alone finds nothing. Vietnamese normalization and ranking are unchanged and stay pinned to the frozen Phase 11 index.
Related workflows use the one editorial graph and show only what exists in the language.
