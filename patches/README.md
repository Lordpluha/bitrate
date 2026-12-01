# Dependency patches

`pnpm patch <pkg>@<version>` / `pnpm patch-commit` write patches here and register them under
`patchedDependencies` in `pnpm-workspace.yaml`. A patch is pinned to one exact version: drop it
as soon as an upstream release ships the fix, and say in its commit which issue it tracks.

This directory stays even when it holds no patch: the desktop and mobile Dockerfiles copy it
before `pnpm install`.
