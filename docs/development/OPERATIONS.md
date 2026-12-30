# Operations

Recurring care, settings that only the owner can change, and options that need a decision.
See also [RELEASE_RUNBOOK](RELEASE_RUNBOOK.md) and [INCIDENT_RUNBOOK](INCIDENT_RUNBOOK.md).

## Settings only the owner can change

Checked on 27 December 2026: `main` has no protection, and secret scanning, push protection and
Dependabot alerts are off. All settings below are free for a public repository. Nothing here was changed.

**1. Protect `main`.** Since 29 December 2026 the owner publishes by direct push. The first two rules below would block that:
leave them off while this holds, and use only the third. Setting 2 matters more now, because it is what keeps a red
revision offline. GitHub → Settings → Rules → Rulesets → New branch ruleset, target the default branch:

| Rule | Value | Why |
| --- | --- | --- |
| Require a pull request | On, 0 required approvals | With one maintainer, a required approval would block every merge |
| Require status checks | `verify` from GitHub Actions, branches up to date | A red or untested revision cannot reach `main`, so it cannot reach production |
| Block force pushes, restrict deletions | On | History and known-good revisions stay |
| Allowed merge method | Squash | One revision per change, as today |
| Bypass list | Repository admin, for pull requests only | A way out if GitHub Actions is down |

`verify` fails if any quality job fails, is cancelled or is skipped. Do not require the other jobs or
Vercel: their names may change. Branch cleanup is not affected.

**2. Let Vercel wait for the tests.** Vercel → Project → Settings → Deployment Checks → add the GitHub
check `verify`. Production then moves only after CI has passed on the merged revision. Vercel's
documentation names no plan limit, but whether the Hobby plan offers it has not been tried.
**Force Promote** skips the check in an emergency.

**3. GitHub → Settings → Advanced Security:** secret scanning, push protection, Dependabot alerts and
private vulnerability reporting. Then a `SECURITY.md` can point to that private channel.

**4. Protect releases.** Tag ruleset for `v*` and `withdrawn/*`: block updates and deletions.

## What runs by itself

| When | Workflow | Shows |
| --- | --- | --- |
| Pull request, `main` | `Quality gates` | Lint, types, unit and browser tests, budgets, 300-workflow lab, audit, signatures, secrets, reproducible build, rollback rehearsal |
| After green `main` | `Production` | Exact bytes, routes, headers, TLS; records the release |
| Daily, 04:17 in Vietnam | `Production` | The same for the last release, plus new advisories and news on SVGO |

GitHub reports a failed run to the person who last changed the schedule, if their notification settings
allow it. GitHub **disables** a scheduled workflow in a public repository after 60 days without
activity. `Production` then also stops checking and recording merges. Once a month look at Actions →
Production; if it is disabled, choose **Enable workflow** and run it once. A daily check can miss an outage of hours: it is a check, not monitoring.

## Dependency updates

Monthly, and within a week for an advisory in something readers receive.

1. `pnpm outdated -r`. Read the release notes of what you want to update.
2. One pull request per group: Astro and its adapter; React; the diagram; search; test tools; types.
   Keep exact versions. Update `experiments/phase-0` together with the platform.
3. pnpm refuses versions younger than 24 hours and install scripts other than esbuild's. Do not switch
   these off to get an update through.
4. After an Astro update the release gate may report an unreviewed inline script. Read that script in
   `apps/web/dist/index.html`; only then list its hash in `scripts/quality/release-contract.mjs`.
   The build stops with "island loader looks different", or the budget check with "Non-literal module import", when Astro's loader changed: read it, then set
   its hash in `scripts/quality/scale-budgets.mjs`.
5. Update a GitHub Action by commit: `git ls-remote --tags https://github.com/<owner>/<action>`. Put
   the version behind it as a comment. A test rejects anything else.
6. Node.js: `.node-version`, and `engines` for a new major version. Vercel chooses the newest patch of
   Node 24 by itself; the build log prints it, and the production check would show a difference.
7. `pnpm check`, then the normal release path.

**SVG bridge ([ADR-012](../decisions/ADR-012-svg-security-bridge.md)).** Checked on 27 December 2026:
SVGO 4.1.0 is still the newest version and still asks for the vulnerable ranges, so the bridge stays.
The daily run warns when a newer SVGO appears.

**Automatic update requests** (Dependabot version updates) are an option, not in use: they are free, but
create branches and commits by a bot in this repository.

## Performance in the lab

`node scripts/quality/measure-browser-performance.mjs [--network=fast|slow-4g|slow-3g] [--runs=3]`
measures the built site with the published content on four pages and two screen sizes: LCP, CLS, the time
until the page can be used, and the response to one typical input. The slow profiles also slow the
processor four times.

These are **lab values**. Core Web Vitals proper are the 75th percentile of real visits over 28 days, on
real devices and networks. This project has no such data, because it measures no visitors. A good lab
value makes a good experience likely; it does not prove one. INP in particular cannot be measured here:
the lab sees one input per page.

## Options that need the owner

| Option | Cost | Privacy | Recommendation |
| --- | --- | --- | --- |
| Uptime service that requests one page every few minutes | Free plans exist | No reader data | Useful once the site has readers |
| Chrome UX Report | None | Google's public data, from Chrome users who opted in; nothing added to the site | Look when there is enough traffic |
| Vercel Speed Insights or Web Analytics | Limited free use | Measures visitors | Not without a privacy decision |
| Error reporting from the browser | Varies | Sends data about readers | Not without a privacy decision |
| Vercel Pro | Paid | None | Only for older rollbacks and Skew Protection |

## Browser cache

Approved by the owner on 27 December 2026. Browsers keep the scripts and styles under `/_astro/` for a
year (`public, max-age=31536000, immutable`). Their names contain a hash of their content, so changed
content always has a new name and a stored copy is never stale. Pages, data, redirects and 404 answers
stay `no-store`: a new release is visible at once, and a missing file is not remembered.

Measured in the lab on slow 4G with a slow processor: a second workflow opens in 0.8 s instead of 2.6 s
and transfers 8 KB instead of 196 KB. The first visit is unchanged.

The production check requires both rules. The rollback rehearsal fails if one name ever stands for two
contents. If wrong content was served under such a name, going back is not enough for readers who
stored it: release a changed file, which gets a new name.
