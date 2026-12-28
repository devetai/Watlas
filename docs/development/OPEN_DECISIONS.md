# Open decisions

- Node 24.x and pnpm 11.25.0 pinned for Phase 1; compatibility evidence in Phase 1 report.
- Workflow v1 contract, versioned session and canonical replay restore implemented in Phase 1/2; public upstream sync and cross-tab concurrency remain pending.
- Public content repository remote and license: owner approval before public release. Phase 4
  local companion revision and private vetted snapshot exist; no remote has been created.
- Hosting/CDN: Vercel selected by owner in Phase 8. Project/account, All Deployments authentication, live TLS/headers, repository protection and origin/domain remain pending before deployment/production.
- Git remote connection: direct HTTPS TLS certificate error in this environment; do not disable
  verification. Private GitHub sync through connector is authorized; public content publication remains unapproved.
- Production logo/font verification and performance budgets: prototype/release review.

- Phase 6 security bridge resolves the previously audited domutils/css-what graph;
  upstream SVGO compatible semver support is pending. Re-check for new advisories
  before each release and remove bridge after supported update passes regression.
  No bundled SVG browser usage or untrusted input authorized.

- 26 December 2026: owner explicitly chose to retain the already-public website
  and Public platform GitHub repository, allowing PRs/pushes. This is a change
  to the earlier closed-source visibility direction, not an open-source license.
  Do not enable search indexing or publish the separate content repository without
  separate approval. The private-candidate workflow remains disabled by its
  live repository-visibility gate; never weaken that gate.

- Phase 10 owner authorized expansion of workflow content in the existing public
  platform repository/site; companion publication/licensing remains pending.
  No analytics, visitor tracking or feedback data collection authorized.

- Phase 15, waiting for the owner; reasons and steps in [OPERATIONS](OPERATIONS.md):
  1. Protect `main` and require `verify`.
  2. Vercel Deployment Checks, so that production waits for `verify`.
  3. GitHub secret scanning, push protection, Dependabot alerts and private vulnerability reporting;
     then a `SECURITY.md` that names the channel.
  4. An uptime service, when the site has readers.

- 27 December 2026: owner approved the browser cache for hashed files under `/_astro/`
  ([rules](OPERATIONS.md#browser-cache)). Everything else stays `no-store`.

- Phase 16, waiting for the owner; meaning and recommendation in [SEARCH_LAUNCH](SEARCH_LAUNCH.md):
  Search Console, a feedback channel, visitor measurement.
- 28 December 2026: owner approved indexing of the public site by search engines, asked together with
  consent to publish the texts without a public license. This grants readers no license and does not
  cover the companion repository, visitor measurement or data collection.
