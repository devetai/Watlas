# Editorial handbook

How Watlas workflows are chosen, written, reviewed and kept current. Reader-facing content is
Vietnamese. The content contract is JSON Schema v1 and restricted MDX; this handbook adds
editorial rules and never loosens the contract.

## Choosing a workflow

Publish a workflow only if every answer is yes:

- Does someone do this task at work this week, in one session of 15–120 minutes?
- Does it end with something they can use or show: a file, a decision record, a test, a draft?
- Does at least one decision change what they do next?
- Can it be done from start to end without another workflow?
- Can the facts be checked, and will they still hold in six months?
- Is it different from every existing workflow? If not, improve the existing one.

Do not add a workflow to reach a number.

## Standard

| Element | Where it lives | Rule |
| --- | --- | --- |
| Objective | `summary`, first step | Says what the reader will have at the end, 60–240 characters |
| Prerequisites | `discovery.json` | At least two, concrete |
| Expected output | `outputs`, `<ExpectedOutput>` | At least two results; one block per action and checkpoint |
| Required tools | `tools`, prerequisites | Generic tool types; name a product only when the step needs it |
| Duration | `estimatedMinutes` | 15–120, for the longest branch, reading included |
| Difficulty | `difficulty` | See below |
| Interactive steps | nodes and checklists | 7–14 nodes; a required checklist item on each action and checkpoint |
| Decision branches | decision node | Observable criteria, not a feeling; branches do different work |
| Checkpoint | checkpoint node | On every path; checks the result, not that the steps were read |
| Common mistakes | `## Lỗi thường gặp` | At least two: what goes wrong, how it shows, how to avoid it |
| References | `## Tham khảo` | Official sources, only when a claim depends on them |

Difficulty: **beginner** needs no earlier experience with the task; **intermediate** expects
regular practice of the role; **advanced** needs judgement about risk or several systems.

## Writing

- One worked example runs through the whole workflow. Use invented data and say so.
- Tell the reader what to do, then show it. Prefer numbers, commands and samples to adjectives.
- Code and commands must be correct and runnable, or marked as illustrative. Say what a
  command changes before anything destructive, and how to undo it.
- Never claim a result that was not measured. Thresholds in examples are labelled as examples.
- Natural Vietnamese. Keep English terms that practitioners use (commit, prompt, deploy);
  explain a rarer one at first use. Address the reader as “bạn”. No hype.
- No real personal data, credentials, internal names or customer data, also not in samples.
- No legal, medical or financial advice. Tell the reader whom to ask.
- Quote nothing at length. Write original text and link to the source.

Restricted MDX allows `##` and lower headings, paragraphs, lists, bold, emphasis, inline code,
fenced code with a language, links, and `Tip`, `Warning`, `ExpectedOutput`, `PromptBlock`
(literal `title` only). No tables, images, block quotes, HTML or expressions. Outside code,
`<` and `{` start syntax: write “nhỏ hơn”, or use inline code.

## Pillar pages

A collection may have `sections` (title, paragraphs, optional `workflowIds` and `collectionIds`). Write them
only when there is advice that the list itself cannot give: which workflow in which situation, the
decision that matters, costly mistakes, when not to use the set. Every sentence follows from the
workflows. Plain text, no summary repeated, no sentence that would fit another collection.

## Lifecycle

1. **Propose** an item in the backlog: trigger, artifact, decision, example, closest neighbour.
2. **Draft** in the companion repository with `content:new`.
3. **Self-check** with `content:lint` and `content:preview`.
4. **Technical review** by someone other than the author: follow every branch, run the code and
   commands that can be run, open the references, look for unsafe advice.
5. **Editorial review** by a different person: usefulness, language, standard, duplication.
6. **Fix and re-review.** A blocking finding keeps the workflow out of the batch.
7. **Commit** the batch in the companion repository, then `content:import` that exact commit.
8. **Record** the review with `content:stamp`, and pass the release gates.

Batches stay small enough to review completely: normally five workflows, at most ten.

## Commands

Drafts live outside the published snapshot. Pass the companion content directory:

| Command | Purpose |
| --- | --- |
| `pnpm content:new <id> <domain> "<title>" --content=<dir>` | Create a valid draft graph with steps marked TODO |
| `pnpm content:lint --content=<dir>` | Schema, graph, MDX, taxonomy, links, IDs, duplication and this standard; lists every problem |
| `pnpm content:preview --content=<dir> [--port=4321]` | Run the site locally with the drafts |
| `pnpm content:links [--content=<dir>]` | Request every external link. Needs the network, so it is not in CI |
| `pnpm content:import <repository> <commit>` | Import one reviewed commit |
| `pnpm content:stamp <id...> --batch= --risk= --technical= --editorial= --review-by=` | Record a finished review |
| `pnpm content:due [--date=YYYY-MM-DD]` | List workflows whose review date has come |

Without `--content`, `content:lint` checks the published snapshot and its review records. It is
part of `pnpm check`, so a published change without a new review fails CI.

## Review records and freshness

`packages/content-pipeline/reviews.json` holds, per workflow: batch, dates of the technical and
editorial review, next review date, freshness risk and a digest of the graph, steps and metadata
that were reviewed. Any later change invalidates the digest. The records are not published.

| Risk | Typical content | Next review |
| --- | --- | --- |
| low | Judgement and method, long-lived standards | 12 months |
| medium | Stable tools and official documentation | 6 months |
| high | Fast-changing AI products, platform rules | 3 months |

Only `content:due` looks at the calendar. An overdue date never breaks a build, because one
commit must build the same way every day.

## Stable IDs and saved progress

Readers keep progress in their browser, keyed by workflow, node, option and checklist IDs.

- Never rename or reuse a published ID.
- Changing step text, title or metadata is safe: raise the patch `version`.
- Adding, removing or reconnecting nodes, options or checklist items is a graph change. It
  makes saved progress incompatible and needs a new `progressVersion` and owner approval.
- `exceptions` in the review record exist only for workflows published before this standard
  whose graph must stay stable. New workflows get none.
