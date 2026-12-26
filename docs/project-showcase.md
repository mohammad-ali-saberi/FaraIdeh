# Project showcase

FI-03 is the design and implementation plan for the portfolio. The maintainer requested restoration of the original list design. Keep the existing hero, margins, cards, and staggered arrangement; insert a compact image-only banner slider. Every project card opens its internal case study first. The redesigned detail page is ready for local design review.

## Delivery sequence

| Stage   | Deliverable                                   | Acceptance check                                                                                                                                                                                         |
| ------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FI-03.1 | Listing design and the relevant part of FI-07 | Check the restored hero, original margins, compact image banner slider, filters and original gallery without visible view counts on mobile and desktop.                                                  |
| FI-03.2 | Case study design                             | A visitor can explain the problem, the team's contribution and the real outcome without opening any external resources. Review both screens before schema or application changes.                        |
| FI-03.3 | Data model and migration                      | Rehearse the backfill and rollback on disposable data. Verify unique slugs and review previously active entries before publication.                                                                      |
| FI-03.4 | Admin editing and preview                     | Only an authorized editor can change, preview, order or publish entries. Check validation and authorization on the server from the first implementation.                                                 |
| FI-03.5 | Public routes and inquiry flow                | Both gallery entry points open the corresponding internal case study. External links appear only on the detail page. Returning restores category; position and inquiry attribution remain separate work. |
| FI-03.6 | Publication and file review                   | Verify the same field allowlist across responses, images, caches, metadata and sitemap. Exercise withdrawal and draft isolation.                                                                         |
| FI-03.7 | Verification and release                      | Record responsive, accessibility, performance, SEO and integration results. Review the preview before a separately approved release.                                                                     |
| FI-04   | Portfolio content                             | Verify the text, contributors, evidence and image rights per project before enabling it. Keep first-party products separate.                                                                             |

## FI-03.1 · Portfolio listing

1. Restore the original HeroSection, including its text, images, decorations and existing Container spacing. Follow the existing [design system](design-system.md) without global font changes.
2. Keep the [category keys](../src/features/projects/categories.ts) and shareable category URLs. Allow horizontal scrolling within the filter strip on small screens. Make the selected state readable and keyboard accessible. Use the existing categories until a change is approved.
3. Insert an image-only banner slider immediately below the hero and above the filters. Use the existing Container, a responsive 110–230px height, automatic advancement every 1.5 seconds, swipe, centered clickable minimalist pagination, and an accessible play/pause control without navigation arrows. Pause on keyboard focus, pointer hover, and reduced-motion preference. Keep it independent of the category filter and About slider. Manage approved image URLs in `/admin/slider?section=projects`. Wide images around 6:1 are recommended. Banners are stored independently in `ProjectBanner`, with add, delete, activate/deactivate, and stable display order. Only active banners are shown; an empty configured collection hides the slider. During database unavailability or before migration, development may display up to three existing covers as a temporary preview; production hides unavailable banners.
4. Preserve [columnize](../src/utils/columnize.ts), the current [ProjectCard](../src/views/global/projects/ProjectCard.tsx) geometry and the [home layout](../src/views/global/home/Projects.tsx). At 1024px and above, distribute entries round-robin in three columns from the right. Start offsets are 64 / 0 / 112px at the default root size, with 40px gaps. Keep natural heights, the 16:10 cover, existing year treatment when known, typography, tags, circular arrow and hover behavior. Do not rebalance sparse rows, align the tops or introduce a two-column breakpoint.
5. Below 1024px, stack in source order. The whole card links to the internal case study in the same tab, regardless of whether an external URL exists. Retain focus visibility. Remove the public view-count badge; preserve the stored counts and tracking. Do not add status or draft badges to cards. Use the detail page for extended metadata.
6. Check zero, one, two, three and six entries. Distinguish an empty portfolio from an empty category. No blank banner placeholder, overflow or inactive record should appear.

## FI-03.2 · Case study

The maintainer approved a layout redesign inspired by the Contact page. Use the same reusable detail template for all projects, with introduction on the right and a compact gallery on the left on desktop; stack them in source order on mobile. Do not give one project a dedicated layout. The same case-study template must support mobile apps, websites and UI/UX work; images, metadata, sections and links vary by approved content. Banner selection is independent of the template.

At `/projects/[slug]`, provide a return link, category, project name, concise introduction and known metadata. Use a bounded 520px gallery with a selected image, scrollable thumbnails, captions and optional native-dialog zoom. Keep the selected image contained, without an oversized full-width cover. Do not display publication-availability labels; describe a prototype without advertising it as a service. Show known year, client and credited roles only when confirmed and approved.

Follow the summary with the problem, approach, delivered scope and verified outcome. Pair two or three approved, captioned examples with short explanations of user-facing capabilities. Label illustrative mockups. Include the relevant stack, team and optional approved links. Omit empty sections and unsubstantiated results. Use a compact blue brand callout with the existing decorative asset, a white split action and orange accent. Link to the existing order flow; project attribution is a later stage. Never imply a prototype can be downloaded, run or purchased.

### Local design review

- Review the revised listing directly at `/projects`. It reads the existing active project records and restores the original hero, filters, card styling and staggered grid. The only new listing element is the compact image banner slider. The Dero draft is appended only in development when it is not already represented.
- `/projects/[slug]` renders the reusable `ProjectShowcase` template with its optional keyboard-accessible gallery. Existing records currently use `project-{id}` paths pending the stable-slug migration. Both homepage and listing link internally. Detail reads select only active records and load the configured project photos; invalid or duplicate media are omitted. The existing single `projectLink` is classified as a website, GitHub or Figma URL and shown only when valid. The template supports multiple typed links, but independent link fields, narrative, captions and credits for database records need the subsequent admin/data-model stage. The existing database schema is unchanged.
- The standalone `/projects/preview` route remains available in development for offline review. Its illustrative records and the local Dero draft are excluded from production routes and structured listing data. No schema change or project insert is needed for design review. Local project page analytics are skipped; detail-view attribution and consistent admin statistics still need the FI-03 implementation.
- Project art in the illustrative records is explicitly labeled as conceptual. Verify individual assets and content before any public release. Do not expose original design files or private links. The Dero review record includes the owner-provided public GitHub link.

### Local verification for the redesigned showcase

- `pnpm typecheck`, targeted ESLint, `pnpm test:showcase` (3 tests) and `pnpm test:auth` (368 tests) passed.
- Chromium development preview passed at 320, 375, 1024 and 1536px with no horizontal page overflow. Tested thumbnail selection, lightbox next/previous, Escape and focus restore, internal project navigation and return link, and single-image/no-link rendering.
- Public database integration, independent link fields, final media approval and production deployment remain pending. No database migration or release was performed in this design review.

## FI-03.3–FI-03.6 · Editing and publication

Project banners: the additive migration `20261224124000_add_project_banners` creates only the independent `ProjectBanner` table and index, so existing About slides remain untouched. The new server actions check the signed session and active admin role in the database on every write. Accept direct HTTPS image URLs and load remotely hosted admin banners in the browser without server-side URL fetching. Create, delete and activation invalidate `/projects` and `/admin/slider`. The migration is approved by the maintainer but pending: Prisma could not connect to `db.prisma.io:5432` (P1001); local Prisma Client generation also encountered a locked Windows engine file (EPERM). Stop the dev server before regenerating, check migration status and deploy only when the intended migration is the sole pending migration. The local authorization regression suite includes banner permissions, active-only public reads, and URL validation; real database migration and CRUD smoke tests remain pending.

Keep the release state (draft, published or withdrawn), project status and disclosure level independent. Default new items to draft and private. Keep approved live content separate from pending edits. Extend the existing project data with a stable slug, summary, narrative, outcomes, credits, gallery captions and alt text, typed links, ordering, project banner configuration and SEO fields. Preserve legacy IDs and existing references. Back up before migration and rehearse restoring the previous version.

| Disclosure level | Eligible public content                                                                    | Exclusions                                                               |
| ---------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Public           | Approved description, selected derivatives, stack, credits and separately approved links   | No raw assets, private data or implicit client consent                   |
| Limited          | Approved summary and selected derivatives, optional approved stack and credits             | No outbound URLs or executable downloads                                 |
| Confidential     | Hidden by default. A separately approved anonymous summary may be published independently. | No identifying metadata, original slug, screens, links, stack or credits |

Validate roles, identifiers, publish transitions, media and link types on the server. Provide a private preview of the exact public fields, reorder controls, project banner ordering and placement, and per-link approval for websites, demos, repositories and view-only design previews. Verify the destination's actual permissions. An omitted link does not change access to a public repository.

Store originals privately. Expose only approved derivatives with synthetic data and optional subtle branding. Keep private URLs out of client props, HTML, social previews, image optimization and static output. Public images can be captured. Keep browser context menus and text selection usable. On withdrawal, invalidate listing, detail and metadata caches and exclude the item from discovery. A direct request for unpublished material must return no project data.

Report detail views and successful project inquiries separately in admin. Exclude previews and outbound clicks from views. Validate the reference against published projects at submission and keep the order form usable without a reference.

## FI-03.7 · Release evidence

- Compare both gallery entry points at 390, 1023, 1024 and 1440px with varied content lengths. Verify RTL reading order, visible focus, keyboard navigation, readable contrast, captions and alternative text.
- Test direct URLs, refresh, back navigation, unknown slugs, missing media, empty links and withdrawal after a cached visit. Check canonical URLs, social metadata, sitemap and reserved image dimensions.
- Exercise publication levels and authorization with synthetic records in an isolated database. Run the [quality gates](quality.md) and follow the [deployment runbook](deployment.md). Record design review, test evidence and release approval separately.
