# Phase 11 — Scalability and performance

Owner approved continuation after Phase 10 production acceptance.

- Compact search payload without changing indexed fields, ranking or VI accent
  matching; preserve lazy loading and failure/retry behavior.
- Reduce browser discovery/overview data and bound interactive result lists.
  Maintain direct URL filters, browser history and no-JS browsing.
- Compact dashboard execution data, preserving canonical replay, version checks,
  storage corruption/unavailable handling and the v1 signature bytes.
- Prepare bounded content import/validation for a representative 300-workflow
  corpus without weakening path, hash, schema, MDX or total-byte checks.
- Run isolated synthetic 100/300-workflow rehearsals; do not modify reviewed
  content, generated release output or publish synthetic content. Record
  measured bottlenecks and clearly distinguish lab capacity from release readiness.
- Retain existing static-first architecture, dependencies, SEO noindex and
  privacy policy; no new runtime services, analytics or content.
- Independent review, local and PR/main quality gates, exact Vercel production
  smoke, branch deletion and verification.
