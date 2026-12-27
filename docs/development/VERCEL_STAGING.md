# Vercel private staging handoff

> Historical (Phase 8). The site is public now; releases follow [RELEASE_RUNBOOK](RELEASE_RUNBOOK.md).

Owner selected Vercel on 25 December 2026. No project, deployment, account
credential, public domain or public content release created by Phase 8.
This procedure is staging-only, not a launch approval.

## Private release candidate

1. Verify that the repository remains private and main is the accepted revision.
   In GitHub Actions, manually run **Private release candidate** on main with the
   exact 40-character main SHA after its push Quality gates succeed. Do not
   dispatch from a PR, tag, unreviewed ref or public repository.
2. Candidate CI rechecks live privacy/current main and the exact SHA's latest
   successful push gate, frozen installs, audits, platform/Phase 0 tests, private
   artifact budget, local TLS smoke, and manifest. A failed audit or API access
   stops the pipeline. Rechecks before packaging mitigate accidental stale
   selection but are not atomic with upload or protection against repository writers.
3. Download the named SHA/run/attempt artifact using an authorized repository
   reader. It expires after 14 days; retain a verified previous deployment in a
   separately approved private store. Do not make repository public while
   candidates remain retained. GitHub artifact access is repository-reader
   access, not owner-only nor a web staging endpoint.
4. Keep its private inventory and provenance outside deployable content. In an
   isolated checkout of the exact SHA, install frozen dependencies, generate the
   catalog with `pnpm content:build`, replace only the generated
   `apps/web/dist` and `release-output/manifest.json` with exact downloaded
   candidate files (not a rebuild, and never overwrite source). Compare the
   provenance with the accepted CI run. Run:

   ```sh
   WATLAS_PUBLIC_INDEXING=0 pnpm release:verify
   WATLAS_PUBLIC_INDEXING=0 pnpm release:budget
   pnpm staging:smoke
   pnpm release:vercel
   ```

   The last command creates a unique ignored `release-output/vercel-private-*/.vercel/output/`
   directory with API v3 config and a byte-identical `static/` directory.
   All routes specify per-page CSP (shared inline hash generator), no-store
   and noindex; exact aliases, slash redirects, 404 fallback and method policy
   are covered by local config tests. No functions, source, manifest, runtime
   dependency or deployment token in the output. Only the generated output
   may be transferred after authorization.

## Provider setup — pending access and approval

- Create or identify an empty Vercel project in the owner's account/team;
  keep it unconnected to automatic Git deployments. Configure **Deployment
  Protection → All Deployments → Vercel Authentication** before the first deployment,
  without exceptions, share links or automation bypass. Verify settings and
  explicitly approved people. Standard Protection does not cover production domains.
- First CLI deployment can target Production even without `--prod`; All
  Deployments protection must be confirmed before uploading any content.
- Link only the isolated generated output's parent directory to the approved
  project using authenticated Vercel CLI or a suitably scoped connector.
  No token in source, logs, PR, chat or artifact; use provider credential
  store. Verify the target team/project IDs. Do not connect the private source
  repository to automatic builds; prebuilt upload avoids transferring source.
- After owner authorizes a protected staging deployment, deploy only with
  Vercel CLI's `vercel deploy --prebuilt` from the isolated directory, never
  `--prod`, and do not attach custom domains, promote or disable protection.
  The initial production-target caveat above still applies. Record deployment
  identifier, candidate manifest hash and exact CI links. Provider behavior
  is not claimed until verified.

## Live verification gate

Verify an unauthenticated client cannot fetch *any* page, embedded asset,
search index or error route (auth redirect/denial is expected, not a 200 with
content); verify the authorized staging session loads every route and exact
asset, actual HTTPS certificate, CSP, security headers, noindex, robots,
empty sitemap, cache policy, true 404, slash redirects and unsafe methods.
Run keyboard/no-JS and browser workflows on the actual protected deployment.
Do not bypass TLS or loosen CSP to get a green test. Vercel edge response/routing
semantics, browser performance, real access control and provider caching are
not proven by local Node HTTPS or config rule tests.

## Rollback and launch

Keep the prior deployment ID and verified private artifact/config. On failure,
do not promote, revoke access if needed, and use the approved provider rollback
mechanism to restore the prior verified deployment under protection; verify
live security, content, routes, cache and saved progress at the same origin.
Local two-slot test uses a synthetic alternate artifact and atomic file rename;
it is not a real Vercel rollback. Preserve localStorage, never reset user data.
Public origin/domain, license/repo publication, public-indexing build, security
and accessibility review, DNS and go-live must be separately approved.
No HSTS policy is assumed until actual approved HTTPS domain is verified.

Official references (checked 25 December 2026):
- https://vercel.com/docs/build-output-api/configuration
- https://vercel.com/docs/cli/deploying-from-cli
- https://vercel.com/docs/builds
- https://vercel.com/docs/deployment-protection
- https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts
