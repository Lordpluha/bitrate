# Mutation testing: behavior and acceptance

> Status: decisions confirmed in chat on 2026-12-04. The reasons are in
> [ADR-0082](../architecture/0082-mutation-testing.md).

## Scope

All workspaces with a runnable unit suite: `api`, `admin`, `web-player`, `web-artists`, `desktop`,
`mobile`, `converter`, `player`, `support-core`, `svgr`, `ui-react`.

Out of scope: raising existing scores to 80%, which follows in separate pull requests starting with
`apps/api`, and tests for `vite-svgr` and `ncs-parser`.

## Acceptance criteria

- **AC-1.** `pnpm --filter <workspace> test:mutation` runs locally with two processes.
- **AC-2.** A pull request into `develop` mutates only its changed lines and fails below 80%.
- **AC-3.** Fewer than 10 mutants in a workspace are reported without failing.
- **AC-4.** A push to `develop` mutates each touched workspace and fails below 80%.
- **AC-5.** Nothing runs on a schedule.
