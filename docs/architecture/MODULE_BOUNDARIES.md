# Module boundaries

Target private pnpm workspace: apps/web, packages/contracts, packages/workflow-core,
packages/content-pipeline, packages/diagram, packages/search, packages/design-system.

- contracts: generated/types checked against pinned public JSON Schema; no runtime business rules.
- workflow-core: pure deterministic graph/transition/progression; no React, DOM, network or persistence.
- content-pipeline: trusted parsing, validation, normalization, build artifacts; no UI.
- diagram: maps definition + engine view model to layout and visual renderer, never owns progression; draws with design-system.
- search: locale normalization, taxonomy labels per locale, index and ranking; no page dependency.
- design-system: tokens, parts, drawings and layouts; knows no other package and no engine logic.
- app: routes, orchestration, persistence adapters, texts of the interface (`src/i18n`); no duplicated core rules.

Only public package exports, no circular dependency, no speculative abstraction. Add scoped
AGENTS.md when a module begins. Phase 0 prototypes live under experiments/phase-0;
do not treat prototype files as production packages.
