# Static release and rollback runbook

Status: local rehearsal and private candidate preparation; Vercel selected. See [Vercel staging handoff](VERCEL_STAGING.md) for provider setup and outstanding live gates. No production site, real domain, CDN
configuration, content license or publication is authorized by this phase.

## Release blockers

- Phase 6 remediates the nine Phase 5 lockfile advisories with a tested scoped
  dependency bridge (see [ADR-012](../decisions/ADR-012-svg-security-bridge.md)).
  Re-run complete fail-closed audits at the exact release revision; do not
  use bundled SVGO browser code or accept untrusted SVG. A failed/unavailable
  audit, dependency regression, or changed SVG trust boundary blocks release.
- Vercel selected; protected project, production origin, content license and launch approval are still open.
- Local preview headers are not evidence of provider-side HTTPS/header configuration.

## Release candidate

1. Confirm accepted content commit, review manifest, locked Node/pnpm versions and
   green main CI at the exact release revision. Capture commit and CI URLs.
2. In a clean private checkout, run `pnpm install --frozen-lockfile`, `pnpm check` and
   `pnpm security:audit` (platform and Phase 0) plus an independent audit of the
   companion content repository. Treat an unsuccessful/unavailable security audit
   as a release blocker, not a green check.
3. Build the candidate with the approved production settings only after the owner
   confirms the real origin, public content license and launch timing. Default
   builds and CI use private indexing policy. Only after approval, build with
   `WATLAS_PUBLIC_INDEXING=1` and `WATLAS_SITE_URL` set to the approved HTTPS
   origin, then run budget/metadata verification using the same variables.
4. Run `pnpm release:manifest` and `pnpm release:verify`. Keep the exact
   `apps/web/dist/` and `release-output/manifest.json` together in a private release
   store indexed by commit. Verify again after copying and before deployment.
   The manifest describes the built bytes, not a signature or proof of origin.
5. Publish only the validated dist directory to a staging slot, never the Git
   checkout, private source, content validator, manifest or environment files.
   Verify static route resolution, 404 behavior, asset MIME types, search, theme,
   all workflow paths and local saved progress. Test both JS and non-JS views.
6. Configure provider TLS and security headers, caching and private staging
   access. Do not rely on robots directives for access protection. Verify
   headers in actual HTTP responses. Avoid caching HTML or the unversioned
   search index indefinitely; hashed assets may be immutable. Review CSP
   against actual inline theme/Astro hydration scripts and diagram styles;
   `scripts/quality/static-headers.mjs` is the tested loopback preview reference;
   do not add unsafe exceptions silently. Use a restrictive framing policy,
   nosniff, referrer policy and a suitable permissions policy. Enable HSTS only
   on the approved HTTPS domain after verification.
7. Review production canonical URLs, sitemap, robots, public source links and
   content licensing. Owner signs off before traffic and indexing are enabled.
   Verify live responses and logs; abort on critical errors.

## Rollback

- Retain the previous immutable, verified dist and configuration revision.
- If content integrity fails, routes or workflows break, storage compatibility
  regresses, or security headers are wrong, stop rollout and switch the hosting
  release pointer back to the previous known-good artifact/configuration.
- Invalidate HTML/search index cache as necessary. Verify old page/asset pairs
  and all smoke routes. Do not delete or reset user LocalStorage; restore
  compatibility via an explicit migration when needed.
- Record incident, release SHA, actual rollback commands, checks and follow-up.
  Provider-specific release switch, DNS/TLS and rollback execution require owner
  hosting selection and credentials; no real rollback is claimed here.

## Local public metadata rehearsal (no release)

`pnpm release:rehearse-public` uses a fixed synthetic HTTPS origin in an
isolated, ignored output directory and validates public-mode metadata and
budgets using the existing artifact check. It cleans up the temporary output
and does not replace the private dist or manifest. Run after content changes;
it is not a deploy, real-origin validation, or authorization to enable indexing.

## Public-access hardening (no indexing)

Owner authorized keeping the existing website and platform repository public on
26 December 2026. The private candidate gate remains private-only. For the
current public-access build, `pnpm release:vercel:public-access` packages the
existing verified noindex dist with per-page CSP, required response headers,
no-store, exact static routes and 404/405. No content, index setting or
production deployment is changed by packaging alone. A provider deployment
must be verified against the exact bytes before acceptance.

### Current Git deployment configuration

Repository source visibility was approved by the owner. Vercel's project root
is `apps/web`; app-local `vercel.json` calls the monorepo build from root.
Node 24.x is pinned at project and app level. `pnpm build:vercel` verifies the
noindex metadata/budget, writes the manifest, and emits Build Output API v3
under `apps/web/.vercel/output`. Vercel's static builder checks the v3 output
before its legacy static path. The configured fallback directory intentionally
does not exist so a provider that fails to recognize v3 fails rather than
serving raw dist or config. Clean output directory is required; never overwrite
an existing linked project's output. Build Output API docs:
https://vercel.com/docs/build-output-api/configuration.

PR preview and exact merged revision build logs must be checked for the
generated routing output. For an approved public HTTPS origin, run
`pnpm public:smoke https://approved-origin` with a local exact verified
candidate. This is an anonymous, bounded GET/HEAD test of all route/asset
bytes, CSP, headers, redirects, 404, noindex, MIME and cache. It fails closed
on mismatch and does not authenticate, follow redirects or deploy. Do not
claim provider acceptance from READY alone. Use provider rollback to a verified
previous deployment if the release fails; do not reset visitor data.
