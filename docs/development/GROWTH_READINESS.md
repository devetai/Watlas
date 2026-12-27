# Growth readiness

Written in Phase 10. The current gate, checklist and options are in [SEARCH_LAUNCH](SEARCH_LAUNCH.md).

Phase 10 focuses on content quality and findability, not data collection.

- Feedback: before enabling submissions, select an owner-managed channel, define
  response expectations, moderation and data retention, and forbid confidential
  logs, credentials or customer data. A public issue tracker would make reports
  public; do not use it for security disclosures. No submission endpoint now.
- Analytics: first agree on the questions to answer (workflow discovery,
  completion barriers, search gaps). Prefer aggregate, minimal measurement with
  a documented consent and retention decision. Do not collect queries, workflow
  progress, user identifiers or arbitrary input by default. Do not add scripts,
  cookies, trackers or loosen CSP without approval and tests.
- Search indexing: the public site intentionally remains noindex/nofollow with
  an empty sitemap. Confirm rights/provenance, public origin, canonical URLs,
  metadata and actual release policy before owner-approved indexing rollout.
  Use the existing synthetic rehearsal, then repeat exact production smoke for
  the approved policy. Do not simply remove all security headers.
- Contributions: the local companion instructions and validation are canonical.
  Until the owner approves a license and remote, accept only authorized internal
  reviewed edits. Do not imply that a public GitHub repository grants reuse rights.
