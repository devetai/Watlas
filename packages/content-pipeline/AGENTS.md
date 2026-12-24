# Content pipeline

Build-time Node only. Parse untrusted bytes into allowlisted data. Never evaluate MDX,
load contributor plugins or use the content checkout as a working directory for scripts.
The test-only Phase 0 snapshot stays isolated. Production-candidate content is a reviewed
local companion commit, with exact schema/taxonomy comparison and SHA-256-pinned data-only
export in content-release. Use the trusted importer and never execute source contributor code.
Review diffs before changing pins; only write generated artifacts into ignored generated/.
Public publication remains owner-gated.
