# Conventions

GitHub Flow; main buildable; reviewed feature branches. Conventional commit messages:
feat(workflow-core): implement branch switching. Branch IDs e.g. feat/wtl-p02-003-branch-switching.
Check Git status, no destructive resets, no force push, no commits/push/merge without appropriate
authorization. Initial empty remote needs explicitly approved initial commit. Protect private/public
separation and secrets. TypeScript strict, stable IDs, composition and scoped feature boundaries.
Data schemas/architecture changes require proposed ADR + owner approval. No speculative dependencies.
README describes reproducible setup; use pnpm lockfile when dependencies are selected.
