# Phase 15 — Production reliability

Owner authorized this phase on 27 December 2026. No later phase.

Goal: every release is reproducible, checked in production, recorded and can be taken back.

- [x] WTL-P15-001 CI/CD: audit, pinned tools, frozen installs, less run time, least permissions,
      branch cleanup, assessment of branch protection.
- [x] WTL-P15-002 Security: dependencies and signatures, secret scan, content security policy,
      headers, restricted MDX and content validation, recheck of the SVG bridge.
- [x] WTL-P15-003 Production verification: routes, redirects, bytes, headers, TLS, caching.
- [x] WTL-P15-004 Release and recovery: versions, notes, known-good releases, rollback runbook and
      rehearsal away from readers.
- [x] WTL-P15-005 Reliability and performance: slow network, offline and failure states, layout
      stability, lab values kept apart from real-user values.
- [x] WTL-P15-006 Operations: incident runbook, dependency updates, release checklist, monitoring options.
- [ ] Pull request and main CI, Vercel, production check, first recorded release, branch deletion.

Out of scope: changes to hosting or privacy policy, GitHub or Vercel settings, visitor measurement,
paid services, new runtime dependencies, content changes, indexing, a rollback of the live site.
