# ADR-015: Static Explore pages with on-demand filtering

Status: Accepted for Phase 12 under the owner's delegated authority.

## Context

Explore renders every workflow into HTML and repeats all of them in hydration props, so the
first load grows with the library even though 30 entries are visible.

## Decision

- Unfiltered browsing is static: page 1 at the existing routes, later pages at
  `/vi/explore/page/N/` and `/vi/explore/<domain>/page/N/`, linked with ordinary anchors.
- Static entries are passed to the island as a slot, not as props.
- Any filter or keyword loads the shared catalog and pages in the browser with `?page=N`,
  as in Phase 11. Unfiltered `?page=N` links from Phase 11 redirect to the static page.
- Page size stays 30, so the published routes do not change at 30 workflows.

## Alternatives

- **Static pages for every filter combination.** Rejected: route explosion.
- **Infinite scroll.** Rejected: no usable fallback without JavaScript or stable URLs.

## Consequences

The first filter needs a request; failure keeps static browsing available. Paginated pages
need unique titles and descriptions and are included in the sitemap policy.
