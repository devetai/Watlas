# ADR-020: Contributions pass gates that the contribution cannot change

Status: Accepted under the owner's authorization of Phase 17, 28 December 2026. Amends ADR-002, whose words “private
platform” no longer describe this repository: it was public, without a license.

## Context
People outside the project should be able to write workflows. Until now a review was a dated record that the author could
write alone; an import took any commit; collections and guides had no review record; the host published a merge about
four minutes before CI had finished, and its build did not look at reviews. The companion repository is not public and
no license existed then.

## Decision
1. **The author tools and the site share one set of rules.** Validator files are mirrored, and `content:workspace` writes a
   complete content repository from them. No separate implementation.
2. **A review names people.** Author, technical reviewer and editorial reviewer differ, and a listed maintainer accepts.
   Independent AI review is allowed when named as such; author and maintainer are people. The 101 records from before are
   kept in `founding-reviews.json`, valid only for exactly that text.
3. **The host checks reviews itself.** `build:vercel` runs `content:lint` first, so the previous version stays online when
   a text has no valid record, even if CI has not finished.
4. **`content:gate` judges a change between two Git revisions as data.** Content cannot travel with changes to rules, CI
   or maintainers; addresses and saved progress are protected. Before merging, a maintainer runs it from `main` on the
   fetched pull request with `--source=`, which compares the text with the commit it names. CI cannot do that, because
   the content repository is not public. An exact return to an earlier release needs no new review.
5. **Import takes only states of the companion's `main`**, not steps inside a merged proposal, and refuses content below the standard before changing a file.
6. **No contribution is merged before the owner chooses a license and terms.** `publication.json` records the decisions,
   and a test keeps it empty until then. *28 December 2026: licenses, terms and authorship are decided, and the test holds
   exactly those answers. Contributions still wait for the publication of the companion.*

*29 December 2026: the owner publishes without a pull request. The gate then runs before the push, with `--source=`, and
rules and content go in separate pushes. Contributions by other people still need a pull request.*

## Alternatives
- *Trust CI alone:* a pull request can change the CI that judges it, and the host does not wait for CI.
- *`pull_request_target` with a trusted checkout:* gives a write token to a run that a stranger starts. Not needed.
- *Signed reviews or a review service:* stronger proof, but a new dependency and more work than one maintainer can carry.
- *Accept text now, choose a license later:* every author would have to agree afterwards.

## Consequences
- One maintainer cannot publish alone; two other reviewers are needed, people or named assistants.
- Changing a rule and the texts it affects takes two pull requests.
- A person with write access can still record a review that never happened. The record is public, but only branch
  protection and a second maintainer prevent it. Both are the owner's.
- The companion of the owner must take the newer validator files before publication; the governance check accepts their
  absence until then.
