# Web
Keep catalog ingestion in Astro frontmatter. Never ship build-only modules or raw MDX to the browser.
Use semantic HTML, shared tokens and localized labels. Keep overview content available without JavaScript.
Verify static output, theme preference, keyboard focus and small screens with the root test commands.
Keep execution in @watlas/workflow-core and diagram rendering in @watlas/diagram. The workspace
owns only view/interaction state and calls the progress adapter. Previewing a step must not mutate
the session. Render only normalized content blocks with React elements, never raw HTML.
