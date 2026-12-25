# Phase 6 — Security remediation

Status: owner-authorized remediation, independent review, quality gates, merge and branch cleanup.

- Re-audit complete private platform, independent Phase 0 prototype and local companion locks.
- Resolve known dependency advisories without audit suppression, unsupported blind
  overrides, unrelated dependency changes, or architecture rewrites.
- If a narrowly scoped transitive override crosses an upstream semver range, record
  the exact decision, independently verify ESM selector/optimizer compatibility and
  run real build/browser/negative regression evidence before accepting it.
- Keep CI and release audit fail-closed; do not count a registry failure as clean.
- Preserve private indexing, content pins, runtime behavior and source separation.
- No deployment, domain activation, public repository or license grant.

[Completion report](../reports/PHASE-06.md).
