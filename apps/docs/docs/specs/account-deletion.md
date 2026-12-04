# Listener account deletion: behavior and implementation

Canonical specification. Status: approved by the owner on 2026-11-30; the API is implemented (PR 1).

## Goal and boundaries

Today the admin "delete" of a listener only deactivates the account (`User.deletedAt`). Nothing
ever deletes it, while the Privacy Policy promises deletion within 30 days. This spec makes listener
accounts really deleted, adds self-service deletion, and keeps what the policy says must survive.

Affected workspaces: `apps/api` (with `packages/contracts`), `apps/admin`, `apps/web-player`,
`apps/docs` and the mirrored policy texts. Out of scope: artist accounts (their deletion stays a soft
delete for now).

## Observable behavior

1. **Self-service deletion** (web player → Settings → Account → "Delete account"):
   - The listener confirms with their password. An account without a password (Google/Facebook only)
     confirms by typing a confirmation word.
   - The account is deactivated at once (`deletedAt`, plus a new `selfDeletedAt`). All sessions and
     playback sessions are revoked, and the listener is signed out.
   - Signing in again before the purge offers to cancel the deletion. `POST /auth/login` answers 409
     `errors.auth.account_deletion_pending`; `POST /auth/account/restore` takes the same credentials,
     cancels the deletion and signs in, under the same lockout and two-factor rules. Social sign-in
     redirects with `?error=oauth_deletion_pending`, and starting it again with
     `?restoreAccount=true` cancels the deletion.
2. **Staff deactivation** is unchanged. Signing in cannot undo it, only an admin restore can. The
   difference from self-deletion is that `selfDeletedAt` equals `deletedAt` only in the latter, so a
   take-down after an earlier, restored self-deletion cannot be undone either.
3. **Scheduled purge** (every 6 hours): accounts deactivated more than 29 days ago, by either path,
   are hard-deleted, one transaction per account. 29 days, so it ends within the promised 30.
   - The avatar is removed from object storage and playback sessions are revoked in Redis. Everything
     else goes through the database cascades.
4. **Admin "delete now"**: the same purge, right away and after a confirmation. It needs the new
   permission `users:purge`, which is granted to the admin role only (not to moderators).
5. **What survives a purge:**
   - Moderation reports the user filed. `ModerationReport.reporterId` changes to nullable with
     `ON DELETE SET NULL`.
   - Audit logs. The link is already `SET NULL`. A new daily job deletes audit rows older than
     12 months, as the policy states.
   - A new `LegalAcceptance` log: id, the former user id without a foreign key, document version,
     `acceptedAt`, `accountDeletedAt`.
     - It is written on every acceptance (registration, OAuth, `POST auth/legal/accept`).
     - It is backfilled from `User.legalVersion` / `legalAcceptedAt`.
     - Rows of deleted accounts are purged 3 years after `accountDeletedAt`.
6. **Policy**:
   - `privacy-policy.md` and its mirrors in web-player and web-artists describe in-app deletion, the
     acceptance log and the audit purge.
   - `LEGAL_VERSION` is bumped, so every account re-accepts once.
   - This ships last, after the behavior exists.

Known consequence: while an account waits for its purge, its email and username stay taken. The
30-day window is also when the listener can still undo the deletion.

## Acceptance

| ID | Criterion | Verification |
|---|---|---|
| AD-1 | Accounts deactivated more than 30 days ago are hard-deleted daily, together with their avatar and playback sessions | Purge service and consumer unit tests; int test of the cascade |
| AD-2 | Admin "delete now" purges at once and needs `users:purge` | API int test (403 without the permission); admin unit test |
| AD-3 | Self-deletion needs a password or a typed confirmation, deactivates the account and signs the listener out | API int tests; web-player tests |
| AD-4 | Signing in within 30 days can cancel a self-deletion; a staff deactivation cannot be cancelled this way | API int tests for password and OAuth; web-player test |
| AD-5 | Moderation reports filed by a purged user survive with the reporter unlinked | Migration plus int test |
| AD-6 | Every acceptance is logged; purged accounts' rows are kept 3 years, then deleted | Unit tests; backfill checked on a throwaway database |
| AD-7 | Audit rows older than 12 months are deleted daily | Unit test |
| AD-8 | The policy text matches the behavior; `LEGAL_VERSION` is bumped | Review; `check:i18n`; web-player and web-artists legal lookup specs |

## Implementation plan

Related workspaces may share a PR, as the owner allowed; PR Scope is then expected to fail.

1. **PR 1, API and contract**:
   - Migrations: `selfDeletedAt`, `ModerationReport.reporterId` set to `SET NULL`, the `LegalAcceptance`
     table plus its backfill.
   - Purge service in the `users` module (it owns `user`), with a daily consumer for account and
     acceptance retention.
   - Audit retention job in `infra/observability`.
   - Admin `DELETE /admin/users/:id/permanent` (`users:purge`).
   - Self-delete `POST /auth/account/delete` and `POST /auth/account/restore` in `users-auth`.
   - Acceptance logging and regenerated contracts.
2. **PR 2, admin**: the "Delete now" action on the user detail page behind `users:purge`, with
   confirmation and i18n (en, uk).
3. **PR 3, web player**:
   - Design in Pencil first: the delete-account confirmation, signing out, and the cancel prompt on
     sign-in, with every screen state. Keep the prototypes in sync.
   - Then the code, in the Settings account section and the sign-in flow.
4. **PR 4, policy**: text in docs, web-player and web-artists, and the `LEGAL_VERSION` bump.

Files must stay under 200 lines, with one exported function or class per file.
