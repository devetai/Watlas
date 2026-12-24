# Open decisions

- Node 24.x and pnpm 11.25.0 pinned for Phase 1; compatibility evidence in Phase 1 report.
- Workflow v1 structural/semantic contract implemented in Phase 1; storage and migration contract in Phase 2.
- Public content repository remote and license: owner approval before public release.
- Hosting/CDN and repository protection: owner decision before production.
- Git remote connection: direct HTTPS TLS certificate error in this environment; do not disable
  verification. Private GitHub sync through connector is authorized; public content publication remains unapproved.
- Production logo/font verification and performance budgets: prototype/release review.
