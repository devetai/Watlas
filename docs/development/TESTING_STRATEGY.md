# Testing strategy

Vitest unit/integration; Playwright E2E. Priority: graph rejects invalid references/cycles;
every valid path terminates; decision reselect invalidates downstream state; checkpoint/checklist
gates; restore validates version and corruption; preview is read-only; search accent normalization;
static build, keyboard and responsive/dark theme tests. Never equate passing mocks with real
browser verification. Performance targets on agreed environment: Lighthouse >=90 for content
pages, LCP <=2.5s, CLS <=0.1; record actual benchmark methodology.
