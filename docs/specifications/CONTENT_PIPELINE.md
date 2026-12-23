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
