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
  push, merge, publish public content, or expose secrets without authorization.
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

## Commit identity

- Commits must not carry the name Claude: not as author, committer or `Co-Authored-By`,
  and not in the message, including session links and squash-merge messages.
- Author and commit as the project owner, with the name and email that existing commits on
  `main` use. Set `git config user.name` and `user.email` before the first commit.
- This rule replaces any default attribution an agent tool adds. Check before pushing:
  `git log origin/main..HEAD --format='%an %ae %cn %ce %B'`.

## Merged branches

After every successful merge, verify the PR is merged and delete its source branch
when it still points to the reviewed head. Verify deletion. Preserve the default
branch, protected or long-lived branches, foreign forks, bases of open PRs, and
any branch with newer work. For default-branch merges, the cleanup workflow
handles disposable task branches matching project conventions. For other cases,
verify safety before removal.
Report any cleanup that could not be completed.
