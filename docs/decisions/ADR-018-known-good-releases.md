# ADR-018: Verified releases and rollback by revision

Status: Accepted for Phase 15 under the owner's delegated authority.

## Context

Vercel publishes `main` by itself. Nothing recorded which revision was good, the production smoke test
was run by hand, and a rollback had only been practised with two copies of one build.

## Decision

- A build is identified by its bytes. The same revision must give the same manifest anywhere; CI proves
  it in another directory, time zone and locale.
- After green tests on `main`, a workflow builds that revision, compares production with it, and only
  then creates a tag and a release. A tag means "all tests passed, and production served exactly this".
- A release that proves faulty later keeps its tag and number. A second tag, `withdrawn/<version>`,
  takes it out of the known-good list that the daily check and the rehearsal use.
- The job that may write to the repository checks out nothing and runs no repository code. It receives
  the prepared notes from the job that can only read.
- Every release is checked with the smoke test that shipped with it. After a rollback, the expectations
  of the older release apply, not those of `main`.
- A rollback is rehearsed on every change, on one machine, with real builds and saved reader data.
- The workflow never deploys and never rolls back. That stays a person's decision at the host.

## Alternatives

- *Store every built site.* Not needed while builds repeat exactly, and one more thing to protect.
- *Deploy from GitHub Actions.* It would need a Vercel token in the repository and would change the
  hosting set-up.
- *Roll back automatically when the check fails.* A false alarm would then change production.

## Consequences

A build that depends on time, order or machine now fails CI. If Vercel's Node.js patch version ever
changes the output, the production check fails although the site works; then update `.node-version`.
Without the owner's settings in [OPERATIONS](../development/OPERATIONS.md), a broken revision can still
be live for some minutes before CI reports it.
