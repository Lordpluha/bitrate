---
name: commit-style
description: Conventional Commits without a ticket prefix — the type and scope vocabulary, summary rules, when a change needs a changeset and which bump it gets, branch naming, and the mechanical enforcement through commitlint and Lefthook. Use whenever composing a commit message, naming a branch, or deciding whether a change needs a changeset.
paths:
  - ".changeset/**"
  - "commitlint.config.js"
  - ".cz-config.js"
license: MIT
metadata:
  author: lordpluha
  version: "1.0.0"
---

# Commit message style

Applies to every commit in this repository.

## Format

```
<type>(<scope>): <summary>
```

**Conventional Commits** — no Jira/ticket prefix. Use `pnpm commit` for the interactive wizard.

### Types

`feat` | `fix` | `docs` | `chore` | `refactor` | `test` | `perf` | `build` | `ci` | `style` | `revert`

Enforced by `@commitlint/config-conventional`'s `type-enum` — this list is fixed, do not
invent a new type (e.g. no `design` type; see "Design changes" below for how design work
maps onto it).

### Scopes

The app or package name (matches `.cz-config.js`):

| Scope | Applies to |
|-------|-----------|
| `api` | `apps/api/` |
| `web-player` | `apps/web-player/` |
| `web-artists` | `apps/web-artists/` |
| `support-chat` | `apps/support-chat/` |
| `admin` | `apps/admin/` |
| `desktop` | `apps/desktop/` |
| `mobile` | `apps/mobile/` |
| `docs` | `apps/docs/` |
| `ui-react` | `packages/ui-react/` |
| `player` | `packages/player/` |
| `support-core` | `packages/support-core/` |
| `contracts` | `packages/contracts/` |
| `converter` | `packages/converter/` |
| `ncs-parser` | `packages/ncs-parser/` |
| `svgr` | `packages/svgr/` |
| `vite-svgr` | `packages/vite-svgr/` |
| `tokens` | `packages/tailwind/` |
| `design` | `pencil/` design sources (`.pen`, `DESIGN.md`, generated reference images) |
| `infra` | `infra/`, Docker/compose, deployment config, GitHub Actions workflows (`.github/`) |
| `lint` | root lint/format config shared across workspaces (`biome.json`, `lefthook.yml`) |

Commitlint does not enforce a scope allowlist (`allowCustomScopes: true` in `.cz-config.js`,
no `scope-enum` rule) — a scope outside this table is not rejected, but prefer the table
first; `deps` for dependency bumps and `types` for repo-wide type-check tooling appear in
history as accepted custom scopes. Omit scope for repo-wide changes.

`.cz-config.js` also still lists `esbuild-bundler`, used once in history for a build tool
that no longer exists in the repo (only the `esbuild` dependency itself remains, unrelated).
Left in place pending a decision to drop it — flag if choosing to keep it.

### Design changes

Design work uses the existing types/scopes above — there is no `design` type.

- **Scoped to one workspace** (redesigning a screen, restyling a component): use that
  workspace's own scope. Pick the type by what actually changed — `style` for a pure visual
  tweak with no logic change, `feat`/`fix`/`refactor` when behavior or markup changes too.
  Example: `style(web-player): tighten queue row spacing`.
- **Design tokens** (`packages/tailwind/`): scope `tokens`. `feat(tokens)` for a new
  role/value, `style(tokens)` or `refactor(tokens)` for adjusting existing ones. See
  `.claude/rules/design-tokens.md`.
- **Pencil design sources** (`pencil/**`: `.pen` files, `DESIGN.md`, generated images) are
  design assets, not app behavior — type `chore`, scope `design`, e.g.
  `chore(design): restore the Pencil design sources on the redesign branch`. No changeset.
- A redesign touching several workspaces at once still follows "one workspace per PR"
  below — split by workspace unless the change is genuinely one atomic idea (e.g. a shared
  token rename consumed everywhere).

### Summary

- Imperative present tense: `add`, `fix`, `update`, `remove` — not `added`, `fixed`.
- No trailing period.
- ≤ 100 characters total (commitlint's enforced `header-max-length`); aim shorter when it
  reads fine at 60–70.

## Examples

```
feat(api): add audio streaming with Range header support
fix(web-player): correct player state on track end
chore(ui-react): bump to 2.1.0
refactor(api): extract track processing into separate service
test(api): add integration tests for tracks controller
docs(web-player): update FSD architecture notes
perf(web-player): lazy-load album artwork
build(infra): add turbo caching to build workflow
```

## Body (optional)

Past-tense, plain prose. One short paragraph explaining the non-obvious **why**. No formal sections, no tracker IDs in the body. Most commits need no body — the header is enough.

## Changesets

Every workspace member (`apps/*` and `packages/*`) is `"private": true` — nothing publishes
to npm — but the repo still uses [Changesets](https://github.com/changesets/changesets) for
per-workspace versioning and `CHANGELOG.md` generation (`.changeset/config.json`,
`access: "restricted"`). Add a changeset whenever a change is user/behaviour-visible in an
app or package, not for pure docs/rules/test-only/chore changes.

The `br-*-developer` agents and `br-worker` (and `/br-implement` when working in-session)
write the file directly —
`pnpm changeset`'s interactive wizard is for humans; an agent just writes the markdown:

```markdown
---
'@bitrate/web-player': minor
'@bitrate/api': patch
---

One paragraph, past tense, describing the user/consumer-visible change.
```

File: `.changeset/<short-kebab-slug>.md` (2-4 words, e.g. `bright-audio-streams.md` —
matches the existing files' style). List every workspace whose behaviour changed, each with
its own bump.

**Bump-type rubric:**
- `patch` — bug fix, internal refactor with no behaviour change, dependency bump with no
  API change.
- `minor` — new feature, new endpoint, new component, backward-compatible behaviour change.
- `major` — breaking change (removed/renamed export, endpoint contract change, removed
  prop). Rare in a repo where nothing is actually published; still record it so
  `CHANGELOG.md` reflects the real severity.

A change that touches multiple workspaces (e.g. a new API endpoint plus the UI that
consumes it) gets one changeset file listing both, not two separate files.

## Branch naming

`feat/`, `fix/`, `docs/`, `refactor/`, `chore/`, `test/` prefix followed by a short slug. There is
no `hotfix/`: production fixes land on `develop` and ship through the Cut Release PR.

```
feat/audio-streaming
fix/player-state-on-end
chore/bump-ui-react
```

`release/`, `backmerge/`, `changeset-release/` and `dependabot/` are reserved — generated by
the release process, backmerge automation and Dependabot respectively. Never create a
branch under these prefixes by hand.

## Commit and pull-request size

**A commit is sized by what it changes, not by how many files it touches.** The rule is that
each commit stands on its own: checked out alone, the repository builds and its tests pass.
That is what actually forbids a dump of unrelated edits, and it is checkable — `git rebase
--exec` runs the gates over a range, and a bisect is only meaningful when every commit is
green.

**A file count is a bad proxy, in both directions.** A regenerated
`packages/contracts/src/api/v1.ts` is one file and nine hundred lines that a reviewer must
read carefully. Renaming a DTO across three auth modules touches forty-seven files and is
one idea, reviewable in minutes — and split into arbitrary ten-file commits, every
intermediate commit fails to compile, because the class is renamed in one place and its
consumers in another. A cap per commit buys nothing there and costs bisectability.

For a pull request — enforced by the `PR Scope` check (`.github/workflows/pr_scope.yml`,
logic in `scripts/check-pr-scope.mjs`; run `pnpm check:pr-scope` before pushing):

- **Several changes per PR are fine.** One PR may carry several features, fixes or sweeps
  in the same workspace while it stays within the limits below. Its description lists
  each one, and each commit still stands on its own (the commit rule above), so each part
  can still be reviewed and reverted on its own.
- **Fill PRs; don't fragment them.** Keep work in one PR up to the limits below. Aim for
  several hundred to ~3000 lines. Split only when the next part would go over a limit,
  belongs to another workspace, or must ship earlier. Never split by UI area just to keep
  diffs small. A chain of 100–600-line PRs costs a rebase, a CI run and a review round for
  each link. Before opening a stacked follow-up, add the work to the open PR unless that
  would break a limit. A PR under ~300 lines is fine when it must ship on its own (an
  urgent fix, a producer for a consumer chain). It is not fine as one slice of larger work.
- **One workspace per PR.** A PR changes files in at most one `apps/*` or `packages/*`
  directory. Shared paths — root config, `.github`, `.claude`, `infra`, `scripts`, `pencil`
  and `apps/docs` — never count as a second workspace, so the CI, tooling or docs a change
  needs ride along with it. A change spanning workspaces lands as a chain of PRs, each one
  standing alone: the producer first (`packages/ui-react`, or `apps/api`), then the
  regenerated contract, then each consumer.
- **Several workspaces in one PR — only with the user's approval.** When one feature spans
  workspaces, including closely related parts of it (an API endpoint, its contract and the
  web-artists screen that calls it), it may land as one PR instead of a chain. An agent
  never decides this alone. Before combining workspaces, ask the user, naming the
  workspaces and the feature that ties them together. Unrelated work in different
  workspaces is never combined. An approved PR carries the `pr-scope/multi-workspace`
  label, and its description names the feature and the approval. The label lifts only the
  workspace limit; the file and line limits still apply. Locally:
  `pnpm check:pr-scope -- --multi-workspace`.
- **At most 200 changed files and 3000 changed lines** (additions + deletions, renames
  detected, so a pure move costs no lines). Generated or release-managed output counts toward
  none of the limits: lockfiles, `packages/contracts/src/api/{,admin-}v*.ts`, `*.gen.ts`, test
  snapshots, `.changeset/*.md`, `CHANGELOG.md`, `pencil/**`.
- **Fifty changed files is a soft signal** below that ceiling: at that size, say in the
  description what it contains and how to review it part by part.
- **Exempt:** `release/`, `backmerge/`, `changeset-release/` and `dependabot/` branches, and a
  PR carrying the `pr-scope/exempt` label. The label is for a mechanical sweep that cannot be
  split into PRs that each stand alone (a rename, a linter migration, a regeneration); its
  title and description say so. Apply it only if `gh label list` shows it; never create it —
  ask the owner instead (see `CLAUDE.md`, command boundaries).

An earlier proposal capped a commit at ten files. It is recorded here as rejected so it is
not reintroduced: it would have forced the DTO rename above into five commits, four of them
broken, while leaving the thousand-line generated file unexamined.

## Repo-style preflight

Before proposing a commit header:

1. Inspect the actual diff and identify the primary behaviour change.
2. Choose the narrowest valid app/package scope.
3. Use `test` for test-only behaviour, `docs` for documentation-only changes, and `chore`
   only when no user/package behaviour changes.
4. Do not copy issue titles mechanically.
5. If any workspace's behaviour changed, ensure a changeset exists — see "Changesets" above.

## Mechanical enforcement

- Use `pnpm commit` for the interactive wizard.
- Commitlint validates the header through Lefthook.
- Header limit is 100 characters (`commitlint.config.js`); body lines stay within the
  repository's 100-column style.
- Never bypass the hook merely to land a malformed message.
- Commit size is reviewed, not hooked. A pre-commit file-count check would fire on exactly
  the sweeps that are legitimately large and never on the one-file diff that needs the most
  attention. What a hook can check is the claim that each commit stands alone:
  `git rebase --exec 'pnpm lint && pnpm check-types'` over the branch's range, run before
  opening the PR. PR scope and size are checked in CI by `PR Scope` (see above).
