# Scaling the static library

## Tested boundaries

Phase 11 retains the reviewed 30-workflow release. The lab uses representative
copies of the actual graphs and content with distinct fixture-only IDs, titles and
summaries, authored into a temporary local Git repository. It uses the exact
reviewed importer and actual Astro static build, then creates the route/CSP
configuration in memory. The scratch tree is deleted. It never changes the
production snapshot, catalog, manifest, Vercel output or provider.

Run `pnpm scale:rehearse` (100 and 300) or pass one size. It is now in CI. Times
are local wall-clock lab measurements (not a throughput SLA or field-device
benchmark). Repeated template texts compress better than distinct real content.

| Synthetic workflows | Input files | Import | Build | Pages | Static routes | Search gzip | Dashboard gzip | Explore gzip |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 726 | 3.1 s | 2.2 s | 120 | 260 | 17,523 B | 30,837 B | 11,936 B |
| 300 | 2,171 | 9.3 s | 4.0 s | 320 | 660 | 42,690 B | 81,869 B | 17,462 B |

Total raw artifacts: 5,035,843 B and 13,484,289 B. No synthetic Vercel deployment.
The input file, workflow count and discovery sidecar limits are bounded
(5,000 files, 300 workflows, 512,000-byte sidecar); graph JSON and MDX limits
unchanged and the 8,000,000-byte aggregate limit remains. The companion mirrors
the same limits. Only exact reviewed data can enter the real release.

## Before publishing a 100–300 workflow release

1. Split the search index into measured static shards (e.g. domain and document
   kind) while preserving global relevance; benchmark real queries and payloads.
2. Partition dashboard definitions while preserving offline replay: keep compact
   local metadata and load only graph data for existing progress when appropriate.
   Explicitly handle unavailable graphs and preserve corrupt/unreadable data.
   Do not introduce an incompatible graph signature or silently discard sessions.
3. Consider static paginated catalogue routes for the no-JS fallback. Explore
   already renders no more than 30 results after hydration but currently sends
   every static link and the full minimal projection; do not claim this bounds
   initial HTML at 300.
4. Measure actual corpus bytes, build/runtime, route/CSP config, provider limits
   and deployment smoke time before changing release budgets. For 100 and 300,
   the lab dashboard/search and aggregate raw totals exceed current release
   budgets; production gate continues to enforce them.
5. Keep source review, graph and MDX validation, stable IDs/progress compatibility,
   dependency audit and independent editorial acceptance for each new workflow.
   Record provenance and review exact content; no license/indexing change.
