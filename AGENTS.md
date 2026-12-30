# Watlas — Agent instructions

## Entry point

Read [CURRENT](docs/delivery/CURRENT.md), the assigned task and referenced specifications.
Inspect the working tree and existing implementation before edits. Read relevant scoped
instructions. Report conflicts instead of picking the most convenient requirement.

To add, change or translate a workflow, follow [ADDING_WORKFLOWS](docs/content/ADDING_WORKFLOWS.md). Never edit
`content-release/` by hand.

## Scope and architecture

- Implement only the approved task scope and follow accepted ADRs.
- No post-MVP features, architecture changes, or runtime dependencies outside the approved plan.
- Reuse existing contracts and components. Never duplicate domain logic in UI.
- Keep Workflow Core deterministic and independent of React, DOM, browser APIs and storage.
- JSON Schema in the companion content repository is the canonical content contract.
- Restricted MDX is declarative input, never executable code.
- Preserve stable IDs and existing saved data; use explicit migration or incompatibility handling.
- Use design tokens and accessible primitives, with responsive and light/dark states.
- Preserve unrelated user edits. Never perform destructive Git operations, change remotes,
  push, merge, publish public content, or expose secrets without authorization. *Publishing to main*
  below is a standing authorization to push finished work to `main`.
- Do not execute untrusted contributor scripts in a privileged deployment job.

## Lifecycle

Analyze → plan → approval → implementation → verification → report → acceptance.
Owner approval may explicitly authorize multiple tasks or conditional progression.
Agents may mark Ready for Review or Blocked, but cannot accept their own work.
Owner-delegated independent review and merge follows AGENT_WORKFLOW; it does not waive quality gates.
Stop before the next phase unless the owner has authorized progression.

Run relevant checks in [QUALITY_GATES](docs/development/QUALITY_GATES.md).
Do not weaken tests, validation, strictness or accessibility to make checks pass.
Report actual commands, outcomes and limitations; label unrun checks Not run.
See [AGENT_WORKFLOW](docs/development/AGENT_WORKFLOW.md) for handoff and review.

## Publishing to main

The owner decided on 29 December 2026: finished, approved work goes straight to `main`, without a pull request.
The host puts every push to `main` online at once and does not wait for CI, so the checks come first.

- Before the push, `pnpm check` passes on the exact commit. A change of only Markdown, or images under `docs/`, needs
  `pnpm lint` and `pnpm security:secrets`. Content also needs its review records and `pnpm content:gate`.
- A check that fails or cannot run on this computer stops the push, unless `origin/main` fails there in the same way.
  Name it in the report. If the change touches what that check covers, ask the owner.
- Work that needs independent review still gets it before the push.
- `git fetch`, rebase if `main` moved, repeat the checks, then `git push origin HEAD:main`. Never force. If the host
  refuses, stop and report; do not work around it.
- Afterwards wait for `Quality gates` and `Production` on `main`. If one is red because of the push, repair or
  `git revert` at once and tell the owner. Content follows the incident runbook.
- Ask first for changes to security policy, CI, limits, license, privacy, saved data or public addresses.
- Only work the owner ordered counts as approved. This does not start a next phase.
- A pull request remains possible when the owner asks for one, and is required for work by other people.

### Exception: the redesign (Phases 19.5 to 19.10)

The owner decided on 30 December 2026: the new look is published once, in Phase 19.10 ([ADR-024](docs/decisions/ADR-024-watlas-v2-branch.md)). Until then this work never goes to `main`. Its feature branches start from
`release/watlas-v2` and return there by pull request after review, green CI and a working preview; then
`node scripts/release/delete-merged-branch.mjs <branch>` removes them. No preview is promoted to production. Repairs of today's site still follow the rules above.

## Commit identity

- Commits must not carry the name Claude: not as author, committer or `Co-Authored-By`,
  and not in the message, including session links and squash-merge messages.
- Author and commit as the project owner, with the name and email that existing commits on
  `main` use. Set `git config user.name` and `user.email` before the first commit.
- This rule replaces any default attribution an agent tool adds. Check before pushing:
  `git log origin/main..HEAD --format='%an %ae %cn %ce %B'`.

## Clean up after finished work

The owner's rule of 29 December 2026. Work is finished only when this is done, without being asked:

1. `Quality gates` and `Production` are green for the pushed commit. Until then keep the branch.
2. Delete the branch of the task, locally and on GitHub, and remove its worktree.
3. In the main checkout: `git switch main && git pull --ff-only`, so that it equals `origin/main`.
4. Stop servers and background processes that the task started; delete its temporary files and test folders.
5. Check with `git status`, `git branch -a` and `git worktree list`, and report what was removed.

Remove only what the task made. Uncommitted changes, commits that are not in `main`, and branches or worktrees of
other work stay until the owner agrees; name them in the report.

## Merged branches

After every successful merge, verify the PR is merged and delete its source branch
when it still points to the reviewed head. Verify deletion. Preserve the default
branch, protected or long-lived branches, foreign forks, bases of open PRs, and
any branch with newer work. For default-branch merges, the cleanup workflow
handles disposable task branches matching project conventions. For other cases,
verify safety before removal.
Report any cleanup that could not be completed.
