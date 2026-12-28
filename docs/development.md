# Local development

## Baseline and prerequisites

The checked-in stack is Next.js 15.5.31, React 19.1, TypeScript 5.9, Tailwind CSS 4.1, Prisma ORM 6.16 and PostgreSQL. See [package.json](../package.json) and the lockfile for exact installed versions. Use pnpm only; commit its lockfile alongside dependency changes. Use a compatible supported Node LTS (recommended Node 22; verify the version against CI/hosting when introduced). A Node/pnpm version pin is proposed, not currently defined. A disposable PostgreSQL instance and Git are required. Never connect local development to production.

## Setup

```bash
git clone https://github.com/mohammad-ali-saberi/FaraIdeh.git
cd FaraIdeh
git switch develop
pnpm install --frozen-lockfile
cp .env.example .env
```

Create a dedicated local database and database user. Set the connection string in .env and generate a unique secret, e.g. `openssl rand -hex 32`. The example values in the repository are placeholders, never production credentials. Then:

```bash
pnpm exec prisma validate
pnpm exec prisma migrate dev
pnpm exec prisma generate
# Optional: set SEED_ADMIN_USERNAME and SEED_ADMIN_PASSWORD first
pnpm exec prisma db seed
pnpm dev
```

Visit http://localhost:3000. Prisma's migration history is PostgreSQL; a SQLite URL is invalid here. If a command proposes resetting a database, stop and verify that it is an expendable local database before proceeding. Do not use production credentials to make setup work.

## Environment contract

| Name                                     | Scope                    | Purpose                                                             |
| ---------------------------------------- | ------------------------ | ------------------------------------------------------------------- |
| DATABASE_URL                             | Server only              | PostgreSQL connection string                                        |
| JWT_SECRET                               | Server only              | Unique high-entropy signing secret; required                        |
| NEXT_PUBLIC_SITE_URL                     | Public                   | Canonical site origin without trailing slash                        |
| NODE_ENV                                 | Framework-managed        | Development / production runtime; avoid overriding hosting defaults |
| BASEPATH                                 | Optional config          | Must match deployed subpath, normally unset                         |
| SEED_ADMIN_USERNAME, SEED_ADMIN_PASSWORD | Optional local bootstrap | Needed only for explicit seed                                       |
| SEED_ADMIN_EMAIL, SEED_ADMIN_FULLNAME    | Optional local bootstrap | Seed metadata                                                       |

Keep .env and other environment files out of Git; only .env.example is tracked. Never put secrets in NEXT*PUBLIC* variables, screenshots, test output or PR descriptions. Use different values in development, preview and production.

## Agent-assisted development and review

The project's eight installed agent skills and their exact upstream revisions and integrity hashes are recorded in [skills-lock.json](../skills-lock.json). Restore the pinned skills through the same agent-skills installer in the local environment. The installed `.agents/` and `.claude/` directories (which may contain duplicate links or machine-local settings) are intentionally not versioned.

| Skills                                                       | Use                                                             |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| `frontend-design`, `ui-ux-pro-max`, `web-design-guidelines`  | UI design, interaction, responsive and accessibility review     |
| `vercel-react-best-practices`, `vercel-composition-patterns` | React/Next.js performance and component design                  |
| `systematic-debugging`, `webapp-testing`                     | Root-cause investigation, browser testing and regression checks |
| `security-best-practices`                                    | Framework-specific security review and secure implementation    |

Apply the relevant skills alongside the existing design system and quality gates; recommendations must not override approved interface decisions. Review and commit updates to `skills-lock.json` separately from runtime code.

## Commands

| Command                                                | Purpose                                              |
| ------------------------------------------------------ | ---------------------------------------------------- |
| pnpm dev                                               | Development server                                   |
| pnpm lint                                              | ESLint                                               |
| pnpm typecheck                                         | TypeScript no emit                                   |
| pnpm format                                            | Prettier writes changes; review resulting diff       |
| pnpm exec prettier --check .                           | Non-writing format check (may reveal existing drift) |
| pnpm build                                             | Production build, using non-production environment   |
| pnpm start                                             | Serve production build locally                       |
| pnpm exec prisma studio                                | Inspect only the configured local database           |
| pnpm exec prisma migrate dev --name descriptive_change | Create/apply local migration                         |
| pnpm exec prisma migrate status                        | Inspect migration status                             |

Husky hooks are installed by the prepare script and Prisma Client by postinstall. Run `pnpm test:auth` for the authorization regression suite and `pnpm test:showcase` for project data and link validation. See the [quality guide](quality.md) for the manual checks and proposed automation.

## Editing database and dependencies

Make schema and migration changes together; inspect generated SQL, test from a fresh database and from a representative previous schema with synthetic records. Never edit applied migration history or use migrate dev/reset/db push on production. Lockfile changes are intentional, reviewed, and scoped. Run lint, typecheck, build and smoke tests for dependency upgrades. Do not install duplicate libraries for functionality already available in the stack.

Reference: [Prisma v6 development and production workflows](https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/development-and-production).
