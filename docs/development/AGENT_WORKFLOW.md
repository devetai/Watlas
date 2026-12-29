# Agent workflow

Context: root AGENTS → CURRENT and task → relevant specifications/ADRs → scoped instructions →
implementation/tests. No whole-repo reread unless necessary.
Plan with change areas, risks and tests. Owner approval may cover a bounded group of tasks.
One task/branch where practical; don't alter unrelated user work. Status:
Draft → Ready → Plan Approved → In Progress → Ready for Review → Accepted.
Changes Requested returns to implementation; Blocked reports reason. Owner accepts phase, or explicitly delegates acceptance and merge to independent reviewers.
When delegated, assign non-overlapping review areas, require independent verdicts and evidence,
resolve blocking findings and re-review the affected areas. The implementer coordinates but cannot
self-approve. Merge only after all required verdicts and applicable quality gates pass; respect
branch protection. Delegated merge is not authorization for the next phase.
One completion report includes diff, criteria/evidence, actual test commands/outcomes,
limitations and scope deviations. Store handoff in repo, not chat memory.

Finished work goes to `main` without a pull request, under the conditions of "Publishing to main" in AGENTS.md.
Required verdicts and gates then apply before the push instead of before the merge.

After merge, verify merged status and remove the same-repository feature branch
as instructed in AGENTS.md. Verify that it is gone. If cleanup is blocked or the
branch advanced, report the outstanding branch and reason.

Cleanup recovery runs on trusted pushes to main or a manually dispatched
default-branch workflow, with no candidate checkout. It scans at most the
latest 50 closed PRs updated recently and merged within seven days; if a
branch is outside this window or the run is blocked, verify and clean up
manually. Never delete newer, protected or dependent work.
