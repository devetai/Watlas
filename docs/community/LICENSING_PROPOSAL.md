# Licensing decision

Status: **accepted by the owner on 28 December 2026**: the recommended license for each asset, DCO sign-off for
contributors, and the owner's confirmation of authorship. The grant itself is [LICENSE](../../LICENSE); this page keeps
the reasons. It is a recommendation by the implementing team, not legal advice. Facts behind it: [IP audit](IP_AUDIT.md).

## Boundary

| Asset | Where | Who should be able to reuse it |
| --- | --- | --- |
| Platform code | This repository, except the rows below | Owner's choice; not needed for contributions |
| Workflow texts, collections, guides | `content-release/` here, `content/` in the companion | Readers and contributors |
| Code samples and prompts inside the texts | Fenced code and `PromptBlock` | Readers, at work, without paperwork |
| Schema, taxonomy, validator, templates | `companion/` and the mirrored files | Contributors, to run and improve |
| Name, logo, domain, preview images | `apps/web`, `design-system` | Nobody without permission |
| Work of others | Dependencies | Under their own licenses |

## Recommendation

| Asset | Recommended | Why | Main alternative |
| --- | --- | --- | --- |
| Texts | **CC BY-SA 4.0** | Free use with credit; changed copies stay open, so a copied library cannot be closed | CC BY 4.0: wider reuse, but also closed copies. An NC license blocks use at work and is unclear |
| Samples and prompts | **MIT-0** | A reader copies a command into company code; share-alike or credit there would make the site unusable | MIT, with a notice to keep |
| Schema, validator, templates | **MIT** | Small tools, matches the dependencies | Apache-2.0: adds a patent grant |
| Platform code | **Keep all rights reserved for now** | Contributions of content do not need it, and opening cannot be undone | Apache-2.0 if the owner opens it: patent grant, explicit trademark limit |
| Name and logo | **Reserved** | CC BY-SA and Apache-2.0 exclude trademarks; MIT and MIT-0 are silent, so `LICENSE` and `README` must say it | — |

Consequences the owner should know:

- A published license cannot be taken back for the copies already given out.
- CC BY-SA text and MIT-0 samples in one file need one clear sentence in `LICENSE`, `README` and the site.
- Without a contributor license agreement, a later change of license needs every author's consent.

## Terms for contributors

Recommended: contributions come in under the license of the repository, and each commit carries a
[Developer Certificate of Origin](https://developercertificate.org/) sign-off. This is light and common. A contributor
agreement would allow a later change of license, at the price of paperwork that keeps people away.

A sign-off publishes a name and an email address in the history. The guide must tell authors that they may use the
no-reply address of GitHub.

## Decisions

Answered: 1 to 4. For 4 the owner confirmed: written under the owner's direction with AI assistance, and the owner has the
right to license them. The three passages in the [IP audit](IP_AUDIT.md) are excluded from the licenses until they are
corrected. **Open: 5 and 6**, and a license for the shared documents (`docs/`, `CODE_OF_CONDUCT.md`), which the table
above does not name. The names in brackets are the keys in `publication.json`.

1. Licenses for texts (`contentLicense`), samples and tools (`codeLicense`): accept the table or change it.
2. Platform code (`platformLicense`): stay reserved, or open it.
3. Terms for contributors (`contributionTerms`): sign-off, agreement or neither.
4. Authorship (`authorshipConfirmed`): confirm who wrote the 100 workflows, how AI was used, and that they may be licensed. The repository has
   no other record, and rights in text that a machine wrote can be limited.
5. A contact for the code of conduct (`conductContact`).
6. Whether and when the companion repository becomes public (`visibilityApproved`).

Record each answer in [OPEN_DECISIONS](../development/OPEN_DECISIONS.md) and in
`packages/content-pipeline/publication.json`; then follow [COMPANION_PUBLICATION](COMPANION_PUBLICATION.md).
