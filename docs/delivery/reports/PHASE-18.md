# Phase 18 — Internationalization and English expansion

Date: 28 December 2026. Base `1656c56`. [Scope](../phases/phase-18.md), [decision](../../decisions/ADR-021-languages.md),
[translation guide](../../content/TRANSLATION_GUIDE.md). No runtime dependency, budget, license, hosting or privacy change,
and no change to a published Vietnamese text. The owner's authorization covered merging after independent review.

## Delivered

| Task | Result |
| --- | --- |
| i18n architecture | Typed dictionaries, `/vi/` and `/en/` routes, a language switch, formats per language. `/` stays Vietnamese |
| Content contract | A translation holds only words, beside its workflow. IDs, graph and execution data exist once, so a translation cannot change the graph signature |
| Completeness | A missing, additional or structurally different part refuses the translation. A page without a complete, reviewed translation does not exist; nothing is filled with Vietnamese |
| Discovery | Index, tokenization, taxonomy, collections, guide and related workflows per language. Vietnamese ranking unchanged |
| Progress | One session and one saved list for all languages, in the existing format |
| English pilot | 13 workflows, 4 collections, 1 guide |
| SEO | Canonical per page; `hreflang` only between pages that exist; one sitemap with every published language |

The pilot: `ai-coding-agent-setup`, `ai-assisted-development`, `ai-code-review`, `debug-reproduction`,
`api-contract-design`, `regression-test-plan`, `safe-refactoring`, `prompt-improvement`, `automation-design`, `rag-design`,
`technical-idea-research`, `technical-blog`, `build-in-public-video`.

## Acceptance

| Criterion | Evidence |
| --- | --- |
| Vietnamese keeps working | Its data files equal the build of `main` byte for byte; all earlier browser tests pass |
| English works with reviewed content | Browser tests in English, including accessibility and phone width; the build refuses unmarked Vietnamese on an English page |
| Changing the language loses no progress | Browser test: start in Vietnamese, continue in English, one stored session. Filters and the place in the workspace survive the switch |
| Search is right in each language | 48 of 54 typical English queries, some with typing errors, found the expected workflow among the first three. The other six found nothing |
| No broken language links | Every link, `hreflang` and switch of the built site is checked at build time |
| Static first | No server, no language detection, no redirect; pages readable without JavaScript |
| Regression and performance | See below |

## Evidence

| Check | Result |
| --- | --- |
| Unit tests; browser tests with and without English content | 765 passed; 141 and 134 passed |
| Types, lint, licenses, secret scan, audit, artifact, release rehearsals | Pass |
| Scale rehearsal: 100, 300 with browser, 100 in two languages | Pass |
| Platform pull requests #23 and #25, all CI jobs and the preview | Pass |
| Content gate with the content repository as source | Pass, 14 review records |

| Site after the platform change | Vietnamese only | With the pilot |
| --- | ---: | ---: |
| Files | 274 | 303 |
| Uncompressed bytes | 5.57 MB | 6.24 MB |
| Host routes | 415 | 471 |
| Pages | 139 | 166 |

JavaScript of My Workflows, the page with the least room: 85,240 before the phase, 87,784 now, limit 94,208.

A Vietnamese visit downloads no English content. It downloads about 2.5 KB more JavaScript, for both dictionaries.

## Review

Translation, technical review and language review were separate assistants, named as such in the review records. **No
person who speaks English natively has read the pilot.** Two rounds on the texts (108 findings, all applied) and a last read.
Four review runs on the code found two blocking errors before the merge: tests that a published translation would have
broken, and an Explore page over its limit at 300 workflows. Both are fixed.
CI then found a third one with the English pages: on phones the language switch took a header line of its own and pushed the
first result of Explore off the screen. #25 corrected it.

## Limits

- The owner's local content repository could not be reached. The translations were committed in a copy of it, which the owner
  then approved as the private repository devetai/watlas-workflows. Older local changes, if any, are not in it.
- 87 workflows have no English version. Their pages say so by absence: the switch leads to the English library.
- Dictionaries of both languages travel in every page. One more language fits, then they must be split.
- At 300 workflows the largest Explore page has 34 bytes left, less than its `hreflang` links need. Review it before then.
- English search corrects small typing errors, not swapped letters early in a word, as in Vietnamese.
- Correcting a translated workflow now needs both texts reviewed, or the translation withdrawn.

Phase 19 was not started.
