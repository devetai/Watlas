# Search and sharing architecture

State: the site is public and **indexed** since v1.0.0, approved by the owner on 28 December 2026. The way
it was opened, and the way back: [launch and monitoring](../development/SEARCH_LAUNCH.md).

## One switch

`apps/web/src/release-policy.json` holds `publicIndexing` and the public origin. The build, the host
output, CI, the production check and a later rebuild of the same commit all read it.

| Part | `false` | `true` (now) |
| --- | --- | --- |
| Robots meta | `noindex,nofollow` everywhere | `index,follow`; `noindex,follow` for My Workflows and 404 |
| `X-Robots-Tag` | `noindex, nofollow` everywhere | None on pages and assets; `noindex` on My Workflows, 404, redirects and JSON data |
| Canonical, `og:url`, JSON-LD | Absent | Present on every indexable page |
| `robots.txt` | `Disallow: /` | `Allow: /` and the sitemap address |
| `sitemap.xml` | Empty | Exactly the canonical pages |

`WATLAS_PUBLIC_INDEXING=0` closes any build. `1` opens a local rehearsal only: at Vercel it stops the build,
so no setting there can publish an indexed site. A deployment is open only with the committed `true` and
`VERCEL_ENV=production`; previews are always closed. A unit test pins the committed value, so the switch
cannot move unnoticed. The private candidate and staging stay closed and are tested on a closed build.

## Addresses

`/` is the Vietnamese home page and `/en/` the English one. Below `/vi/` and `/en/`: `workflows/<id>/`, `collections/<id>/`, `guides/<id>/`,
`explore/`, `explore/<domain>/` and their `page/<n>/`. IDs are stable.

- One spelling answers: no trailing slash redirects with 308. `…/index.html` answers too, and names the
  canonical page once the site is indexed.
- Filters and search live in the query (`?topic=`, `?q=`). Their canonical is the page without a query, so
  no combination becomes a page of its own.
- `apps/web/src/redirects.ts` holds permanent redirects. When a page gets another address, add the old one
  and never remove it. A release fails if a redirect hides a page, has no target or is linked from inside.
- The deployment's own `vercel.app` address serves the same site. Its canonical points to the public
  origin; checking its headers is part of the launch checklist.

## Languages

An English page exists only with reviewed content ([ADR-021](../decisions/ADR-021-languages.md)); an unfinished translation
has no address, so nothing has to be hidden from search engines. Every page is canonical for itself. Where the same page
exists in both languages, both name each other, themselves and `x-default` (Vietnamese) with `hreflang`, in the page and
in the sitemap; a page without counterpart names none. Page 2 and later of a list have none either, because every language
lists other entries. `/en/my-workflows/` is `noindex` like the Vietnamese one. The release contract checks that the pairs
are mutual, stay inside the site and lead to indexable pages, and that `lang`, titles and data belong to the language.

## Metadata

Titles and descriptions come from reviewed content, never from templates that fill in keywords. The
release contract (`scripts/quality/release-contract.mjs`) checks every built page: title and description
unique even without accents, case and punctuation; at most 70 and 200 characters; exactly one `h1`;
social metadata equal to the page's; image present at 1200 × 630; canonical, robots and sitemap
consistent; JSON-LD readable and naming only indexable pages; no broken internal link; no page without a
link to it.

**Structured data** repeats what the page shows: `WebSite` on the home page, `BreadcrumbList` and
`LearningResource` on workflows, `CollectionPage` with an `ItemList` on collections, `BreadcrumbList` on
guides. Google shows breadcrumbs and the site name; the other types describe the page and promise no
special result. There are no ratings, authors or dates, because the site has none to state. JSON-LD is
data, so it needs no script permission in the content security policy.

**Preview images** are four files, one per domain and one for the site, drawn from the design tokens by
`scripts/content/social-images.mjs`. An image per workflow would need 100 more files; the reviewed limit
leaves 15. The title and description next to the image name the workflow.

While `robots.txt` says `Disallow: /`, a network that obeys it for link previews shows no image. An open
site does not have this limit.

## Topic clusters

| Cluster | Pillar pages | Workflows around them |
| --- | --- | --- |
| Start in a codebase | `path-new-developer` | Reading, reproducing, estimating, testing, Git |
| Dependable API | `path-backend-api` | Contract, access, duplicates, queries, tracing, SLO |
| AI in a product | `path-ai-feature-developer`, `agent-building` | Prompt, evaluation, agents, MCP, cost, failures |
| Answers from documents | `document-answers-and-support` | PDF, Vietnamese search, RAG, support |
| Incidents | `incident-response-toolkit` | First hour, leaked secret, revert, recovery, review |
| AI at the desk | `ai-for-daily-work` | Summaries, comparison, minutes, tables, receipts |
| Technical writing | `path-tech-creator` | Research, writing, editing, snippets, updates |

A pillar page is a collection with `sections`: reviewed text that says which workflow to open in which
situation, the decision that matters, costly mistakes and when not to use the set. It is shown on that
page only and never enters the search data or the catalog. The other 14 collections stay short lists.

Links run both ways: collection to workflows, workflow to its collections, path steps, topic, domain and
related workflows, collection to collections that share workflows.

**No page per topic.** 35 of the 41 topics have fewer than four workflows; such pages would repeat the
Explore list. Consider one when a topic has at least six workflows and its own text.
