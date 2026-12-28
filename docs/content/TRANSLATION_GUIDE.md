# Translation guide

How a reviewed Vietnamese workflow becomes an English one. The rules of the
[editorial handbook](EDITORIAL_HANDBOOK.md) hold in every language; this page adds what a translation needs.
Decisions behind it: ADR-021 in the platform repository.

## What a translation may change

Only words. The Vietnamese workflow owns the graph, IDs, required items, time, difficulty, tools, version and
relations, so a reader keeps saved progress when switching language.

| File | Holds |
| --- | --- |
| `<id>/en/text.json` | Title, summary, aliases, prerequisites, outputs; for every node its label, and the labels of its options and checklist items under their IDs |
| `<id>/en/<step>.mdx` | One file for every `<id>/vi/<step>.mdx`, with the same name |
| `discovery.en.json` | `collections` and `guides` by ID: title, summary, aliases, and sections where the source has them |

```json
{
  "title": "Reproduce a bug", "summary": "…", "aliases": ["bug reproduction", "debugging"],
  "prerequisites": ["…"], "outputs": ["…"],
  "nodes": {
    "start": { "label": "Start" },
    "choose": { "label": "Can you repeat it?", "options": { "yes": "Yes, every time", "no": "Not yet" } },
    "record": { "label": "Write down the steps", "checklist": { "steps": "The steps lead to the bug" } }
  }
}
```

Every key is required and no other key is allowed. `prerequisites`, `outputs` and the paragraphs of a section keep
their number and order. `aliases` are not translated one by one: write what an English reader would type, at least two.

A step keeps the headings (number and level), code blocks and their languages, `Tip`/`Warning`/`ExpectedOutput`/
`PromptBlock` blocks and external links of the source, in the same order. Two headings are fixed because the checks look for them:
`## Common mistakes` and `## References`. Internal links point to `/en/…` pages that exist; where the target has no
translation, name the topic without a link.

A collection is translated only when all its workflows are. Nothing is filled with Vietnamese: a page without a
complete, reviewed translation does not exist in English, and the language switch leads to the English library instead.

## Writing natural English

- Translate the instruction, not the sentence. Read the paragraph, then write what an experienced colleague would say.
- Address the reader as “you”, start steps with a verb, one idea per sentence. American spelling, sentence case in
  titles and labels, no exclamation marks, no hype.
- Keep facts exactly: numbers, units, thresholds, conditions, order, warnings. Do not add or drop advice. If the source
  is wrong or unclear, stop and report it: the source is corrected first.
- Translate comments, prompts and sample text inside code blocks, and keep the code equivalent and runnable. Identifiers, file names and
  sample values may become English if every step changes with them.
- An example that depends on Vietnamese (diacritics, Vietnamese names or addresses) gets an English equivalent that
  shows the same point. Sample people, companies and data stay invented; addresses use `example.com` or `.example`.
- `.` is the decimal separator and `,` groups thousands. Dates are written out or as `YYYY-MM-DD`.
- No Vietnamese remains anywhere: the check `untranslated` refuses letters that only Vietnamese uses and accented words
  built like a Vietnamese syllable (“không”, “là”). It also refuses a few foreign
  words, such as “São” or a lone “é” in code; choose another example.

| Vietnamese | English |
| --- | --- |
| Lỗi thường gặp · Tham khảo | Common mistakes · References |
| bước · nhánh · điểm kiểm tra | step · branch · checkpoint |
| kết quả đầu ra · kết quả kỳ vọng | what you will have · expected output |
| yêu cầu, điều kiện cần | what you need, prerequisite |
| kiểm chứng · rà soát | verify · review |
| dữ liệu minh họa | sample data |
| chủ trì, người phụ trách | owner |
| bộ sưu tập · lộ trình | collection · learning path |

UI texts follow the same words; labels of domains, topics and tools come from `taxonomy.en.json` in the platform.

## Review and publication

1. Translate into a content workspace. `content:lint --content=<dir>` lists what is missing, different or still
   Vietnamese; `content:preview` shows the pages.
2. **Technical review** by someone other than the translator, next to the source: every instruction, number, condition
   and warning says the same; code still runs; no branch or checklist item changed its meaning.
3. **Language review** by a third person who reads the English first, without the source: natural, unambiguous, consistent terms,
   no trace of Vietnamese word order.
4. A blocking finding keeps that workflow out. Fix, and let the reviewer look again.
5. Import, then record with `content:stamp <id>@en …` (`discovery.json@en` for collections and guides). The author of
   the record is the translator. An AI translator or reviewer is named as `ai:<name>`, never as a person.

The record binds the translation **and** the source it was made from. When the Vietnamese text changes, the record no
longer fits and the checks fail until the translation is updated, or withdrawn, in the same change: an outdated translation is
never shown. English opens with at least one workflow in every domain, one collection and one guide, all reviewed.

Correcting only a translation needs no new workflow `version`. Removing a published translation takes away
an address people may have linked to: the comparison
names every workflow, collection and guide that goes, and a maintainer decides. Below the minimum above, that is all of English. Afterwards
`pnpm content:unstamp` removes the records that fit nothing.

## Another language

Add the code to `TRANSLATION_LOCALES` and `LOCALES`, the two fixed headings, the UI texts (`apps/web/src/i18n`, the
diagram), `taxonomy.<code>.json` and a search normalizer. The compiler and the tests name what is missing. Every language is measured against the same
budgets on its own (`docs/development/SCALE_READINESS.md` in the platform repository).
