# ADR-0083: Mutation testing with an 80% minimum

Status: Accepted

Date: 2026-12-04

## Context

About 750 unit specs run on every change, but nothing shows whether they would notice a bug. The
first measurement of `packages/support-core` found that its green suite catches 68% of deliberately
broken code, and some files 18%. The repository has three test runners (Jest, Vitest, Angular's
Vitest builder) and is too large to mutate in full on every pull request.

## Decision

1. **Stryker** mutates every workspace that has a runnable unit suite. Shared settings live in
   `scripts/mutation/mutation-config.mjs`; a workspace adds a `stryker.config.mjs` and the
   `test:mutation` script. `plan.mjs` finds workspaces by that config.
2. **The minimum is 80% of mutants caught**, uncovered ones included.
3. **A pull request into `develop` is judged only on the lines it changes**, so old gaps in a file
   never fail an unrelated edit. With fewer than 10 mutants the score is reported, not enforced.
4. **A push to `develop` mutates each touched workspace as a whole**, reusing earlier results
   through Stryker's incremental mode. There is no scheduled run; a manual run of the workflow
   measures everything from scratch.
   Workspaces split into several jobs skip static mutants there (module-level code, which reruns
   every spec); pull requests still test them.
5. **Only logic is mutated**: no JSX, copy or class names (string literals), barrels, types, DTOs,
   generated code, or code whose behavior belongs to browser, integration or E2E specs.

## Consequences

- New logic needs tests that fail when it breaks, not only tests that run it.
- `develop` shows a red Mutation Score for a workspace until its existing tests reach 80%. Deploys
  do not depend on it.
- The `Mutation Score` check blocks merging only once it is required in the GitHub settings.
- Not covered: `apps/docs`, `packages/tailwind`, `packages/contracts` and `packages/vite-svgr` have
  no tests; `packages/ncs-parser` has a script instead of a test runner. The admin panel's
  presentation layer is left out because Stryker cannot drive `ng test`.

## Alternatives considered

- **Judging whole files in a pull request** — one edited line would inherit every old gap.
- **A full run per pull request** — tens of thousands of mutants, hours of CI for each push.
- **Coverage thresholds** — they count executed lines, not checked behavior.
