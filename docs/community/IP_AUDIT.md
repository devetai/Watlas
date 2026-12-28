# Intellectual property and publication audit

Done on 28 December 2026 at revision `5922871`, by three independent readers. A factual check, not a legal opinion.

## Third-party software

- 480 package versions in two lockfiles, no strong copyleft, unknown or missing license.
- LGPL-3.0 (`@img/sharp-libvips`) and MPL-2.0 (`lightningcss`) occur in build tools only. They are neither shipped nor
  changed. Check again before distributing a container image, a server bundle or `node_modules`.
- About 24 packages are inside the browser scripts, all MIT, ISC or BSD-3-Clause. These licenses require their notice to
  travel with copies, and minification had removed all of them. **Fixed in this phase**: the build writes
  `/third-party-notices.txt` from the modules it really bundled, and fails if a package has no text. It cannot see a
  package that another one already contains. `@dagrejs/graphlib` inside dagre is therefore listed by hand; look for
  others on every upgrade.
- `pnpm security:licenses` fails when a package with another license is installed. Adding a license to the list is a
  decision: name the package, where it is used and whether it is shipped.
- The “React Flow” link in the map is a credit of that library and stays visible.

## Images, fonts and icons

- The four preview images are drawn by our own script from the design tokens, with text set in Inter and Liberation
  Serif as installed on the build machine. A new run gave identical files. No font file is distributed.
- The fonts named in the design tokens are not shipped. If they ever are, their licenses go with them.
- Marks in the interface are CSS shapes and text characters. No image, icon or font of others is in the repository.
- The logo has no recorded origin or trademark search. The owner confirms it.

## Workflow texts

Steps of 58 of 100 workflows were read, and all 795 step files were compared by machine with 185 of the 186 cited
pages. No copied paragraph and no closely translated passage was found.

To correct. Since 28 December 2026 the texts have a license; [LICENSE](../../LICENSE) leaves these passages out until
they are corrected. Take each exception out together with its correction:

| Where | Finding | Correction |
| --- | --- | --- |
| `lcp-improvement`, step `split-phases` | The measuring script follows a published Chrome team sample without credit for the code | Write it anew, or credit the source and its license on the page |
| `service-slo-alerts`, step `burn-rate-rules` | The alert rule has the structure and numbers of the Google SRE Workbook (CC BY-NC-ND 4.0). The page links the book but does not say that the rule comes from it | Say so, and write the rule from the calculation on the page |
| `pii-redaction-filter`, five steps | Invented phone numbers have the form of real ones | Use numbers made of zeros and run the examples again |

These are changes to published text. They go through the [contribution pipeline](CONTRIBUTION_PIPELINE.md) like any
other, with acceptance by a maintainer, and were therefore not made in this phase.

- Product names are used only to name the product. No logo, claim of partnership or endorsement was found.
- No real person, customer, company, key or address was found in the samples. `content:lint` now refuses sample email
  addresses outside the reserved domains.
- Statements about licenses and law that were checked are correct. No legal, medical or financial advice was found.
- The repository does not record who wrote each text. The owner has confirmed the general case, see the
  [licensing decision](LICENSING_PROPOSAL.md). New texts carry this record.

## Private data

- The secret scan passes over every file version of this repository. No personal email address, local user path or
  internal host was found in files or commits.
- Public pull requests contain the team and project identifiers of the hosting account, in comments of its bot. They are
  not credentials. The owner can turn the comments off.
- The history of the owner's companion repository was **not** available. It must be scanned before publication.

## Not checked

42 workflows by eye; close translation in them; uncited sources; the history of the companion; trademark registers;
settings of GitHub and Vercel that this environment cannot read.
