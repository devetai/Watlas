# Watlas Platform

Interactive workflow atlas for developers and tech creators, in Vietnamese first and in English where a reviewed
translation exists.
https://watlas.devet.dev

**License**, per kind of asset; [LICENSE](LICENSE) has the exact scope and exceptions:

| Part | License |
| --- | --- |
| Workflow texts, collections, guides | [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt) |
| Code samples and prompts in them | [MIT-0](LICENSES/MIT-0.txt) |
| Author tools: schema, validator, templates | [MIT](LICENSES/MIT.txt) |
| Everything else: website, build tools, design, documents, name and logo | All rights reserved |

The content is written in a separate repository, `watlas-workflows`, which is not public yet.

**Agents and maintainers who add workflows:** [runbook](docs/content/ADDING_WORKFLOWS.md).

**Muốn đóng góp?** Đọc [CONTRIBUTING](CONTRIBUTING.md) và [hướng dẫn soạn workflow](docs/community/WORKFLOW_AUTHORING.md).

Start with [AGENTS.md](AGENTS.md), [current delivery state](docs/delivery/CURRENT.md),
and the [product requirements](docs/product/PRD.md).

Gate G0 establishes governance. Phase 0 is an isolated technical experiment;
production architecture starts only after review.

## Local development

Use the Node.js version in `.node-version`, pnpm 11.25.0 and OpenSSL CLI on PATH (private TLS rehearsal). From the platform root:

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm check
pnpm dev
```

The root dev/build/typecheck commands independently validate the reviewed content snapshot
before invoking Astro. The Vietnamese library includes 100 workflows, 18 curated
collections, four learning paths, guided workspace, search, Explore, guides and local My Workflows. The Phase 0 experiment remains isolated.

The companion repository owns content, taxonomy and authoring validation. Maintainers import a
reviewed commit as described in the [contribution pipeline](docs/community/CONTRIBUTION_PIPELINE.md).
Only allowlisted data bytes are copied; the platform validates them and stores per-file hashes for
standalone builds. No contributor code is run. Writing content needs only Node.js and pnpm, not the
browser, OpenSSL or the full check above.

Quality checks run from the root. To use an existing local Chromium, set
PLAYWRIGHT_CHROMIUM_EXECUTABLE to its executable. Only in a constrained, isolated local test
environment, WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER=1 allows testing without Chromium
sandboxing; CI keeps it enabled. The browser tests serve the built dist on loopback only.

See [Phase 4 report](docs/delivery/reports/PHASE-04.md), [Phase 3 report](docs/delivery/reports/PHASE-03.md) and [Phase 2 report](docs/delivery/reports/PHASE-02.md) for evidence and limitations.

## Release preparation

**Running the site:** [release runbook](docs/development/RELEASE_RUNBOOK.md),
[incident and rollback runbook](docs/development/INCIDENT_RUNBOOK.md),
[operations](docs/development/OPERATIONS.md), [Phase 15 report](docs/delivery/reports/PHASE-15.md).
**Search and sharing:** [architecture](docs/architecture/SEO.md) and [launch gate](docs/development/SEARCH_LAUNCH.md). The site is open to search engines since v1.0.0.
For the origin of the release artifact see [Phase 5 report](docs/delivery/reports/PHASE-05.md). After the production build, run `pnpm release:manifest` then `pnpm release:verify` to verify the exact static artifact. The manifest holds only hashes of public files; it is attached to each release and is not part of the site.

## Dependency security

Run `pnpm security:audit` for both independent lockfiles (platform and Phase 0). The audit
requires registry access and fails on advisory findings or errors; it runs on PR and main CI.
See [the security bridge decision](docs/decisions/ADR-012-svg-security-bridge.md) and
[Phase 6 report](docs/delivery/reports/PHASE-06.md) for its scope and removal conditions.

## Product and UX review

See [Phase 7 report](docs/delivery/reports/PHASE-07.md) for built-browser journey evidence, responsive improvements and remaining launch prerequisites.

## Staging readiness

Historical: Phase 8 prepares private candidate CI, authenticated local HTTPS rehearsal and Vercel static-only output. See [Vercel staging handoff](docs/development/VERCEL_STAGING.md) and [Phase 8 report](docs/delivery/reports/PHASE-08.md). No automatic deploy or public launch.

Phase 12 prepares the static library for 100–300 workflows without a backend. See
[scaling and budgets](docs/development/SCALE_READINESS.md) and the
[Phase 12 report](docs/delivery/reports/PHASE-12.md).

Phase 14 polishes the reader experience: [UX audit](docs/design/UX_AUDIT.md) and
[Phase 14 report](docs/delivery/reports/PHASE-14.md).

## Content

See the [content strategy](docs/content/CONTENT_STRATEGY.md), [editorial handbook and authoring
commands](docs/content/EDITORIAL_HANDBOOK.md), [inventory](docs/content/CONTENT_INVENTORY.md) and
[Phase 13 report](docs/delivery/reports/PHASE-13.md).

## Languages

Vietnamese owns every workflow; a translation holds only words and appears after review. See
[ADR-021](docs/decisions/ADR-021-languages.md) and the [translation guide](docs/content/TRANSLATION_GUIDE.md).

## Community

[Governance](docs/community/GOVERNANCE.md), [review checklist](docs/community/REVIEW_CHECKLIST.md),
[licensing decision](docs/community/LICENSING_PROPOSAL.md), [IP audit](docs/community/IP_AUDIT.md),
[publication runbook](docs/community/COMPANION_PUBLICATION.md) and [Phase 17 report](docs/delivery/reports/PHASE-17.md).
