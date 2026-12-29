# Release runbook

How a change reaches https://watlas.devet.dev, how it is checked, and how the result is recorded.
If something is wrong in production, go to [INCIDENT_RUNBOOK](INCIDENT_RUNBOOK.md).
Recurring care of the project: [OPERATIONS](OPERATIONS.md). Reasons: [ADR-018](../decisions/ADR-018-known-good-releases.md).

## The path of a change

Since 29 December 2026 the usual path is a direct push: the checks of [AGENTS.md](../../AGENTS.md), "Publishing to main",
run on the author's computer, then steps 4 to 6 follow. Steps 1 to 3 and 7 apply when a pull request is used.

| Step | Who | What happens |
| --- | --- | --- |
| 1. Pull request | GitHub Actions | `Quality gates`: three jobs in parallel, summed up by `verify` |
| 2. Preview | Vercel | Builds the branch; the preview is behind Vercel login |
| 3. Squash merge to `main` | Owner or delegate | Only with a review, green `verify` and a ready preview |
| 4. Deployment | Vercel | `pnpm build:vercel`, then **live at once** (see below) |
| 5. `Quality gates` on `main` | GitHub Actions | The same jobs on the merged revision |
| 6. `Production` | GitHub Actions | Compares production with a fresh build, byte by byte; records a release |
| 7. Branch cleanup | GitHub Actions | Deletes the merged branch if nobody changed or needs it |

**Known gap.** Vercel does not wait for step 5: for Phase 14 the site was live 4 min 40 s before
CI ended. The owner can close it with the two settings in
[OPERATIONS](OPERATIONS.md#settings-only-the-owner-can-change).

## Release checklist

Before the push or merge:

- [ ] Work that needs an independent review has one, of its last commit.
- [ ] Direct push: the checks named in AGENTS.md passed on that same commit. Pull request: `verify` and Vercel are green on it.
- [ ] Saved reader data: keys and formats are unchanged, or a migration is tested in both directions.
      The rollback rehearsal in CI passed.
- [ ] No limit was raised and no test disabled.
- [ ] `version` in `package.json` names the right line (see below).
- [ ] Commits carry the project owner's identity, as [AGENTS.md](../../AGENTS.md) requires.

After the push or merge:

- [ ] `Quality gates` and `Production` are green for the merged revision.
- [ ] The release exists and names that revision.
- [ ] The branch is gone.

## Versions

A version is a Git tag with a GitHub release. It means: production was seen serving exactly this
revision. Nothing else gets a tag.

- `version` in the root `package.json` names the line, for example `0.15.0`. The first release of a
  line takes that number; each later one takes the next patch number by itself.
- **Minor**: a phase, or a change readers notice. Set it in the same change.
- **Patch**: everything else. Nothing to do.
- **Major**: saved progress, the workflow contract or a public address stops working. Needs the owner.
- `1.0.0` is reserved for the owner's decision to open the site to search engines.

The release notes list the merged changes since the previous release. The attached `manifest.json`
holds the SHA-256 of every published file. Preview the notes with `pnpm release:version` after
`VERCEL_ENV=production pnpm build:vercel`; it writes to `release-output/` and publishes nothing.

## Known-good releases

A tag proves that all tests passed and that production served exactly this version. It cannot prove
that the version has no fault. The last known-good release is therefore the newest one that nobody
withdrew: `node scripts/release/version.mjs known-good` prints it. How to withdraw one is in
[INCIDENT_RUNBOOK](INCIDENT_RUNBOOK.md#roll-back). If no such release exists, it prints
`46d272977447cc620e4907aa0f14506f98c9b892` (Phase 14).

A build can be repeated: the same revision gives the same bytes in another directory, time zone,
locale and on another machine. CI checks that on every change (`pnpm release:reproduce`), and the
production check depends on it. A release therefore needs no stored copy of the site.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm check` | All local gates |
| `VERCEL_ENV=production pnpm build:vercel` | The build that Vercel runs for `main`; needs `apps/web/.vercel/output` to be absent |
| `pnpm release:reproduce` | Build again elsewhere and compare; run after `pnpm build` and `pnpm release:manifest` |
| `pnpm release:rehearse-rollback <revision>` | Practise a rollback on this machine |
| `pnpm production:check https://watlas.devet.dev --revision=<tag>` | Is production serving this release? |
| `pnpm public:smoke https://watlas.devet.dev` | The same comparison with the build in this checkout |

The production commands only read: GET, HEAD and TLS handshakes, about 560 requests.

## Build and hosting

Vercel's project root is `apps/web`. `apps/web/vercel.json` calls the build from the repository root.
The build checks metadata and budgets, writes the manifest and creates Build Output API v3 files with
exact routes, security headers and the committed indexing policy. The configured fallback directory deliberately does not
exist, so a provider that ignores that output fails instead of publishing raw files.

The site is open to search engines since v1.0.0 ([policy](../decisions/ADR-019-committed-indexing-policy.md)).
A rollback to an earlier release closes it again: `Disallow` and `noindex` for as long as it is live.

`Private release candidate` and [VERCEL_STAGING](VERCEL_STAGING.md) date from the time the repository
was private. That workflow refuses to run in a public repository, which is intended.
