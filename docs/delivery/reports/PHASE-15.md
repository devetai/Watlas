# Phase 15 — Production reliability

Date: 27 December 2026. Base `46d2729`. [Scope and criteria](../phases/phase-15.md).
No content change, new runtime dependency, lockfile change, backend, visitor measurement or paid
service. No GitHub, Vercel or privacy setting was changed. The live site was not rolled back.

## Changes

- **CI/CD.** One exact Node.js version in `.node-version`; a wrong version now stops the install. Every
  action is pinned to a commit, and a test keeps it so. Quality gates run as three parallel jobs with
  one result, `verify`. Read-only permissions except where a job writes. A failure while cleaning up
  one merged branch no longer blocks the others. Pull requests take about 4 minutes instead of 5,
  with more machine time in total. No package cache: the locked install takes about 4 seconds and the
  browser about 5.
- **Security.** Styles are allowed by hash, `unsafe-inline` is gone; images and fonts are off because
  the site has none; two isolation headers added. The build refuses inline scripts nobody reviewed.
  Content with invisible or direction-changing characters is refused. New: scan of the whole Git
  history for credentials, and check of the registry's signatures.
- **Production check.** After each release and every day: every file, route, redirect, header,
  caching rule and the TLS versions, compared with a fresh build of that revision.
- **Release and recovery.** Once production has passed, a version tag with notes and manifest is
  recorded. That is the list of known-good releases ([ADR-018](../../decisions/ADR-018-known-good-releases.md)).
  A rollback is rehearsed on every change, on the CI machine only.
- **Failure states.** A script that stays missing now shows a message with a reload link instead of
  loading for ever. Search offers a reload and stops waiting after 15 seconds. After a rollback,
  newer progress is described as newer, and deleting progress of a withdrawn workflow warns first.
  My Workflows no longer jumps while progress loads.
- **Speed.** Pages name their scripts up front, so the browser fetches them together.
- **Runbooks.** [Release](../../development/RELEASE_RUNBOOK.md),
  [incident and rollback](../../development/INCIDENT_RUNBOOK.md),
  [operations](../../development/OPERATIONS.md).

## Security evidence

| Subject | Result |
| --- | --- |
| Known vulnerabilities, platform and Phase 0 | None |
| Registry signatures | 480 and 443 packages verified |
| Credentials in the whole history | None in 1,824 file versions, 12 kinds searched |
| Script injection | No exploitable path found in an audit of the rendering, content and storage code |
| SVG bridge (ADR-012) | Stays: SVGO 4.1.0 is still the newest version and still asks for vulnerable ranges |
| Inline scripts | 3 reviewed; anything else fails the build |
| Trusted Types | Tried and not used: Astro's React adapter needs what it forbids |

## Lab performance

Built site with the published content, Chromium, processor slowed four times, phone and desktop, worst
value. **Lab values, not real-user data**: the site measures no visitors, so it has no Core Web Vitals
from the field.

| | Slow 4G before | Slow 4G after | Slow 3G before | Slow 3G after |
| --- | ---: | ---: | ---: | ---: |
| Largest paint (LCP) | 1.32 s | 1.38 s | 4.35 s | 4.59 s |
| Layout shift (CLS) | 0.019 | 0.019 | 0.019 | 0.019 |
| Workflow usable after | 3.7 s | 2.7 s | 12.3 s | 9.0 s |
| Explore usable after | 3.2 s | 2.3 s | 10.6 s | 6.9 s |
| Response to one input | 112 ms | 104 ms | 104 ms | 104 ms |

Slow 4G after: three runs; the others: one. Naming the scripts up front costs up to 0.25 s of LCP on
slow 3G and gains more than 3 s until the page works. LCP on slow 3G misses the 2.5 s that counts as
good. My Workflows with saved progress shifted by 0.16 to 0.31 before; a test now holds it under 0.1
at 320, 390 and 1280 px.

No size limit was raised. Closest to their limits: all search data, 26,329 of 26,624 bytes; CSS per
page, 8,097 of 8,192; the catalogue, 12,557 of 12,800. In the lab with 300 workflows Explore HTML has only
7 bytes left of 9,728. New content or visual rules must first make room.

## Verification

| Check | Result |
| --- | --- |
| Lint, governance, boundaries, types | Passed |
| Unit tests | 624 passed |
| Browser tests, including 13 new failure-state tests | 119 passed |
| Reproducible build | 270 files identical in another directory, time zone and locale |
| Rollback rehearsal to `46d2729` and `1b2aeda` | Passed: broken release noticed, every byte verified again, saved progress kept both ways |
| Production check against the live `46d2729` | Passed: 270 files, 139 pages, 556 requests, TLS 1.3 |
| Vercel build, release budget | Passed |

Scale rehearsal with 300 workflows, Phase 0 and staging rehearsal run in `Quality gates` on the pull
request; results after the merge are in the pull request and in the first release.

## Independent review

Three automated reviewers, each checked by a second one: 19 findings confirmed,
one refuted. All confirmed ones are fixed. The important ones: the 300-workflow lab did not know a new
build file; a faulty release stayed "known-good" after a rollback; reverting a phase would have blocked
the next release record; keyboard focus was lost when loading progress failed.

A second round on those fixes found six more points, also fixed: among them, a revert could be blocked by
the very release it removes, and the new message could cover the focused link. CI itself exposed an
older fault from Phase 14: on a slow device the review of a backup file did not receive keyboard focus.

## Known limits

- **Vercel publishes `main` before CI has finished.** For Phase 14 the gap was 4 min 40 s. Closing it
  needs two owner settings, described in [OPERATIONS](../../development/OPERATIONS.md#settings-only-the-owner-can-change).
- The rollback button in Vercel was not pressed. On the free plan it reaches only the previous release.
- In this release every page view downloads the scripts again, because the policy is `no-store`. The owner
  approved a browser cache for them afterwards; see [OPERATIONS](../../development/OPERATIONS.md#browser-cache).
- Tested only in Chromium with emulated networks, not on phones, Safari or Firefox.
- The daily check is not monitoring: an outage can last hours before it is seen.
