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
| Author and acceptance | A person answers for each Vietnamese workflow, so the record names the owner's account as author even when an agent wrote the text. The records are public: do this only after the owner agreed to it for this batch, and say in the commit message or pull request that an agent wrote the text. A translator may be `ai:<name>` |
| Every push, pull request and merge | Only when the owner's order, or a rule they gave, covers it. For ordered work on the platform, "Publishing to main" in [AGENTS](../../AGENTS.md) is such a rule. Otherwise stop at local commits and ask. A branch of the platform repository is public the moment it is pushed |
| `progressVersion` goes up | Readers start again. Ask for this one by name, every time |
| License, visibility, limits, exceptions | Never part of content work |

## 1. Set up

Node 24, OpenSSL and pnpm 11.25.0 (`npm install --global pnpm@11.25.0`). Both repositories next to each other, with full history. Your session needs access to both; the
content repository is private, so ask the owner if it is refused.

```sh
git clone https://github.com/devetai/watlas-workflows
git clone https://github.com/devetai/Watlas
(cd watlas-workflows && pnpm install --frozen-lockfile && pnpm content:lint)
(cd Watlas && pnpm install --frozen-lockfile && pnpm exec playwright install chromium)
```

Where a browser is already installed or its sandbox is not available, see the variables in the [README](../../README.md).
Work in this clone of the content repository, not in a copy from `content:workspace`: that is for authors without access.

In both, set `git config user.name` and `user.email` to those of the latest commits on `main`. No commit names an
assistant: see "Commit identity" in [AGENTS](../../AGENTS.md).

## 2. Write, in the content repository

1. Create a branch. Search titles, summaries and aliases in `content/*/workflow.json` for close neighbours: improve one
   rather than add a twin.
2. `pnpm content:new <id> <domain> "<title>" --topic=<topic>`. The ID becomes the address and never changes.
   Leave `--topic` out to see the topics. Copy nothing from other sources without its license.
3. Write the graph, title, summary and aliases in `workflow.json`, then `vi/*.mdx`, then the entry in
   `content/discovery.json`: difficulty, prerequisites, outputs, `relatedIds` and the other fields of the draft.
4. Put it into a collection where it fits. **A collection that `content/discovery.en.json` lists accepts only workflows with
   an English version.** Without an order for English, choose another one or ask the owner.
5. `pnpm content:lint`, `pnpm content:outline <id>`, `pnpm content:links <id>`, and
   `pnpm content:compare --base=../Watlas/content-release`. Only the last one finds a missing `version` or a changed ID,
   and nothing repeats it before a direct push to `main`.
6. Preview from the platform repository: `pnpm content:preview --content=../watlas-workflows/content [--port=<free port>]`,
   then open the address it prints plus `/vi/workflows/<id>/` or `/en/workflows/<id>/`. Follow every branch, also at phone
   width. Run it again after an edit. Stop it with Ctrl+C before any other command there. In the background, send SIGTERM to
   the process `node … scripts/content/author.ts preview`, not to pnpm: only then the published catalog returns.

**Changing a published workflow:** raise `version` (the last number for text). Leave node, option and checklist IDs and
the connections alone. If `content/<id>/en/` exists, compare it with the new text and correct it in the same change. Even when
no English word changes, `<id>@en` needs both reviews and a new record; until then every check fails.

**Adding English:** `content/<id>/en/` with `text.json` and every step. Collections and guides are in
`content/discovery.en.json`. Only words change, and the workflow keeps its `version`. `outline` and `links` read only the
Vietnamese files: check English with `content:lint` and the preview.

Usually five workflows in a batch, at most ten. Content and tools never in the same change.

## 3. Review

Two independent reviewers, each different from the author, with the [checklist](../community/REVIEW_CHECKLIST.md): one
technical, who follows every branch, runs the code and opens the sources; one editorial. Separate agents may do it, without
seeing the author's reasoning, recorded as `ai:<name>`. A small correction needs both too.

A translation has its own two reviewers, neither of them the translator: one compares it with the source, step by step; one
reads the English first, without the source. Fix every blocking finding and let the same reviewer look again.
Never record a review that did not take place.

## 4. Accept, in the content repository

Commit on your branch. If the content is large or new in kind, `pnpm test` in the platform repository may be tried first: import the
commit into a throwaway clone of it, from a throwaway clone of the content repository with the
commit on `main` and its remote removed (`git remote remove origin`, then `rev-parse main` in step 5). Records
stamped there describe an acceptance that has not happened. Delete both clones afterwards and carry nothing over.

- **Authorized by the owner:** `git switch main && git merge --ff-only <branch> && git push origin main`. That is the
  acceptance. Wait for `verify` on that commit.
- **Not authorized:** stop with the local branch and ask the owner. A pull request there needs the sign-off line of the author (DCO) in
  every commit. Only the person may write it, so never add one for them.

## 5. Import, in the platform repository

```sh
git fetch origin && git switch -c feat/content-<batch> --no-track origin/main
git -C ../watlas-workflows fetch origin
pnpm content:import ../watlas-workflows "$(git -C ../watlas-workflows rev-parse origin/main)"
git add content-release && git diff --cached content-release

# Vietnamese texts, and discovery.json if the import listed it
pnpm content:stamp <id...> --batch=<name> --risk=<low|medium|high> \
  --technical=<date> --editorial=<date> --review-by=<date> \
  --author=<owner account> --technical-by=ai:<name> --editorial-by=ai:<name> \
  --accepted-by=<name in packages/content-pipeline/maintainers.json> --proposal=maintainer

# Translations, and discovery.json@en if listed: the author is the translator
pnpm content:stamp <id...>@en --author=ai:<translator> --editorial-by=ai:<language reviewer> <the other options as above>
```

- The prefix `feat/` matters: the cleanup after the merge deletes only the usual prefixes. Without `git add`, new files are
  missing from the diff.
- Dates are `YYYY-MM-DD`. `--review-by` is at most 12, 6 or 3 months after the review for low, medium or high risk.
- Stamp exactly the IDs that the import listed, one command for each combination of author, reviewers, dates and risk. The tool
  cannot notice a wrong name, and the records are public. A translation takes the risk of its source.
- A workflow added to a collection also needs new records for `discovery.json` and, if translated, `discovery.json@en`.
- Report every `NOTICE` to the owner, the only maintainer today, and wait for an answer.
- After a withdrawn translation: `pnpm content:unstamp`.

```sh
pnpm check
git add -A && git commit
pnpm content:gate --base=origin/main --source=../watlas-workflows
```

The gate reads commits only. It must list your IDs and end with "every changed text has a complete review record".
"no published text in this change" means that nothing was committed.

The commit may hold only `content-release/`, `release.json` and `reviews.json` in `packages/content-pipeline/`, and Markdown in
`docs/delivery/` with its folders `phases`, `reports` and `tasks`. Leave the version in `package.json` alone: the release takes
the next number by itself. If a test or a tool must change, that is another change, published first and in its own push: CI judges a push as one change.

## 6. Publish

Usual way: after `pnpm check` and the gate above pass on the commit, `git push origin HEAD:main`. Say in the commit message
who wrote and who reviewed, also when it was an assistant. Then continue with point 3. With a pull request:

1. With authorization, push the branch and open a pull request with the template's section for content. Say who wrote and who reviewed, also when it was an assistant.
2. Before the merge, judge it once more with the tools of `main`, because a pull request can change its own checks:

   ```sh
   git switch main && git pull
   git fetch origin pull/<number>/head
   pnpm content:gate --base=origin/main --head=FETCH_HEAD --source=../watlas-workflows
   ```

   Merge only with authorization, and when `verify` and Vercel pass on the reviewed commit. Vercel deploys at once.
3. Wait for the workflows Quality gates, Production and Remove merged feature branch on `main`. Production compares
   the live files with the tested ones, then records the release under Releases on GitHub. Check that the branch is gone.
4. Open the new page on watlas.devet.dev, and report: live address, release, what was not checked.

Something is wrong after the merge: follow the [incident runbook](../development/INCIDENT_RUNBOOK.md). For a wrong text, import a
corrected version. Do not revert a release that added workflows or changed a graph, unless readers are being harmed.

## Limits

At most 300 workflows (`MAX_WORKFLOWS`), and a budget for every size in `scripts/quality/scale-budgets.mjs`. Never raise one
to make content fit; report it.
