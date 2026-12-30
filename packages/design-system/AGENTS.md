# Design system

Applies to everyone who builds interface for Watlas from Phase 19.5 on. The approved mockup in `docs/design/mockups` decides how things look.

- No new color, size, shadow or duration outside `src/tokens/tokens.ts`. No hex value in any other file.
- Color has one meaning: plum, green and ochre are fields; ink acts; red shows where the reader is; `--error` is for errors.
- Look for an existing part first. Do not build a second one for the same job.
- No CSS of a page may change a part from outside. Add a property to the part, with a reason.
- No `!important`, except to honor reduced motion and `hidden`.
- A part takes texts, numbers and addresses as properties. It never imports another Watlas package, reads storage or decides about progress.
- Use the native element. Every part has a name, a keyboard way, a visible focus, a target of `--control` (44 px for a finger, 37.5 px for a mouse on a large screen; 24 px inside running text) and works in forced colors.
- State is never told by color alone.
- A new or changed part needs an entry in the showcase and a test. A change of a property that callers use needs a step in the migration plan.
- No dependency without the owner's consent.
- Renew comparison pictures only when a reviewed design change explains the difference; say so in the commit.
- `tokens.css` and `primitives.css` in the package root serve the site of today. Repair faults there, add nothing.
