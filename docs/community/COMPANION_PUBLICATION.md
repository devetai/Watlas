# Publishing the content repository

For the owner and maintainers. **The content repository is private.** The owner approved that on 28 December 2026; nothing is
public, and gates A to E are open. It keeps its history. Its licenses are chosen and come with the kit. Publishing cannot be undone: assume that everything in it, history included, stays public.

`pnpm content:readiness <repository>` lists what is still open. It reads only. It cannot give an approval.

## Gate A: decisions of the owner

1. Answer the six questions of the [licensing decision](LICENSING_PROPOSAL.md).
2. Record them in [OPEN_DECISIONS](../development/OPEN_DECISIONS.md) and `packages/content-pipeline/publication.json`,
   in a pull request that the owner approves. The two approvals are written as `approved <date>`. A test holds
   exactly the recorded answers, so it changes too.

Answered on 28 December 2026: 1 to 4. **Open: the conduct contact and the publication itself.** Stop here until all six are
answered. Decide in the same step about a license for `docs/` and `CODE_OF_CONDUCT.md`; without one, others may not
reuse or change them.

## Gate B: content without exceptions

1. Make the three corrections in the [IP audit](IP_AUDIT.md), through the pipeline, and take the exceptions out of both
   `LICENSE` files and `apps/web/src/lib/license-exceptions.ts`.
2. Recheck fast-changing pages: `pnpm content:due`.

## Gate C: prepare the repository, still private

1. Write the current kit into a new directory: `pnpm content:workspace ../watlas-kit`.
2. Choose the history:
   - **Fresh start (recommended).** Use the kit as the first commit. Nothing old can leak. The site imports
     again in Gate E, because its pinned revision is not in the new history.
   - **Keep the history.** Copy the kit over the existing repository and commit. Only if the scan of the whole history
     is clean and every author agrees that their address becomes public.

   For a fresh start, commit with the no-reply address that GitHub shows under Settings → Emails:

   ```sh
   git init -b main
   git config user.name <account>
   git config user.email <id>+<account>@users.noreply.github.com
   git add -A && git commit -m "Watlas workflows"
   ```
3. `LICENSE`, `LICENSES/` and `DCO` are in the kit. Do not edit the texts in `LICENSES/`. Replace every sentence that says a decision is pending: `README`, `CONTRIBUTING`,
   `CODE_OF_CONDUCT`, `docs/community/GOVERNANCE.md`, `docs/community/WORKFLOW_AUTHORING.md` and the issue
   form `content-proposal.yml`. Commit again. Change the shared documents
   in the platform repository first, so that both stay the same.
4. Make `WORKFLOW_AUTHORING` start with cloning the new repository. Only the preview still needs the platform.
5. In the new directory: `pnpm install --frozen-lockfile`, `pnpm content:lint`, `pnpm security:audit`,
   `pnpm content:links`.
6. From the platform: `pnpm content:readiness ../watlas-kit`. It must leave nothing open. Read the names it prints: they become
   public too.
7. An independent reviewer reads the file list, `LICENSE`, `README` and the result of step 6.

## Gate D: create it private, then open it

The owner does these steps, or approves each one. On the free plan GitHub offers branch protection, secret scanning and
private vulnerability reporting **for public repositories only**, so these settings follow directly after opening. With a
paid plan, protect `main` and turn on secret scanning before step 3 where the plan offers it. Private vulnerability
reporting, reported content and the approval of fork runs always follow after opening.

1. Create the repository **private** and push `main`. Check on GitHub that only the expected files are there.
2. Actions: read-only default token. No secret, no deploy key, no other access.
3. Make it public. Do not announce it.
4. In the same sitting:
   - Actions: approval for **all** outside contributors, not only for first-time ones;
   - protect `main`: pull request required with **0** approvals, `verify` required, no force push, no deletion. With one
     maintainer, required approval or code-owner review would block every merge, because nobody approves their own
     request. Turn them on with the second maintainer;
   - turn on secret scanning, push protection, Dependabot alerts, private vulnerability reporting and reported content.
     Name the reporting channel in a `SECURITY.md`.
5. Open test pull requests from another account: one with a broken step, one that changes content and validator together.
   Both must be red. If one is green, make the repository private and find out why.

## Gate E: connect the site

1. Import the first public commit as in the [pipeline](CONTRIBUTION_PIPELINE.md). With a fresh start the texts are the
   same, only the revision changes.
2. Update the platform: `CONTRIBUTING.md`, the about page, ADR-002 and ADR-020, links in the issue forms.
3. Announce only after one outside proposal has gone through every step.

## If something goes wrong

- **A secret was published:** revoke it first, then follow the
  [incident runbook](../development/INCIDENT_RUNBOOK.md). Making the repository private again does not undo it.
- **Text without permission:** replace it at once as described in [governance](GOVERNANCE.md), tell the owner, then decide
  about the history.
- **Too many or hostile contributions:** GitHub can limit interactions to earlier contributors for a time.
