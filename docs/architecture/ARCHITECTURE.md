# Architecture — accepted direction

Static-first modular platform: Astro + React islands + TypeScript strict. Static content
HTML for homepage, overview, collections, guides; React single workspace for diagram and
guided steps, local state, search and exploration filters. Tailwind CSS + semantic CSS
variables, Radix UI primitives, Lucide icons. Node and pnpm versions are selected from
verified compatibility in Phase 0; do not assert a version before checks.

Pure TypeScript Workflow Core; React Flow (@xyflow/react) read-only rendering, Dagre layout.
JSON Schema + Ajv, Unified/Remark Restricted MDX AST → allowlisted serializable blocks,
no dynamic code evaluation. MiniSearch keyword index generated at build, loaded on demand.
React reducer/context; storage adapter over LocalStorage. Vitest + Playwright. GitHub Actions.
Static hosting/CDN provider pending.

Public content repo supplies approved pinned commit/release: JSON/MDX/taxonomy/assets.
Private pipeline validates input independently using trusted tooling, compiles catalog,
workflow payloads, search index, previews. Generated files are not hand-edited.
Never run untrusted contributor scripts or expose private platform in public CI.

MVP has no backend, database, authentication, external workflow execution or AI service.
Private repository: devetai/Watlas; local checkout name watlas-platform.
Planned content repository: watlas-workflows (remote/visibility still to be established).
