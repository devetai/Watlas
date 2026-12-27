# Workflow UX

Overview: problem, outcome, prerequisites, tools, diagram preview, start/resume, related workflows.
Desktop workspace 40% diagram / 60% guided content; one synchronized interactive React island.
Mobile guided-first, open diagram in dedicated overlay when needed. Diagram read-only, pan,
zoom, fit view; active, completed, available and inactive-branch states distinguished by shape,
label/icon and color. Click node previews content, does not mutate execution.
Required checklist and checkpoint gates, copyable prompt/code, decision buttons; warn before
invalidating downstream progress. Maintain state when reload/back, explicit reset confirmation.
Progress based on selected path, not graph total. Keyboard accessible step-list alternative.

## Since Phase 14

- Progress stays in view: a sticky bar shows the count and a bar, or the range of possible totals
  while a decision is open.
- Previous and next page through the known path without changing progress.
- A decision names the step each choice leads to. Changing one says how many steps are lost.
- The map opens at a readable size around the current step and follows it; "Vừa khung" shows
  everything. A wheel or swipe scrolls the page.
- Completion lists the outputs to check and the choices made, then leads on: next in the learning
  path, own workflows, related workflows.
- [Audit and open points](UX_AUDIT.md).
