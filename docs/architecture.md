# Architecture and implementation conventions

## Baseline

FaraIdeh is a modular full-stack Next.js App Router application, not a collection of microservices. It renders the public Persian website and an administrative CMS from the same application. PostgreSQL persists content and submissions via Prisma. Avoid adding a separate backend, state manager or UI framework without an approved need.

```mermaid
flowchart TD
  B[Browser] --> R[Next.js App Router]
  R --> V[Views and components]
  R --> Q[Server-only public reads]
  V --> A[Server Actions]
  A --> D[Prisma client]
  Q --> D
  D --> P[(PostgreSQL)]
  A --> C[Cache invalidation]
```

Conceptual data flow, not a production infrastructure diagram.

## Directory ownership

| Directory            | Responsibility                                                      |
| -------------------- | ------------------------------------------------------------------- |
| src/app              | Route groups, layouts, pages, metadata and special files            |
| src/app/(global)     | Public pages: about, blogs, projects, contact, order form, terms    |
| src/app/(auth)       | Authentication views                                                |
| src/app/(dashboard)  | Administration                                                      |
| src/app/actions      | Existing server actions and data-access functions                   |
| src/app/api          | Route handlers (e.g. OG image)                                      |
| src/views            | Route-specific feature UI, divided into global, auth and dashboard  |
| src/components       | Reusable controls, shells, trackers, schema components              |
| src/components/icons | Existing icon and decorative components                             |
| src/features         | Reusable domain-specific roles, schemas, categories                 |
| src/libs             | Prisma, auth, cache tags, site configuration, shared infrastructure |
| src/types            | Typed contracts shared across boundaries                            |
| src/utils            | Small deterministic helpers                                         |
| src/assets           | Source fonts and images                                             |
| public               | Directly served static files                                        |
| prisma               | Schema, ordered migrations, optional seed                           |

The root route is src/app/page.tsx. Do not invent folders or reorganize the whole application just to match an idealized architecture.

## Feature implementation checklist

1. Define the user outcome and acceptance criteria; identify public/admin behavior, data contract, access policy and failure states.
2. Reuse domain types/features, existing views, and the [design system](design-system.md).
3. Add only necessary route/page code. Keep page-level composition thin; place screen-specific UI in views and cross-feature controls in components.
4. Add server-only reads/actions; define Zod schemas and explicit return contracts for new input boundaries.
5. Implement server-side authorization and validation. Use narrowly selected DTOs; do not return complete database records to a client component.
6. Add migration and invalidation as applicable, then tests, error states, metadata and docs.
7. Open PR with evidence and review against [quality gates](quality.md).

## Server/client and data boundaries

Use Server Components by default. Add 'use client' only when state, effects, browser APIs or event handlers require it; keep that boundary as small as possible. Never import Prisma, secrets or server-only modules into a client component. Separate pure server reads from client-callable mutations. For any protected read or write, verify the current identity, active account, role and resource-level permission inside the server entry point before database access. Route middleware and UI visibility are navigation safeguards, not substitutes for authorization.

For administrative entry points, use `requireAdmin()` from `src/libs/auth.ts` before accessing protected data or validating/mutating user-submitted data. The server verifies the signed expiring session token, resolves the account in the database, and requires an active account and matching administrator role. Do not cache authorization decisions globally or trust role claims alone. Use the explicit `adminUserSelect` projection for user records returned to the UI. Public reads and forms have their own access and validation requirements. When adding a privileged entry point, extend the authorization tests (`pnpm test:auth`); test denied requests before database access and legitimate requests using synthetic records.

Use reusable Zod validation in src/features for complex domain inputs. Validate and normalize URLs, IDs, numbers and user input before use; don't trust submitted role, owner or status. A recommended new action result shape is:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; fieldErrors?: Record<string, string[]> };
```

This is a proposed convention, not a replacement for all existing success/message responses in one refactor. Return useful Persian error messages without internal details. Log sanitized context on the server, not raw requests, tokens or personal data.

## Data, cache, and content

The [Prisma schema](../prisma/schema.prisma) is authoritative. User, Blog/BlogView, TeamMember, Project, Order, Achievement, Contact, Slider, Newsletter, PageView, SocialMedia and TermsPage cover current features. JSON columns require runtime shape validation; type assertions alone are not validation. Use transactions for multi-write operations and stable sorting/pagination for lists. Public reads select only explicitly intended fields, filter inactive/unpublished content, and avoid caching personal records.

Current cache helpers live in src/libs/cacheTags.ts and use Next.js public-data cache tags. Reuse the tag for a feature and invalidate it only after a successful content mutation; nearby paths may need revalidation as well. Do not invalidate public content for every analytics event. Define a freshness expectation for each new read. Never cache per-user authorization results or private data globally. Keep data access on the server and minimize client payload.

Public showcases describe approved work without exposing unpublished deliverables, client private data, internal architecture or editable design assets. External source/design/demo links must be approved and available; do not imply an unfinished project is ready to use. Product and portfolio presentation decisions are outside this technical guide.

## Code conventions

- TypeScript strict mode; avoid any, unguarded casts, non-null assertions and duplicated interfaces. Prefer type-only imports when applicable.
- PascalCase React components and types, camelCase functions/files for utilities and actions, UPPER_SNAKE_CASE constants, descriptive nouns for routes.
- Use @/ imports for cross-directory references; co-locate feature-local helpers. Group imports by external, internal, types/assets. No barrel exports solely for style.
- ESLint and Prettier config are authoritative (2 spaces, semicolons, single quotes, 100-column print width, trailing commas). Keep comments about intent, not obvious syntax.
- Keep functions focused, use descriptive names, return early on invalid input, handle failure explicitly. Prefer built-in React/Next capabilities and existing dependencies.
- All user-facing text is Persian; choose explicit direction for mixed content. Canonical slugs and stored IDs remain locale-independent.
- Use Next metadata, siteConfig helpers, and existing structured-data components for public routes. Each new indexable page needs a title, description, correct canonical, social metadata where relevant and sitemap review. Private/admin pages must not be indexed.
- Use ADRs for important changes that affect persistence, architecture, authentication, dependencies or deployment. See [ADR workflow](adr/README.md).

Reference: [Next.js 15 data security](https://nextjs.org/docs/15/app/guides/data-security).
