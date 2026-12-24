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
indexed terms and queries. A static `/vi/search-index.json` contains search metadata only;
the browser fetches it on the first non-empty query and caches the parsed index in the page.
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
