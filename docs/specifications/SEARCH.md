# Search

MiniSearch build-time per-locale index, lazy load. Search title, summary, aliases, topic,
intent, tags, tools; title highest weight. Normalize case, Unicode, diacritics, đ/d consistently
for index and query. Include Vietnamese–English technical aliases. Explore combines facets
with keyword search; filter state in URL. Global search returns workflows, collections, guides.
No semantic search. Performance target <150 ms with representative agreed dataset/device;
measure rather than assume.
