# Phase 18 — Internationalization and English expansion

Owner authorized this phase on 28 December 2026. No later phase.

Goal: the same workflows in Vietnamese and English, without a change to the content contract or to saved progress.

- [x] WTL-P18-001 i18n architecture: typed dictionaries, `/vi/` and `/en/` routes, language switch, fallback, formats.
- [x] WTL-P18-002 Content contract: translations beside the workflow, completeness check, unchanged graph signature.
- [x] WTL-P18-003 Discovery: index, normalizer, taxonomy, collections, guides and related workflows per language.
- [x] WTL-P18-004 Progress: one session and one saved list for all languages, existing data untouched.
- [x] WTL-P18-005 English pilot: 13 workflows, 4 collections and the guide, translated and reviewed by separate reviewers.
- [x] WTL-P18-006 SEO and performance: `hreflang`, canonical, sitemap, budgets and scale rehearsal per language.
- [ ] Two pull requests (platform, then content), main CI, Vercel, production check, release, branch deletion.

Two pull requests, because content may not travel with changes to rules (ADR-020). The first one publishes no English page.
Decision: [ADR-021](../../decisions/ADR-021-languages.md). Guide: [translation guide](../../content/TRANSLATION_GUIDE.md).

Out of scope: translating the other 87 workflows, a third language, automatic translation, language detection, new
runtime dependencies, changes to published Vietnamese texts, license, hosting or privacy.
