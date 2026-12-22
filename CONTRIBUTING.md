# Contributing to FaraIdeh

This document is the working agreement for changes to the FaraIdeh website. The repository is public for visibility; changes are accepted only at the maintainer's discretion. Public visibility is not an open-source license. Do not assume permission to redistribute code or assets; obtain authorization from the owner before reuse.

## 1. Choose the right branch

| Branch | Purpose | Base |
| --- | --- | --- |
| `main` | Stable, release-ready website | — |
| `develop` | Integration and review before release | main at initialization |
| `feature/<short-title>` | New functionality | develop |
| `fix/<short-title>` | Bug fix | develop |
| `docs/<short-title>` | Documentation | develop |
| `refactor/<short-title>` | Internal improvement | develop |
| `chore/<short-title>` | Maintenance / tooling | develop |
| `release/<version>` | Optional release stabilization | develop |
| `hotfix/<short-title>` | Urgent production fix | main |

Use lowercase English kebab-case, e.g. `feature/project-showcase`. Do not work directly on protected branches. The active GitHub rules restrict updates to main/develop to repository administrators and block deletion and force pushes. The maintainer may technically bypass the update restriction; the team policy is still PR-first. Do not grant bypass access to a bot or collaborator just to make a PR merge.

## 2. Start and push work

Authorized developers can create branches on the original repository. Others should fork and open a PR toward develop only if the maintainer has invited the contribution. Never ask for another user's credentials.

```bash
git fetch origin
git switch -c feature/project-showcase origin/develop
# Edit and review a focused change.
git status
git diff
git add <changed-file>
git diff --cached
git commit -m "feat(projects): add showcase card"
git push -u origin feature/project-showcase
```

Pull upstream changes into your branch before review: `git fetch origin` then `git merge origin/develop` (use main for a hotfix). If using a fork, configure upstream and fetch upstream instead. Resolve conflicts, rerun checks and push normally. Do not reset shared history, force-push (including force-with-lease), or use --no-verify to skip hooks. If a mistake reached a shared branch, use a revert PR rather than rewriting history.

## 3. Commit messages

Follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) and the actual [commitlint configuration](commitlint.config.cjs). Format:

```text
<type>(<optional-scope>): <imperative summary>

<optional explanation of why / trade-offs>

<optional footer, e.g. Refs: #123>
```

Use a lowercase, concise English subject without a final period; aim for 72 characters or fewer. Keep commits atomic and never mix unrelated changes. The supported types are:

| Type | Use |
| --- | --- |
| feat | New behavior |
| fix | Bug fix |
| docs | Documentation only |
| style | Formatting, no behavior changes |
| refactor | Restructure without behavior change |
| perf | Measurable performance improvement |
| test | Tests |
| build | Build system/dependency changes |
| ci | CI workflow |
| chore | Maintenance not covered above |
| revert | Undo a previous commit |

Prefer scopes such as `projects`, `blogs`, `auth`, `admin`, `ui`, `db`, `seo`, `docs`. Examples:

- `feat(projects): add gallery navigation`
- `fix(contact): validate phone input`
- `docs: document design tokens`
- `refactor(ui): extract shared card styles`
- `ci: add lint and typecheck workflow`

Use `feat(api)!: change response shape` with a `BREAKING CHANGE:` footer explaining the migration when applicable. Do not fabricate issues or authors. Husky runs lint-staged and typecheck before local commits, and commitlint on commit messages. Hooks do not run for every GitHub/API commit; therefore review checks are also required.

## 4. Pull request

1. Open a draft while work is incomplete, then mark ready when checks pass.
2. Target develop for normal work; target main only for release/hotfix.
3. Use a Conventional Commit-style PR title; state purpose, changes, scope exclusions, validation and any migration or rollback.
4. Link a real issue when one exists. Add before/after images for UI changes using demo data. Never paste credentials, private user data or unreleased product assets in a public PR.
5. Address review feedback and resolve conversations. Only the maintainer decides whether to merge.
6. Follow [the PR checklist](.github/pull_request_template.md) and [quality gates](docs/quality.md). If a required check cannot be run, document why and do not claim success.

## 5. Merge, release and cleanup

- Prefer **Squash and merge** for short-lived feature/fix/docs/refactor branches into develop; verify the final squash title follows the commit convention.
- For develop → main releases, prefer **Create a merge commit** to retain ancestry across the two long-lived branches and avoid repeatedly squashing the same changes. Use a descriptive release PR title; GitHub-generated merge commits are not subject to local commitlint.
- For emergency hotfixes, PR into main, verify the deployment, and open a follow-up main → develop sync PR so the fix is not lost.
- Never merge your own work without the maintainer's explicit acceptance. A solo maintainer may self-review using the checklist, but should record it; do not impose an impossible mandatory second reviewer until the team expands.
- After merge, delete only the short-lived branch after confirming the source commit is included. Never delete main or develop.
- Proposed release naming: SemVer tags `vMAJOR.MINOR.PATCH` after the release succeeds, with human-readable highlights, fixes, breaking changes and migration notes. No retroactive tags required.
- Revert through a new PR (including appropriate merge-parent handling for a merge commit), and coordinate database changes separately. See [release runbook](docs/deployment.md).

The PR-only and quality gates above are team policy; not all are enforced by GitHub today. Any future changes to repository rules, CI or merge settings need maintainer approval.

## More resources

- [Documentation index](docs/README.md)
- [Design system](docs/design-system.md)
- [Security reporting](SECURITY.md)
