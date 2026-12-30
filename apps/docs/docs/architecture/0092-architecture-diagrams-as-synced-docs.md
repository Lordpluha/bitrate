# ADR-0092: Architecture diagrams are synced with the code

Status: Proposed

Date: 2026-12-28

## Context

The project had a few diagrams spread over documentation pages, and they went stale without anyone
noticing. The sign-in diagram in [System architecture](../getting-started/architecture.md) shows
sessions in Redis; they are rows in PostgreSQL. `/br-sync-docs` ([ADR-0013](./0013-docs-sync.md),
[ADR-0031](./0031-expand-docs-sync-scope.md)) looked for dead references and old stack lists, and had
no way to tell which diagrams a code change affects.

## Decision

- **One home.** Architecture diagrams live in `architecture/diagrams/`, one page per area, as Mermaid.
- **Sources are declared.** Each diagram has a `Status:` and a `Sources:` line with the files and
  folders it was drawn from. Each page records the `verified_commit` it was last compared with.
- **A script finds candidates.** `.claude/scripts/diagrams.py stale` lists the diagrams whose sources
  changed since that commit. `check` finds dead source paths and format errors.
- **What can be generated is generated.** The index and the entity relationship diagram come from the
  pages and the Prisma schemas through `diagrams.py build`.
- **`/br-sync-docs` updates them.** `br-librarian` compares the candidates with the code and returns
  replacement blocks. The command applies them after confirmation. The librarian itself still edits
  nothing.
- **Absent patterns are shown as absent.** A page for a pattern that Bitrate does not use says so and
  shows what happens today.

## Consequences

- A change to a listed source makes the diagram a candidate on the next run, not at once: the command
  is still started by hand, as ADR-0013 decided.
- A diagram whose `Sources:` line misses a file will not be listed when that file changes. The line
  needs the same care as the drawing.
- Broad sources, such as a whole module folder, produce candidates that turn out to be unchanged.
- The pages are public. Unfixed security weaknesses are not drawn there.

## Alternatives considered

- **Generate every diagram from the code**: works for tables and imports, but not for flows and
  decisions, which need a choice of what to leave out.
- **Fail CI when a source changes**: most changes to a source do not change the picture, so the check
  would soon be ignored.
- **Let the librarian edit files**: it would remove the confirmation step that ADR-0013 and ADR-0031
  require.
