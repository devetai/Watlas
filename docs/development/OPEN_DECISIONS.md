# Open decisions

- Node 24.x and pnpm 11.25.0 pinned for Phase 1; compatibility evidence in Phase 1 report.
- Workflow v1 contract, versioned session and canonical replay restore implemented in Phase 1/2; public upstream sync and cross-tab concurrency remain pending.
- Publication of the content repository: owner approval. The owner chose a private repository on GitHub,
  devetai/watlas-workflows, on 28 December 2026. Proposal, audit and runbook are ready since Phase 17, see the last entry.
- Hosting/CDN: Vercel selected by owner in Phase 8, live on watlas.devet.dev since Phase 9. Repository protection is pending.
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

- 28 December 2026: owner approved the [licenses per asset](../community/LICENSING_PROPOSAL.md) (texts CC BY-SA 4.0, samples and
  prompts MIT-0, author tools MIT, everything else reserved) and DCO sign-off for contributors, and confirmed the right
  to license the 100 workflows, written under the owner's direction with AI assistance. This does not cover publication of
  the companion repository.

- Phase 17, waiting for the owner:
  1. License of the shared contributor documents (`docs/`, `CODE_OF_CONDUCT.md`).
  2. Contact for the code of conduct.
  3. Publication of the companion repository ([runbook](../community/COMPANION_PUBLICATION.md)).
  4. Three corrections of published text that the [IP audit](../community/IP_AUDIT.md) asks for.
  5. The website field of the GitHub repository points to an old `vercel.app` address. It works and names the right
     canonical address; `https://watlas.devet.dev` is better.
  No outside text is merged before the companion is public, and no outside code while the platform is reserved. The Phase 15 item “protect `main`” now also decides whether the content
  gate can be bypassed by someone with write access.
