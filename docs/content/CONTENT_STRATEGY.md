# Content strategy

What the library is for, how the 100 workflows were chosen and what comes next. Rules for
writing and review: [Editorial handbook](EDITORIAL_HANDBOOK.md). Current list:
[Content inventory](CONTENT_INVENTORY.md).

## Readers

| Group | What they come for | Learning path |
| --- | --- | --- |
| Developer new to a codebase | Run the project, understand a module, send a first safe change | `path-new-developer` |
| Backend developer | An API with clear contracts, access control and observability | `path-backend-api` |
| Developer adding an AI feature | Cost, evaluation and failure handling before release | `path-ai-feature-developer` |
| Tech creator | From a small finding to an edited article that stays correct | `path-tech-creator` |

Office workers and team leads who use AI are served by the collections `ai-for-daily-work` and
`team-ai-rollout`.

## Audit of the first 30

All 30 were read by one auditor per domain in December 2026.

- 18 needed only additions, 12 needed corrections; 12 factual or logical errors were found.
- None had a section on common mistakes; few cited a source for claims that depend on one.
- Weak areas: office work with AI, agents, AI operations, incidents, security, performance,
  accessibility, databases, version control, product documentation and editing.

All 30 were rewritten in place to the current standard. IDs, graphs and progress versions did
not change, so two of them keep recorded exceptions: `technical-blog` has no decision or
checkpoint, and one step of `ai-assisted-development` has no required checklist item.

## Backlog for the 70 new workflows

Each idea recorded its trigger, artifact, decision, example, common mistakes and its closest
neighbour with the difference. An idea was dropped or merged when it repeated an existing
workflow, had no real decision, or could not be verified from official sources or by running it.
Batches held five workflows and were ordered so that related topics were reviewed together.

## Next

- The 100 tier is almost full (search data 99%, catalog 98% of the limit). The next workflow
  beyond 100 moves the library to the 300 tier, which is measured but only with synthetic text.
- Prefer keeping these 100 current over adding more. Three have a high freshness risk and are
  due in March 2027; 51 are due in June 2027.
- Choose the next topics from real reader requests. The site collects none today, and doing so
  needs an owner decision.
