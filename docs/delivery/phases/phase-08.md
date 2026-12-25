# Phase 8 — Infrastructure and staging readiness

Status: owner-authorized implementation, independent review, verification, merge
and branch cleanup. Owner selected Vercel for hosting; this phase prepares
private-only artifacts and local rehearsal. No actual hosting project, deployment,
domain, public content repository or license is created without access and
confirmed protection.

- [WTL-P08-001](../tasks/WTL-P08-001.md): manually dispatched, main-only private candidate CI.
- [WTL-P08-002](../tasks/WTL-P08-002.md): authenticated HTTPS staging rehearsal.
- [WTL-P08-003](../tasks/WTL-P08-003.md): Vercel static output adapter and rollback rehearsal.
- [WTL-P08-004](../tasks/WTL-P08-004.md): independent review, verification, and operator handoff.

Acceptance: exact accepted SHA, frozen dependencies, successful audits, private
metadata, verified artifact inventory, actual local TLS and static byte/header
tests, provider-specific packaging and negative tests. PR/main CI and safe branch
cleanup required. Actual protected Vercel deployment, external HTTPS/header/
route/access validation, DNS, field performance and go-live remain separate gates.

[Report](../reports/PHASE-08.md).
