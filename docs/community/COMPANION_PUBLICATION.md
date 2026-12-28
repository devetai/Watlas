# Publishing the content repository

For the owner and maintainers. **Nothing here has been done.** The content repository is local, has no remote and no
license. Publishing cannot be undone: assume that everything in it, history included, stays public.

`pnpm content:readiness <repository>` lists what is still open. It reads only. It cannot give an approval.

## Gate A: decisions of the owner

1. Answer the six questions of the [licensing proposal](LICENSING_PROPOSAL.md).
2. Record them in [OPEN_DECISIONS](../development/OPEN_DECISIONS.md) and `packages/content-pipeline/publication.json`,
   in a pull request that the owner approves. A test compares the file with “nothing decided”, so it changes too.

Stop here until all six are answered.

## Gate B: content that may be licensed

1. Make the three corrections in the [IP audit](IP_AUDIT.md), through the pipeline.
2. Recheck fast-changing pages: `pnpm content:due`.

## Gate C: prepare the repository, still private

1. Write the current kit into a new directory: `pnpm content:workspace ../watlas-kit`.
2. Choose the history:
   - **Fresh start (recommended).** Use the kit as the first commit. Nothing old can leak. The site must import again
     from the new commit, because its pinned revision is not in the new history.
   - **Keep the history.** Copy the kit over the existing repository and commit. Only if the scan of the whole history
     is clean and every author agrees that their address becomes public.
3. Add the approved `LICENSE` file or files, exactly as published by their authors. State the license per kind of asset
   in `README.md`, and replace every sentence that says a decision is pending: `README`, `CONTRIBUTING`,
   `CODE_OF_CONDUCT`, `docs/community/GOVERNANCE.md`, `docs/community/WORKFLOW_AUTHORING.md`. Change the shared documents
   in the platform repository first, so that both stay the same.
4. Make `WORKFLOW_AUTHORING` start with cloning the new repository. Only the preview still needs the platform.
5. In the new directory: `pnpm install --frozen-lockfile`, `pnpm content:lint`, `pnpm security:audit`,
   `pnpm content:links`.
6. From the platform: `pnpm content:readiness ../watlas-kit`. It must report nothing.
7. An independent reviewer reads the file list, `LICENSE`, `README` and the result of step 6.

## Gate D: create it private, then open it

The owner does these steps, or approves each one.

1. Create the repository **private** and push `main`.
2. Protect `main`: pull request required, `verify` required, review of code owners required, no force push, no deletion.
3. Actions: read-only default token, approval for every outside contributor, only the pinned actions.
4. Turn on secret scanning, push protection, Dependabot alerts and private vulnerability reporting. Name the reporting
   channel in a `SECURITY.md`.
5. Open a test pull request from a fork account while the repository is still private to the team, or right after
   opening: one with a broken step, one that changes content and validator together. Both must be red.
6. Make it public.

## Gate E: connect the site

1. Import the first public commit as in the [pipeline](CONTRIBUTION_PIPELINE.md). With a fresh start the texts are the
   same, only the revision changes.
2. Update the platform: `CONTRIBUTING.md`, the about page, ADR-002 and ADR-020, links in the issue forms.
3. Announce only after one outside proposal has gone through every step.

## If something goes wrong

- **A secret was published:** revoke it first, then follow the
  [incident runbook](../development/INCIDENT_RUNBOOK.md). Making the repository private again does not undo it.
- **Text without permission:** remove it from the current version and the site at once, tell the owner, then decide about
  the history.
- **Too many or hostile contributions:** GitHub can limit interactions to earlier contributors for a time.
