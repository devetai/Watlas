# ADR-017: Compact encoding of static data

Status: Accepted for Phase 13 under the owner's delegated authority. Refines ADR-013 and ADR-014.

## Context

The Phase 12 budgets for 100 workflows came from a synthetic corpus. With 100 reviewed
workflows three limits failed: the catalog (13,565 of 12,800 bytes), all search data
(30,779 of 26,624) and the largest execution file (594 of 512). Real entries have more
distinct words, tools and steps than the lab assumed. Raising a limit is not allowed, and most
of the excess was JSON punctuation and repeated property names, not information.

## Decision

- **Catalog**: tables of columns instead of lists of objects. A facet column stores its
  distinct values once and refers to them by position.
- **Search**: a posting is a short string (`12aab3c`: document 12 has the term twice in
  field a and once in b, document 15 once in c). Terms, field lengths and postings are
  delimited strings. The inline threshold becomes 16 KiB and the shard target 4 KiB, because
  the same postings now take less than half the raw size.
- **Execution**: nodes are `[id, type, items?]`; edges refer to nodes by position. Since Phase 19.8 `names` holds the names of the steps for each language, in the order of the
  nodes, so that My workflows can say where the reader is. The owner raised the limit of a file from 0.5 to 1 KiB for it on 31 December 2026. Names are read apart from the graph;
  if they do not fit it, only the names are missing.
- **Workflow page**: the workspace island receives one string, with quotation marks and
  backticks exchanged, instead of nested properties escaped for an HTML attribute.
- **Island loader** (Phase 19.6): Astro writes the same script of 4.9 KB into every page. A build step (`apps/web/preload-islands.mjs`) makes it one file: 0.67 MB less for the site, about
  1.9 KB less gzip for each page, one inline script less in the security policy. If the file does not arrive, the script in the head shows the notice about failed
  loading (approved by the owner on 31 December 2026, because the hash of that script stands in the security policy); the page itself and its links work.
- Every format is decoded to the same in-memory shape as before and then validated by the
  existing boundary checks. Catalog and search format numbers become 2.

## Alternatives

- **Publish about 85 workflows.** Honest, but readers of every size would keep paying for
  punctuation.
- **Raise the 100 tier.** Rejected: it would make the gate follow the content.
- **Binary data or a compression library.** Smaller, but needs a dependency or code that is
  hard to inspect.

## Consequences

Files are harder to read by eye; tests cover lossless round trips, damaged input and equal
search ranking against the frozen Phase 11 index. A page opened before a deployment rejects
the new format and shows its retry message until it is reloaded. The 100 tier is now almost
full (search 99%, catalog 98%): more content needs the measured 300 tier.
