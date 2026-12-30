# Workflow diagram

Project the validated graph and engine session into a read-only view. Route all
preview requests through onPreview. Keep progression and storage outside this
package. Import contract types only. Preserve keyboard navigation, visible focus,
touch controls, Vietnamese textual state, and fit on first visible measurement.

Two maps live here until ADR-023 is met: `src/index.tsx` (React Flow, used by the site) and `src/map` (own drawing, not used yet).
Rules about sessions belong to `src/state.ts` only. Places belong to the layout of the design system only.
After a change of the map run `node packages/diagram/tests/can-fail.mjs` and the browser tests:
[diagram architecture](../../docs/architecture/diagram/README.md).
