# Deployment and release runbook

The project uses Next.js with Vercel integration. This document is the proposed release procedure, not an assertion that every step is already automated or that deployment settings have been verified. Keep environment URLs, secrets and infrastructure details in private provider settings.

## Environments

| Environment       | Branch / trigger (recommended)   | Data                                     |
| ----------------- | -------------------------------- | ---------------------------------------- |
| Development       | Local feature branch             | Disposable local PostgreSQL              |
| Preview / staging | PR or develop, if configured     | Isolated preview DB and test credentials |
| Production        | Maintainer-approved main release | Production PostgreSQL                    |

Verify actual Vercel production branch, preview mapping, environment variables and runtime versions before relying on this table. Preview should never write production data. Untrusted fork PRs must not receive production credentials or privileged deployment access.

## Release sequence

1. Open a develop → main release PR; summarize scope and include migration/env changes and rollback plan. For a hotfix, follow CONTRIBUTING.md.
2. Confirm approval, [quality gates](quality.md), preview smoke test and relevant security alerts. Record the current known-good deployment/commit and confirm a recoverable database backup if schema or data changes.
3. Verify environment config in the correct scope. Ensure production canonical SITE_URL and required server variables are set privately. If a new variable is needed, add it to the example and document its purpose, never its value.
4. For schema changes, review SQL and compatibility. Apply approved pending migrations with `pnpm exec prisma migrate deploy` in the controlled release environment using appropriate database credentials; verify with `pnpm exec prisma migrate status`. Confirm the migration ordering relative to app release. Use expand/contract for risky incompatible changes. Never run migrate dev, migrate reset, or db push against production. Never run seed as a routine release step.
5. Maintainer merges the approved release PR; verify the configured Vercel deployment completes. Don't assume merge means successful deployment.
6. Smoke check public pages, key form and admin paths using safe test records; verify published content, metadata, console/server errors and important cache behavior. Monitor errors/performance after release.
7. Record release version/commit, checks, migration status, deployment result and any known limitations in the release record; tag when approved.

The login rate limiter uses the same PostgreSQL database across application instances. Apply `20261228031000_add_login_rate_limits` before deploying code that uses it. Keep Vercel system environment variables available so the app can use the platform's client IP header. Without a trusted IP the app shares one IP budget across those requests. Login fails closed if the database limiter cannot reserve an attempt.

Apply `20261228120000_add_admin_sessions` before deploying server-side admin sessions. Existing admin cookies predate the session IDs and will require admins to sign in again after deployment. Use the updated application when verifying logout and password revocation.

### Administrator MFA rollout and recovery

1. Set `ADMIN_MFA_KEY` to the same private 32-byte hex key on all instances of the target environment. Use a separate key per environment and keep a secure backup. Apply `20261228123000_add_admin_mfa` and `20261228130000_add_admin_security_events` before running the updated provisioning command or deploying the updated application.
2. Before routing traffic to the updated application, use a trusted terminal with the target database and MFA key to run `pnpm admin:mfa <username>` for each authorized administrator. Privately hand off the authenticator setup key or URI and the ten single-use recovery codes. Store the codes offline. Avoid running this command in CI or another terminal that records output. Test login in the intended environment. Old sessions without MFA verification will require a new login.
3. If an admin loses their authenticator, they can sign in with their password and a recovery code. To replace an authenticator or depleted codes, verify the administrator's identity independently and run `pnpm admin:mfa <username> --reset`. Replacing MFA revokes prior sessions and codes.
4. Another authenticated administrator can reset a user's password in the panel by confirming their own password and authenticator code. For an administrator locked out of the panel, a trusted database operator can verify their identity and run `pnpm admin:mfa <username> --reset-password` with a new password supplied in the private `ADMIN_RESET_PASSWORD` process environment. Add `--reset` if the authenticator also needs replacement. Clear the password variable after use.

### Reviewing admin security events

Query `AdminSecurityEvent` through a restricted, read-only database connection or the private database console. `actorId` identifies the authenticated administrator when available. Credential failures have no authenticated actor, and direct database or provisioning changes leave the actor ID empty. `targetUserId` remains available when an account is deleted. Keep event exports private and apply the team's retention policy to the table and its backups.

```sql
SELECT "createdAt", "kind", "actorId", "targetUserId", "reason", "revokedSessions"
FROM "AdminSecurityEvent"
ORDER BY "createdAt" DESC, "id" DESC
LIMIT 100;
```

## Rollback and incident response

If release fails, pause further changes, identify application vs. migration vs. configuration failure, and preserve diagnostic evidence without secrets. For application-only failure, restore the previous known-good deployment using the hosting dashboard once compatibility with the database schema is confirmed. Then make a revert/fix PR so Git and deployed code agree. Database migrations are not undone automatically by reverting app code: follow a reviewed forward fix or database recovery plan; do not delete migration records or restore a database without assessing data loss and recent writes. Reverify smoke tests, record the incident privately, and resume releases only after maintainer approval. Maintain a periodic backup/restore drill in a non-production environment.

References: [Prisma ORM v6 migration deployment](https://www.prisma.io/docs/orm/v6/prisma-client/deployment/deploy-database-changes-with-prisma-migrate), [Vercel deployments](https://vercel.com/docs/deployments).
