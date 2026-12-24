# Content pipeline

Canonical public JSON Schema (versioned). Ajv strict structural validation, then semantic
graph, taxonomy, ID, localized content and collection reference validation.
Restricted MDX parsed with Unified/Remark, never compiled/evaluated as arbitrary JS:
no import/export, expressions, event handlers, arbitrary JSX, raw HTML, unsafe link/image
protocol, executable component or unreviewed SVG. Allowlisted blocks and literal props,
schema-driven checklist/decision data, safe React rendering. Explicit file-size/path checks
and resource limits before production ingestion. Local assets checked for path traversal.
Prompt/code contents displayed as text only.

Pin content to reviewed commit SHA, verify revision, validate again before trusted build.
Produce manifest/catalog, locale index, normalized workflows/collections, graph previews.
No deploy secrets, no privileged fork execution. Public contributor CLI must validate independently.

Phase 1 implementation: the private contracts package contains the reviewed v1 schema
snapshot, identical to the local companion copy. The pipeline validates a SHA-256-pinned
fixture manifest and emits a normalized deterministic catalog. The web build imports
only the generated JSON. Public commit-pinned ingestion, expanded content metadata and
collection references will be integrated when the reviewed public content repository
exists; no contributor code is executed.

Phase 3 adds a private, strictly validated discovery metadata sidecar for the existing
demo catalog, preserving the canonical v1 graph schema and pinned fixture hashes.
The static routes validate taxonomy, stable IDs, collection/related references and guide
text, then serialize metadata-only Vietnamese search index. This bridge is not a public
content contract; Phase 4 must review final metadata, content and release licensing.
