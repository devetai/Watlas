# ADR-021: One graph, many languages, and only reviewed ones

Status: Accepted under the owner's authorization of Phase 18, 28 December 2026.

## Context
Readers of English should get the same workflows. Saved progress, addresses, the graph signature and the content contract
of ADR-002, ADR-008 and ADR-017 may not change. The site is static and has no server that could pick a language.

## Decision
1. **The Vietnamese workflow owns the execution, a translation owns only words.** `<id>/en/text.json` and one
   `<id>/en/<step>.mdx` per step lie next to `workflow.json`. The file has no field for edges, required items, time or
   versions, so a translation cannot change them. `workflow.v1.schema.json` is untouched.
2. **IDs, storage keys and execution data are shared.** One session and one saved list for all languages; there is one
   execution file per workflow, at its existing address `/vi/data/execution/`.
3. **A language is open only with reviewed content.** `<id>@en` and `discovery.json@en` need the same record as every
   text (ADR-020), and the record binds the translation to the source it was made from. English needs at least one workflow in every
   domain, one collection and one guide. Below that no `/en/` page, link or `hreflang` exists.
4. **Fallback is a place, never a mix.** A page without translation does not exist in English; the switch leads to the
   English Explore list. The only Vietnamese on an English page are the reader's own started or saved workflows, marked
   `lang="vi"` and linked to the page where they can continue.
5. **Addresses.** `/vi/…` and `/en/…`; `/` stays the Vietnamese home page and `/en/` is the English one. No redirect by
   browser language: it would hide a language from readers and search engines. `x-default` is Vietnamese.
6. **Texts are typed dictionaries** in `apps/web/src/i18n`. A missing text does not compile. No i18n dependency.
7. **Search per language:** own index, own normalizer, labels from `taxonomy.en.json` for the same IDs. English leaves out
   filler words, plural endings and “-ing”, because every word of a query must match. Vietnamese ranking is unchanged.
8. **Budgets apply to each language on its own,** with the existing tiers, because a reader visits one language and pays
   for one. JavaScript and CSS are shared and count in full for each. The release check also prints the whole artifact
   and holds it below the 2,048 routes the host documents. No limit was raised.

## Alternatives
- *A complete `workflow.json` per language:* the graphs would drift apart and saved progress would break.
- *English pages with Vietnamese gaps:* more pages at once, but mixed text for readers and duplicate content for search.
- *Server or edge language detection:* needs a backend, which ADR-011 excludes.
- *An i18n library:* messages here are few and typed functions cover plurals; it would cost JavaScript on every page.
- *One bundle per language:* saves about 3 KB per page and language, but doubles the scripts to build, cache and test.
- *One budget for the whole artifact:* the 100-workflow tier would forbid any second language although no visit gets heavier.

## Consequences
- A correction in Vietnamese closes its translation until that is updated and reviewed, or withdrawn, in the same change.
  Import and gate name a withdrawn page, and a maintainer decides. Editing a translated workflow therefore costs more.
- Both dictionaries travel in the scripts, about 3.5 KB on My workflows, the page with the least room: one more language
  fits, then the dictionaries must be split.
- The switch keeps filters and the place in the workspace, not the keyword, which belongs to its language.
- Vercel's route limit is reached with about six languages of 100 fully translated workflows.
- An automatic check cannot tell whether a translation is right. That rests on two reviews and on the maintainer.
