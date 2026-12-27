# Phase 13 — Content expansion and editorial system

Date: 27 December 2026. Base `e8df4f4`. [Scope and criteria](../phases/phase-13.md).
The library grew from 30 to 100 reviewed workflows: 40 AI, 35 Development, 25 Content Creation.
No new dependency, lockfile change, backend, license, indexing, analytics or cache-policy change.

## Changes

- **Content.** 70 new workflows in 14 batches of five. The first 30 were rewritten in place to
  the same standard. [Strategy](../../content/CONTENT_STRATEGY.md),
  [inventory](../../content/CONTENT_INVENTORY.md).
- **Editorial system.** [Handbook](../../content/EDITORIAL_HANDBOOK.md) and commands to create,
  check, preview, import and stamp a workflow, check links and list due reviews. A published
  change without a matching review record fails CI.
- **Discovery.** Nine new collections by work goal and four ordered learning paths, shown apart
  from collections; a guide on choosing a path; curated related workflows for all 100; 17 new
  topics, 6 tags and 10 tools.
- **Data formats** ([ADR-017](../../decisions/ADR-017-compact-wire-data.md)). The first build
  with 100 real workflows failed three limits. The limits stayed; the files became smaller.

## Performance gate with the real library (gzip bytes)

| At 100 workflows | First build | Released | Limit |
| --- | ---: | ---: | ---: |
| Catalog | 13,565 | 12,557 | 12,800 |
| First search | 17,615 | 16,312 | 26,624 |
| First search and every shard | 30,779 | 26,329 | 26,624 |
| Largest execution file | 594 | 454 | 512 |
| Files / routes | 270 / 409 | 269 / 408 | 290 / 440 |

All other limits passed both times: [SCALE_READINESS](../../development/SCALE_READINESS.md).
A synthetic library of 300 also passes, with 3% to spare on search data.

## Review of the content

Every workflow had an author, a technical reviewer, an editorial reviewer and a final verifier;
all four were different AI agents, and no human expert has reviewed the texts. Technical
reviewers ran code and commands where the environment allowed and opened the references.

| | Blocking | Major | Minor |
| --- | ---: | ---: | ---: |
| Findings, all batches | 10 | 304 | 310 |
| Open at release | 0 | 0 | 0 |

Two workflows failed their last verification, `prompt-improvement` and `form-error-a11y`. The
verifier's exact corrections were applied and checked again in the final review below.

After import, three reviewers who wrote none of it read the whole library and the platform diff.
No blocker. All findings were fixed:

| Severity | Finding |
| --- | --- |
| Major | The placeholder check missed list items, notes and metadata. |
| Major | `content:lint` ignored a mistyped option and checked the published content instead. |
| Major | A learning path asked for production logs before the feature was released. |
| Major | A related link pointed a writer to a container workflow. |
| Major | A recommended base image was no longer maintained. |
| Minor | Link check ignored unreadable files; one review date was not compared; a practice block could run in the wrong repository; a real domain in a sample address; one term with two names; a guide named a filter wrongly; outdated scaling document. |

A further independent check of those fixes passed with seven minor findings, all fixed: a
pre-release instruction that skipped the random sample, one leftover term, two gaps in the
placeholder check, an unvalidated date option and two inexact statements in this report.

## Compatibility

- All 30 published IDs, graphs, options, checklist IDs, required flags and progress versions are
  equal to those on `main`; a script compared them. Only text, discovery metadata, two time
  estimates and the patch version changed, so saved progress and bookmarks keep working.
- Search results and order equal the frozen Phase 11 index at 100 and 300 workflows.
- 189 distinct external links answered without an error on the release date.

## Commands and outcomes

Local, Node 24.24.0, Chromium. All exit 0.

| Command | Outcome |
| --- | --- |
| `pnpm check` | 584 unit and 73 browser tests, 100-tier budgets, staging and public rehearsals: PASS |
| `pnpm scale:rehearse --browser` | 100 and 300 workflows within budget; 11 browser tests at 300: PASS |
| `pnpm content:links` | 189 external links: PASS |
| `pnpm build:vercel` | 269 files, 408 routes, `noindex`: PASS |
| `pnpm security:audit` | No known vulnerabilities in either lockfile |
| Branch cleanup tests, Phase 0 suite | 2 cleanup, 40 unit and 5 browser tests: PASS |

Pull request CI, main CI, Vercel deployment, production smoke and branch deletion happen after
this file is written; their evidence is recorded in the pull request.

## Limitations

- **Companion repository.** The owner's local companion was not reachable. The content was
  committed in a local copy rebuilt from the pinned snapshot, so the revision in `release.json`
  exists only there. It is handed to the owner as a private Git bundle and was not published.
- Two workflows published before the standard keep recorded exceptions, because adding steps
  or checklist items would invalidate saved progress.
- Browser tests that assumed 30 workflows, one title or an unsharded index now read their
  expectations from the pinned snapshot. No test was removed or skipped. The first CI run failed
  because four tests passed the default 5 seconds with the larger library: search tests now build
  the index once instead of once per query, and the import tests, which start one Git process per
  file, have a 30-second limit. Their assertions are unchanged.
- The 100 tier is almost full. The next workflow moves the library to the 300 tier.
- A page left open since before this release must be reloaded before search works.
- Three workflows describe fast-changing products and are due for review in March 2027.
- Not tested: real networks, other browsers, screen readers.
