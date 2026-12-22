# Deployment and release runbook

The project uses Next.js with Vercel integration. This document is the proposed release procedure, not an assertion that every step is already automated or that deployment settings have been verified. Keep environment URLs, secrets and infrastructure details in private provider settings.

## Environments

| Environment | Branch / trigger (recommended) | Data |
| --- | --- | --- |
| Development | Local feature branch | Disposable local PostgreSQL |
| Preview / staging | PR or develop, if configured | Isolated preview DB and test credentials |
| Production | Maintainer-approved main release | Production PostgreSQL |

Verify actual Vercel production branch, preview mapping, environment variables and runtime versions before relying on this table. Preview should never write production data. Untrusted fork PRs must not receive production credentials or privileged deployment access.

## Release sequence

1. Open a develop → main release PR; summarize scope and include migration/env changes and rollback plan. For a hotfix, follow CONTRIBUTING.md.
2. Confirm approval, [quality gates](quality.md), preview smoke test and relevant security alerts. Record the current known-good deployment/commit and confirm a recoverable database backup if schema or data changes.
3. Verify environment config in the correct scope. Ensure production canonical SITE_URL and required server variables are set privately. If a new variable is needed, add it to the example and document its purpose, never its value.
4. For schema changes, review SQL and compatibility. Apply approved pending migrations with `pnpm exec prisma migrate deploy` in the controlled release environment using appropriate database credentials; verify with `pnpm exec prisma migrate status`. Confirm the migration ordering relative to app release. Use expand/contract for risky incompatible changes. Never run migrate dev, migrate reset, or db push against production. Never run seed as a routine release step.
5. Maintainer merges the approved release PR; verify the configured Vercel deployment completes. Don't assume merge means successful deployment.
6. Smoke check public pages, key form and admin paths using safe test records; verify published content, metadata, console/server errors and important cache behavior. Monitor errors/performance after release.
7. Record release version/commit, checks, migration status, deployment result and any known limitations in the release record; tag when approved.

## Rollback and incident response

If release fails, pause further changes, identify application vs. migration vs. configuration failure, and preserve diagnostic evidence without secrets. For application-only failure, restore the previous known-good deployment using the hosting dashboard once compatibility with the database schema is confirmed. Then make a revert/fix PR so Git and deployed code agree. Database migrations are not undone automatically by reverting app code: follow a reviewed forward fix or database recovery plan; do not delete migration records or restore a database without assessing data loss and recent writes. Reverify smoke tests, record the incident privately, and resume releases only after maintainer approval. Maintain a periodic backup/restore drill in a non-production environment.

References: [Prisma ORM v6 migration deployment](https://www.prisma.io/docs/orm/v6/prisma-client/deployment/deploy-database-changes-with-prisma-migrate), [Vercel deployments](https://vercel.com/docs/deployments).
