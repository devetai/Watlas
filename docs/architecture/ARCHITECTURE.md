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
Static hosting on Vercel, https://watlas.devet.dev.

Public content repo supplies approved pinned commit/release: JSON/MDX/taxonomy/assets.
The platform pipeline validates input independently using trusted tooling, compiles catalog,
workflow payloads, search index, previews. Generated files are not hand-edited.
Never run untrusted contributor scripts with write access, secrets or in a deployment job.

MVP has no backend, database, authentication, external workflow execution or AI service.
Platform repository: devetai/Watlas, public; platform code all rights reserved, texts and author tools licensed (LICENSE).
Planned content repository: watlas-workflows. Local only; publication waits for the owner (ADR-020).
