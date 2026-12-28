# Quality gates and definition of done

## Observed tooling

- ESLint (Next core-web-vitals and TypeScript config), Prettier, TypeScript strict mode.
- Husky pre-commit runs lint-staged and pnpm typecheck; commit-msg runs commitlint.
- The repository defines `pnpm test:auth` for admin security and `pnpm test:showcase` for project detail data selection, media filtering, and external link validation. The default tests use synthetic records and mocked framework or database access. Set `LOGIN_RATE_LIMIT_TEST_DATABASE_URL` to an explicitly disposable PostgreSQL database to include the concurrency tests for login throttling. The test creates and drops a uniquely named schema.
- Set `ADMIN_SESSION_TEST_DATABASE_URL` to a disposable PostgreSQL database when running `pnpm test:auth` to verify session expiry and revocation, MFA and recovery, reauthentication, and audit events across two Prisma clients. The test creates and drops its own uniquely named schema.
- The [Admin security workflow](../.github/workflows/admin-security.yml) runs on pull requests and on pushes to `main` and `develop`. It applies migrations, checks types, and runs `pnpm test:auth` with both database suites enabled against its own PostgreSQL service.

## Every PR

Run the following from the repository root against a disposable local/preview environment. For a docs-only PR, check Markdown links, commands, code references and diff scope; full application execution can be marked not applicable when runtime code and config are unchanged.

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test:auth
pnpm test:showcase
pnpm exec prettier --check .
pnpm build
```

If existing formatting drift blocks a full check, report the baseline and format only the files in scope; don't mass-format unrelated files. See [setup](development.md) for prerequisites. Never report a check as passed without actually running it. Fix failures introduced by the PR. A maintainer may explicitly document a temporary baseline exception; do not silently bypass it.

## Manual acceptance matrix

| Area           | Minimum checks                                                                                                                                              |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public routes  | Home, about, projects, blogs/blog detail, contact, order form and terms load; navigation/back work; empty content handled                                   |
| Projects/blogs | Active/published visibility, filtering, approved images/links, missing item state, view counters and cache refresh after edits                              |
| Submissions    | Valid form, missing/invalid input, server failure, pending state, no duplicate submits, confirmation in Persian                                             |
| Admin/auth     | Authorized login/logout; anonymous and wrong-role access denied; protected CRUD and validation; confirm destructive actions                                 |
| Accessibility  | Semantic headings, visible focus, Tab/Shift+Tab, accessible controls and dialogs, labeled fields/errors, contrast, reduced motion; screen reader spot check |
| Responsive UI  | 320/360/640/768/1024/1280/1536px; RTL/mixed-language content; no clipping/horizontal overflow; mobile touch controls                                        |
| SEO            | Correct title/description, canonical and OG; sitemap/robots reviewed; private paths excluded                                                                |
| Performance    | Image sizes/optimization, no unnecessary client boundary or request waterfall; review Lighthouse and compare relevant baseline                              |
| Database       | Migration reviewed and tested; existing data preserved; rollback/recovery plan                                                                              |

Suggested accessibility target: WCAG 2.2 AA; suggested performance targets for representative public pages on real traffic (75th percentile): LCP ≤2.5s, INP ≤200ms, CLS ≤0.1. These are targets, not current measured claims. Use lab data as a regression signal, not a substitute for field data.

## Remaining automated tests (separate PRs)

1. Add unit tests for pure URL/phone/date helpers, Zod schemas and domain rules (Vitest or equivalent, choose and pin in a dedicated PR).
2. Add integration tests for validation, authorization, public filters, mutations/invalidation, and migrations with an isolated PostgreSQL database and synthetic seed records.
3. Add Playwright end-to-end smoke tests for public navigation, contact/order success/failure and admin login/access boundaries, including keyboard interaction.
4. Add a lightweight accessibility check (e.g. axe integration) for representative pages; preserve manual checks.
5. Add GitHub Actions workflow with pinned runtime/package manager, read-only minimum permissions, locked install, format/lint/typecheck, commit/PR convention validation, isolated DB migration, tests and build. On fork PRs never expose deployment secrets or execute untrusted code in a privileged context.
6. After stable runs, the maintainer can require the proven checks on protected branches. Do not require non-existent check names or alter existing rules in a docs-only PR.

## Definition of done

- Acceptance criteria demonstrably met and UI uses existing design-system components/tokens.
- Successful relevant checks recorded; no unexplained failure.
- Access and data validation reviewed; sensitive content does not leave server/private environments.
- Migration, cache, SEO, accessibility and responsive effects evaluated as relevant.
- Documentation updated, review feedback addressed, and maintainer accepts the PR.
- Preview or release verification performed when applicable; rollback path understood.
