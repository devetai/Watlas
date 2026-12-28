# Phase 17 — Open source and community

Date: 28 December 2026. Base `5922871`. [Scope](../phases/phase-17.md). No license was granted, nothing was published, and
no repository setting, runtime dependency, budget or published workflow text changed.

## Findings and changes

| Found | Now |
| --- | --- |
| Writing a workflow needed the platform, its browser tests and knowledge of the code | One command writes a complete content repository. It needs Node.js, pnpm and four packages |
| No guide, templates, code of conduct or review checklist | All present, in Vietnamese; templates also for the later content repository |
| A review was a dated line that one person could write for their own text | Author and two reviewers differ, a listed maintainer accepts, dates and intervals are checked |
| Collections and guides had no review record | They share one |
| Import took any commit | Only states of the content repository's `main` that meet the standard |
| The host published a merge before CI had finished and never looked at reviews | The host build stops when a text has no valid review |
| Nothing kept content and rules apart | `content:gate`, in CI and for maintainers from `main` |
| 25 packages inside the browser scripts without their license notices | `/third-party-notices.txt`, written from the real bundle |
| Tables and invisible characters reached readers unnoticed | Refused, with the reason |

Documents: [contributing](../../../CONTRIBUTING.md), [authoring](../../community/WORKFLOW_AUTHORING.md),
[pipeline](../../community/CONTRIBUTION_PIPELINE.md), [governance](../../community/GOVERNANCE.md),
[licensing proposal](../../community/LICENSING_PROPOSAL.md), [audit](../../community/IP_AUDIT.md),
[publication runbook](../../community/COMPANION_PUBLICATION.md), [ADR-020](../../decisions/ADR-020-contribution-gates.md).

## Acceptance

| Criterion | Evidence |
| --- | --- |
| A contributor can write and check a workflow alone | A reviewer without knowledge of the project used only the guide: 11 nodes, two branches, both followed in a browser. It also made about 60 typical mistakes; unclear messages were rewritten |
| A maintainer can review and import safely | Edit, import, stamp, gate, lint and build repeated from the document in a copy |
| The gate cannot be bypassed | About 50 attempts in two rounds. The holes found are closed and tested. **Limits remain**, see below |
| No change of ownership or license | A test fails when a license file or a recorded decision appears |
| Contribution documents complete | Every topic of the task has a document |

## Evidence

| Check | Result |
| --- | --- |
| Unit tests; browser tests (one waited too little on a slow machine; corrected) | 681 passed; 123 passed |
| Lint, types, license policy (361 packages), secret scan of the whole history, audit and signatures of three lockfiles | Pass |
| Budgets, unchanged limits | Files 276 of 290, the rest as in Phase 16 |
| Scale rehearsal at 100 and 300 workflows, with browser | Pass |
| Rollback rehearsal from and to v1.0.0; reproducible build | Pass, saved progress kept |
| Release candidate, staging and public smoke tests | Pass |
| Complete content release in a copy: edit, import, stamp, gate with and without the source, lint, unit tests, revert | Pass |
| Review | Four independent reviewers, then three on the corrections, then one on the last change. All findings were fixed, except rare forms of `~~` in and around code spans and of code blocks left open inside a list, which the check may judge wrongly |

## Limits

- `main` is not protected. Someone with write access can push past every pull request check, or record a review that never
  happened. The host still refuses text without a record.
- Without `--source=`, a pull request can invent where its text came from. CI cannot check this while the content
  repository is private, so the maintainer's own run is a required step.
- One maintainer exists. Two independent reviewers are needed for their own texts; named assistants are allowed.
- The CI of the content repository was simulated locally. It has never run on GitHub.
- The history of the owner's local content repository was not available for the scan.
- 42 of 100 workflows were not read for copied passages. Three corrections wait, see the audit.

## Waiting for the owner

Listed in [OPEN_DECISIONS](../../development/OPEN_DECISIONS.md): licenses, terms, authorship, conduct contact, publication,
three text corrections, repository settings. Phase 18 was not started.
