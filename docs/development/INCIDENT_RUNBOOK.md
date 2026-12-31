# Incident and rollback runbook

For the moment something is wrong on https://watlas.devet.dev. Stop the damage first, look for the
cause afterwards. The site has no accounts, server or database: readers' progress is only in their own
browser, so no action here can restore it, and a bad release can damage it.

## Is it an incident?

| Level | Examples | Act |
| --- | --- | --- |
| 1 | Site down, readers lose saved progress, foreign code or content served, a secret published | Now: roll back or contain |
| 2 | Search, Explore or a group of workflows broken; security headers missing | Same day: roll back unless a fix is ready within the hour |
| 3 | One page wrong, a layout defect, a failed check with no effect on readers | Normal pull request |

## Look

Work in an up-to-date clone: releases and merges are made on GitHub.

```bash
git fetch origin --tags && pnpm install --frozen-lockfile
```

1. `pnpm production:check https://watlas.devet.dev --revision=<release tag>` or run the
   `Production` workflow by hand. The first line that fails says what differs.
2. Open the site in a private window. Check https://www.vercel-status.com and the deployment log.
3. Write down the time, the revision that is live and what readers see.

| Failure | Likely cause |
| --- | --- |
| `differs from manifest` right after a merge | The deployment is still running, or a newer one is live |
| `differs from manifest` later | Another deployment, a rollback nobody recorded, or a Node.js version on Vercel that builds differently |
| Header or `Cache-Control` | Changed host settings, or a deployment that skipped `pnpm build:vercel` |
| Certificate, redirect or `Strict-Transport-Security` | Domain or DNS settings at the host |
| Status 403 or 429 for the check only | The host's bot protection stopped the check, not readers |

## Roll back

Allowed when a level 1 or 2 problem comes from a release. It needs the owner, or someone the owner
named, because it changes production. An agent prepares and verifies; it does not do this on its own.

1. In Vercel open the project, then **Deployments**. Find the last production deployment before the
   broken one; its commit must be the revision of a known-good release. Before `v0.15.0` that is Phase 14,
   `46d272977447cc620e4907aa0f14506f98c9b892`.
2. Choose **Instant Rollback** and confirm. No build runs. On the free Hobby plan only the
   **immediately previous** production deployment can be chosen. For an older one, use the next section.
3. Verify: run the `Production` workflow with `revision` set to the tag you went back to, or to the full
   SHA of 40 characters.
4. Mark **every** release newer than the one you went back to, if it has a tag. The daily check and
   the rehearsal in CI then use the version that is live:

   ```bash
   git tag withdrawn/v0.15.3 v0.15.3 && git push origin withdrawn/v0.15.3
   ```

   `node scripts/release/version.mjs known-good` must now print the version you went back to.
   Also open the marked release on GitHub and set it to **pre-release**, for people who look there.
5. **New merges no longer go live now.** Vercel stops assigning the domain after a rollback, until
   you undo it.
6. Fix with a pull request, or revert the broken merge. When its deployment is ready, open the
   production deployment, choose **Manage**, select the new deployment and confirm. That also turns
   automatic assignment on again. With the CLI: `vercel promote <deployment>`.
7. The `Production` run of the fix waits ten minutes after green tests for the new version. If you
   promoted later, it has failed: open it and choose **Re-run failed jobs**. Only this run records
   the release; a run started by hand does not.

### If Instant Rollback is not possible

First mark the broken release and every newer one, as in step 4 above. Otherwise CI rehearses a rollback
to the broken version and may refuse the revert. If that has happened, mark them and re-run the failed job.

Then revert on a branch, never by force-pushing `main`:

```bash
git switch -c fix/revert-broken-release origin/main
```

```bash
git revert --no-edit <broken squash commit>
```

For a content release this restores text and reviews together; the content gate recognises an exact earlier state and
says so. If it refuses, something else changed in the same files since then: import a corrected version instead.

Open a pull request, wait for `verify`, merge. This takes about ten minutes. The revert also restores the old `version` in `package.json`; that is fine,
the next release still gets the next free number.

### Readers' data

- Never remove or rewrite `watlas:*` keys to repair a release.
- **Fix forward instead of rolling back** if the broken release added workflows or changed a
  `progressVersion` or a workflow's graph, unless readers are being harmed. After a rollback the older
  version cannot use that new progress. It keeps it, and says that it may work again later, but a reader
  can still choose to delete it. Versions before 0.15.0 keep it too, but call it outdated and do not
  warn before deleting. See what a release changed with
  `git diff --stat <known-good tag> <broken commit> -- content-release`.
- `1b2aeda` (Phase 13) and older lack the protection against two tabs overwriting each other and the
  backup file. Prefer `46d2729` or newer.
- Before going back past a change of a stored format, check that the older version keeps the newer
  data untouched. CI rehearses this for the last known-good release; for an older one run
  `pnpm release:rehearse-rollback <revision>`.

## Rehearse

`pnpm release:rehearse-rollback <revision>` practises all of this on one machine, in about 25 seconds:
it builds both releases, releases the new one, then a broken one, requires the smoke test to notice,
goes back, verifies every byte, and has a browser continue saved work on the old and again on the new
version. CI runs it on every change against the last known-good release. It does not prove that the
button in Vercel works; the owner should try that once on a Vercel project without readers.

## A secret was published

1. **Revoke it at the service that issued it.** Deleting the file does not help: the repository is
   public and its history has been copied.
2. Replace it, and look at the service's log for use by others.
3. Remove it in a normal pull request. Rewriting history needs the owner's explicit approval.
4. Never paste the value into an issue, a log or a chat.

This project needs no secrets today: no workflow uses one.

## A vulnerable dependency

`pnpm security:audit` fails in CI or in the daily run. Check whether the code reaches readers: only
`react`, `react-dom`, `minisearch` and what they load do, and in releases before Phase 19.7 `@xyflow/react` and `@dagrejs/dagre`. If yes, treat it as level 2.
Otherwise update within a week, as described in [OPERATIONS](OPERATIONS.md#dependency-updates).

## Afterwards

Within a few days write down, without blaming anyone: what readers saw and for how long, how it was
noticed, the cause, what helped, and one change that would have prevented it or shown it sooner. Put it
in `docs/delivery/reports/INCIDENT-<date>.md`.
