# Workflow contracts
Keep the versioned JSON Schema and TypeScript types aligned. Treat the private
schema as a reviewed snapshot until the companion repository is published.
Validate graph integrity only at ingestion. Client code uses type-only imports.
Keep progression, rendering, IO and persistence outside this package.
