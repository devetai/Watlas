# Adding or changing workflows: runbook for agents

The whole way from an order of the owner to the live page. It orders the steps and names the traps; the linked documents
hold the rules. Read it to the end before you start.

## How it fits together

```text
devetai/watlas-workflows (private)  →  devetai/Watlas (public)  →  Vercel  →  watlas.devet.dev
content/ : write here                  content-release/ : copy      deploys every push to main
```

- **Write only in the content repository.** `content-release/` in the platform repository is a verified copy. An edit there
  fails the checks.
- The import copies one commit of the content repository's `main` and records its SHA in `release.json`.
- `reviews.json` records who wrote, reviewed and accepted each text. A text without a fitting record cannot be deployed.
- Read next: [editorial handbook](EDITORIAL_HANDBOOK.md) (standard), [authoring guide](../community/WORKFLOW_AUTHORING.md)
  (file format, every check and its fix), [review checklist](../community/REVIEW_CHECKLIST.md),
  [pipeline](../community/CONTRIBUTION_PIPELINE.md) (what each step refuses), [translation guide](TRANSLATION_GUIDE.md).

## What needs the owner

| Decision | Rule |
| --- | --- |
| Topics, number of workflows, translations | The owner orders them. Propose first when the order leaves them open |
| Author and acceptance | A person answers for each Vietnamese workflow, so the record names the owner's account as author even when an agent wrote the text. Say this in your plan and in the pull request. A translator may be `ai:<name>` |
| Push to `main` of the content repository, merge in the platform repository | Only when the owner's order, or a rule they gave, covers it. Otherwise stop with a branch or pull request and ask |
| `progressVersion` goes up | Readers start again. Ask for this one by name, every time |
| License, visibility, limits, exceptions | Never part of content work |

## 1. Set up

Node 24 and pnpm 11.25.0. Both repositories next to each other, with full history. Your session needs access to both; the
content repository is private, so ask the owner if it is refused.

```sh
git clone https://github.com/devetai/watlas-workflows
git clone https://github.com/devetai/Watlas
(cd watlas-workflows && pnpm install --frozen-lockfile && pnpm content:lint)
(cd Watlas && pnpm install --frozen-lockfile)
```

In both, set `git config user.name` and `user.email` to those of the latest commits on `main`. No commit names an
assistant: see "Commit identity" in [AGENTS](../../AGENTS.md).

## 2. Write, in the content repository

1. Create a branch. Search `content/discovery.json` for close neighbours: improve one rather than add a twin.
2. `pnpm content:new <id> <domain> "<title>" --topic=<topic>`. The ID becomes the address and never changes.
   Leave `--topic` out to see the topics. Copy nothing from other sources without its license.
3. Write the graph in `workflow.json`, then `vi/*.mdx`, then the entry in `content/discovery.json`: relations, difficulty,
   aliases, and a place in a collection where it fits. Published IDs in `related` and collections must exist.
4. `pnpm content:lint`, `pnpm content:outline <id>`, `pnpm content:links <id>`.
5. Preview from the platform repository: `pnpm content:preview --content=../watlas-workflows/content`. Follow every
   branch, also at phone width. Stop it before you run any other command there.

**Changing a published workflow:** raise `version` (the last number for text). Leave node, option and checklist IDs and
the connections alone. If `content/<id>/en/` exists, update it in the same change, or the English page disappears.

**Adding English:** `content/<id>/en/` with `text.json` and every step. Collections and guides are in
`content/discovery.en.json`. Only words change.

Usually five workflows in a batch, at most ten. Content and tools never in the same change.

## 3. Review

Two independent reviewers, each different from the author, with the [checklist](../community/REVIEW_CHECKLIST.md): one
technical, who follows every branch, runs the code and opens the sources; one editorial. Separate agents may do it, without
seeing the author's reasoning, recorded as `ai:<name>`. Fix every blocking finding and let the same reviewer look again.
Never record a review that did not take place.

## 4. Accept, in the content repository

Commit. With the owner's authorization, bring the branch to `main` and push; that is the acceptance. Then wait for
`verify` on that commit. A pull request there also asks for a sign-off line of the author (DCO). Only the person may write it,
so never add one for them.

## 5. Import, in the platform repository

On a new branch from an up-to-date `main`:

```sh
git -C ../watlas-workflows fetch origin
pnpm content:import ../watlas-workflows "$(git -C ../watlas-workflows rev-parse origin/main)"
git diff content-release
pnpm content:stamp <every ID the import listed> --batch=<name> --risk=<low|medium|high> \
  --technical=<date> --editorial=<date> --review-by=<date> \
  --author=<owner account> --technical-by=ai:<name> --editorial-by=ai:<name> \
  --accepted-by=<name in packages/content-pipeline/maintainers.json> --proposal=maintainer
```

- Dates are `YYYY-MM-DD`. `--review-by` is at most 12, 6 or 3 months after the review for low, medium or high risk.
- One command per risk level. The listed IDs may include `discovery.json`, `<id>@en` and `discovery.json@en`: collections
  and translations need their own record. A new `<id>` in a collection also changes the review of `discovery.json`.
- Every `NOTICE` needs the owner. After a withdrawn translation: `pnpm content:unstamp`.

```sh
pnpm check
git add -A && git commit
pnpm content:gate --base=origin/main --source=../watlas-workflows
```

The commit may hold only `content-release/`, `release.json`, `reviews.json` and Markdown in `docs/delivery/`. Leave the
version in `package.json` alone: the release takes the next number by itself. If a test or a tool must change, that is another
pull request, merged first.

## 6. Publish

1. Pull request with the template's section for content. Say who wrote and who reviewed, also when it was an assistant.
2. Merge only with authorization, and when `verify` and Vercel pass on the reviewed commit. Vercel deploys at once.
3. Wait for the workflows Quality gates, Production and Remove merged feature branch on `main`. Production compares
   the live files with the tested ones, then records the release.
4. Open the new page on watlas.devet.dev, and report: live address, release, what was not checked.

Something is wrong after the merge: revert that pull request; the gate allows a return to the earlier release. See the
[incident runbook](../development/INCIDENT_RUNBOOK.md).

## Limits

At most 300 workflows (`MAX_WORKFLOWS`), and a budget for every size in `scripts/quality/scale-budgets.mjs`. Never raise one
to make content fit; report it.
