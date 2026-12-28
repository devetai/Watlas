# Search launch: gate, checklist and monitoring

**Gate for indexing: opened by the owner on 28 December 2026**, together with decision 2. Search Console, a
feedback channel and any measurement still wait for the owner.
How it works: [search and sharing architecture](../architecture/SEO.md).

## Decisions for the owner

| Decision | What it means | Recommendation |
| --- | --- | --- |
| 1. Index the site | Search engines may list all pages except My Workflows and 404. They keep copies: going back takes days to weeks | Yes, after the checks below |
| 2. Rights | The texts had no public license then; since 28 December 2026 they have one. Indexing makes them easier to find and copy | Confirm that publishing and indexing them is wanted |
| 3. Search Console | Free. Google shows its own search data about the site; nothing is added to the pages. Needs a Google account and one DNS record | Yes, together with 1 |
| 4. Feedback channel | See below | Mail link first |
| 5. Visitor measurement | See below | Not now |

## Before the switch

- [x] Indexed variant builds, passes the contract, the budgets and the smoke test on a synthetic address
      (`pnpm release:rehearse-public`, in every CI run).
- [x] Titles, descriptions, canonicals, sitemap, structured data, links and preview images are checked.
- [x] Previews and pull requests stay closed whatever the switch says.
- [x] Owner approves decisions 1 and 2; both recorded in [OPEN_DECISIONS](OPEN_DECISIONS.md).
- [x] The home page, guides, eight pillar pages and ten workflows read once more: nothing that must stay out
      of search. For later: the detailed text of a step is drawn by script, one step at a time, so search
      engines may index less than a workflow holds; `local-model-trial` could ask for more spare memory.
- [x] `pnpm content:due` lists nothing overdue, and `pnpm content:links` finds no broken source (189 links).
- [ ] Shown by the first indexed deployment: in Vercel, system environment variables are exposed to builds. Without `VERCEL_ENV` an indexed build
      stops. The project sets neither `WATLAS_PUBLIC_INDEXING` nor `WATLAS_SITE_URL`.
- [x] The `vercel.app` addresses of the project ask for a login and answer `X-Robots-Tag: noindex`.

## The switch

1. On a branch: set `publicIndexing` to `true` in `apps/web/src/release-policy.json`, and change the pinned
   value in the test that pins the policy of `apps/web/src/lib/release-site.test.ts` in the same
   commit. Set `version` in the root `package.json` to `1.0.0`, which is reserved for this step. Nothing else
   changes: the other checks follow the policy, and the private parts keep testing a closed build.
2. Normal pull request, review, CI and merge.
3. The production check must report `INDEXED`. Look at one page, `robots.txt`, `sitemap.xml` and
   `/vi/my-workflows/` by hand.
4. Search Console: add a **Domain property** for the public host, verify with the DNS TXT record (no file or
   tag on the site), keep the record, submit `https://watlas.devet.dev/sitemap.xml`, inspect the home page
   and one pillar page.

**Taking it back.** `false` stops crawling, but not every listing. It also says `Disallow: /`, and a page that
may not be crawled cannot show its `noindex`: addresses already listed can stay for a long time, and an
address that others link to can appear without a description. For a real
withdrawal, release `noindex` with crawling still allowed (a small change in `createRobots`), use the
removal tool in Search Console for urgent cases, and close crawling once the pages are gone.

## Monitoring after launch

| When | Look at | Act when |
| --- | --- | --- |
| Every day, automatic | Production check: bytes, headers, robots, canonical, sitemap | It fails: [incident runbook](INCIDENT_RUNBOOK.md) |
| Week 1 and 2 | Search Console, Pages: indexed and excluded | A workflow is excluded for anything but "discovered, not yet indexed" |
| Every month | Queries with many impressions and few clicks | The snippet promises something else than the page: edit title or summary, one page at a time |
| Every month | Core Web Vitals, structured data and security reports | Any error |
| Every quarter | Pages without impressions, queries without a fitting workflow | Improve or merge before writing new pages |

Note the date of each change, and wait about four weeks before judging it. No target numbers yet: there
is no baseline.

## Feedback, proposal only

| Channel | Reader | Owner | Data |
| --- | --- | --- | --- |
| Mail link with the workflow's title filled in | Opens their own mail program | Public address, spam | Only what the reader sends |
| GitHub issue form | Needs an account; report is public | Moderation | Public. Not for security or private data |
| Form on the site | Easiest | Needs a service, privacy text, retention | New processing: separate decision |

Recommended: a mail link to a separate address, "Báo nội dung sai", under each workflow. It adds no
script and collects nothing. It needs an address, someone who answers, and a sentence that asks readers
not to send secrets. Nothing of this is on the site now.

## Measurement, if it is ever needed

First write down the question. "Which searches lead here" and "which pages are found" are answered by
Search Console, without a script. Only "which workflows are opened or finished" needs measurement.

| Option | On the site | Judgment |
| --- | --- | --- |
| Search Console only | Nothing | Start here |
| Counts of page requests at the host, without identifiers | Nothing | Next step if the plan offers it; check what the host stores |
| Cookieless page counter, own or hosted | Script, and a wider content security policy | Only with a privacy text; usually paid |
| Google Analytics or similar | Script, identifiers, consent | Does not fit the promise "không cần tài khoản" and local progress |

Never measure search text, progress, checklist answers or identifiers.
