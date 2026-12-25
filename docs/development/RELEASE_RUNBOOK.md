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
