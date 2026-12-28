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

Phase 4: the canonical local companion repository has 9 workflows, 3 collections, 1 guide,
standalone validator and controlled taxonomy. Trusted `pnpm content:import <local-repository> <commit-sha>`
verifies exact reviewed commit and schema/taxonomy bytes, disables Git replacement refs,
exports only regular allowlisted content blobs, validates graphs, MDX and metadata, and
writes a per-file SHA-256 manifest with source revision. The pinned copy is committed in
the private platform so CI needs no network/companion checkout; no contributor code is executed.
The separate Phase 0 fixture remains for regression. Public remote/approved license and
remote source provenance remain pending explicit owner approval.

Phase 5 import hardening: exclusive destination lock, strict Git object integrity
check before reading the pin, bounded Git commands, sanitized ambient Git context
and disabled lazy fetch/transport. Import only a reviewed local object store that
is not being mutated concurrently. A stale lock or backup after process termination
requires inspection before further import: preserve the original pin and both
candidate and backup directories, verify the committed release hashes, then restore
the known-good snapshot/manifest together or explicitly resume from a re-reviewed
commit. Never blindly clear another process's lock.

Phase 15: `text-safety.ts` guards the restricted parser. It rejects characters nobody can see (control,
bidirectional, zero-width, tag and private-use characters) in every MDX file, `workflow.json` string and
in `discovery.json`, before and after entities are decoded, because readers copy prompts and commands.
It also refuses extreme nesting before parsing: one legal-size file could keep the parser busy for
minutes. The guard is separate from `restricted.ts`, which stays identical to the companion's validator;
the companion workspace has it since Phase 17.

Phase 17 (ADR-020): `content:import` also requires the commit to be part of the companion's `main`, applies the
editorial standard and the rules for published addresses and saved progress before it replaces anything, and lists
the texts that need a review record. Records name people. Collections and guides share the record `discovery.json`.
`content:gate` checks a whole change between two revisions, and the host build refuses text without a record.
`content:workspace` writes the companion from `companion/`, the published content and the mirrored validator.
Full process: [contribution pipeline](../community/CONTRIBUTION_PIPELINE.md).

Phase 18 (ADR-021): a workflow may carry a translation, `<id>/en/text.json` and one `<id>/en/<step>.mdx` per step, and
`discovery.en.json` holds collections and guides. The validator compares each with its source: every node, option and
checklist ID has a label, headings, code blocks, components and external links correspond, no Vietnamese is left, links lead to pages that
exist. A translation is complete or absent. Its record `<id>@en` covers translation and source together. The catalog
keeps translated words apart from the workflows, whose graph signature a test holds fixed. Rules for authors:
[translation guide](../content/TRANSLATION_GUIDE.md).
