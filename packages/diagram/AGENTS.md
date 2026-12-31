# Workflow diagram

Project the validated graph and engine session into a read-only view. Route all
preview requests through onPreview. Keep progression and storage outside this
package. Import contract types only. Preserve keyboard navigation, visible focus,
touch controls, Vietnamese textual state, and fit on first visible measurement.

One map lives here, `src/map`, drawn by our own code (ADR-023). `@watlas/diagram/states` gives the state to flat drawings without loading it.
Rules about sessions belong to `src/state.ts` only. Places belong to the layout of the design system only.
After a change of the map run `node packages/diagram/tests/can-fail.mjs` and the browser tests:
[diagram architecture](../../docs/architecture/diagram/README.md).
