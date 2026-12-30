# ADR-026: Browser tests of the design system and the map in CI

Status: Accepted by the project owner on 30 December 2026.

## Decision

- A job of `Quality gates` runs the browser tests of `@watlas/design-system` and `@watlas/diagram` on every pull request and on pushes to `main` and `release/watlas-v2`: parts and their keys, focus, drawings, steps of the map,
  widths, accessibility, themes, both languages. The required check waits for it.
- **Fixed ground:** runner `ubuntu-22.04`, the Chromium that belongs to the pinned Playwright, fonts from the repository, sizes written in the tests.
- **Pictures are not compared in CI yet.** The 75 pictures in the repository were made on Windows and are compared only there. CI takes the same pictures and keeps them as an artifact for 14 days, for people to look at.
- A baseline for Linux is made from such an artifact after a person has approved it, in a change of its own. From then on CI compares. No run ever writes a baseline by itself.
- **axe-core 4.14.1** (MPL-2.0) is an exact development dependency of the repository root. It is never part of the site. The goal is WCAG 2.2 AA; its AAA contrast is only reported. A machine finds a part of the
  faults: keyboard, screen reader and real phones are still tested by people.
- Behavior tests are not dropped or shortened to make CI faster.

## Alternatives

- **Compare with the pictures from Windows:** letters are drawn in another way; every picture would differ.
- **A tolerance large enough for both:** it would also hide a moved button.

## Consequences

CI takes some minutes longer. Until the Linux baseline is approved, a change that only looks wrong is found by people, by the pictures from CI and by the comparison on Windows.
