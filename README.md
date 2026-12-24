# Watlas Platform

Vietnamese-first interactive workflow atlas for developers and tech creators.
Private platform repository; planned companion public content repository is
`../watlas-workflows`.

Start with [AGENTS.md](AGENTS.md), [current delivery state](docs/delivery/CURRENT.md),
and the [product requirements](docs/product/PRD.md).

Gate G0 establishes governance. Phase 0 is an isolated technical experiment;
production architecture starts only after review.

## Local development

Use Node 24 and pnpm 11.25.0. From the platform root:

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm check
pnpm dev
```

The root dev/build/typecheck commands generate and validate the pinned fixture catalog
before invoking Astro. The current web site includes an interactive Vietnamese workflow workspace with two demo
workflows, excluded from indexing. Discovery adds keyword search, faceted Explore, demo collections,
guides and local bookmarks/My Workflows. The Phase 0 experiment remains isolated.

Quality checks run from the root. To use an existing local Chromium, set
PLAYWRIGHT_CHROMIUM_EXECUTABLE to its executable. Only in a constrained, isolated local test
environment, WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1 allows testing without Chromium
sandboxing; CI keeps it enabled. The browser tests serve the built dist on loopback only.

See [Phase 3 report](docs/delivery/reports/PHASE-03.md) and [Phase 2 report](docs/delivery/reports/PHASE-02.md) for evidence and limitations.
