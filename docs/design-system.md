# FaraIdeh Design System — v1.0

**Baseline:** current FaraIdeh website code. **Status:** phase 1 adopted in code; no new theme or deliberate visual redesign. The existing blue/orange identity, Persian typography, photography, decorative illustrations and rounded cards stay intact. New work follows these rules; update remaining legacy screens incrementally, without changing the visual baseline.

## 1. Design foundations

The token source is [globals.css](../src/app/globals.css), using Tailwind CSS v4's `@theme`. Use its named classes rather than repeating hex literals. Values labeled **observed** are already in source. Values labeled **proposed** are standards for subsequent implementation, not available CSS utilities yet.

### Brand and semantic color

| Purpose            | Existing token / source                         | Value          | Rule                                           |
| ------------------ | ----------------------------------------------- | -------------- | ---------------------------------------------- |
| Brand primary      | `bg-primary`, `text-primary`                    | #0A2FB6        | Primary action, links, active states           |
| Bright blue        | `text-text-primary`                             | #0217FC        | Accent / active marker, not a second primary   |
| Brand orange       | `bg-orange`                                     | #FF6300        | Marketing CTA / emphasis                       |
| CTA icon surface   | `bg-cta-icon`                                   | #FF8030        | Split CTA icon area                            |
| CTA large surface  | `bg-cta-surface`                                | #2E58D1        | Promotional callout                            |
| Heading ink        | `text-ink` (legacy: `text-text-services-about`) | #16205F        | Headings and priority text                     |
| Link / neutral ink | `text-text-link`                                | #343434        | Neutral body copy and secondary links          |
| Section heading    | `text-ink-muted`                                | #4D5E80        | Section heading / proposed readable muted copy |
| Description        | `text-text-description`                         | #7D8FB3        | Existing muted style; see contrast limits      |
| Information        | `text-text-information`                         | #ACACAC        | Decorative / supplemental only                 |
| Light text         | `text-text`                                     | #BCBCBC        | Muted copy on sufficiently dark background     |
| White surface      | Tailwind white                                  | #FFFFFF        | Main cards, navigation, inputs                 |
| Dashboard canvas   | `bg-surface-muted`                              | #F6F7FB        | Admin background                               |
| Decorative word    | `text-decorative-ink`                           | #F7F8FB        | Decoration only                                |
| Card border        | `border-border-subtle`                          | #E9EEF7        | Hairline card edge                             |
| Tag background     | `bg-tag-surface`                                | #F5F8FD        | Technology labels                              |
| Tag border         | `border-tag-border`                             | #E8EEF8        | Subtle outlines                                |
| Hero overlay       | `bg-hero-overlay/75`                            | #070707 at 75% | Readable content over photography              |

**Additional adopted tokens:** `bg-cta-icon-hover` (#E67329), `text-meta-muted` (#ADB8CC), `text-meta-ink` (#6B7A99), `border-divider` (#E6ECF5), `shadow-control-shadow` (#EDEFF1), `border-control-disabled-border` (#BEBEBE), `border-cta-depth-border` (#A33F00), and `bg-cover-surface` (#EEF4FF). Section-label color pairs live in the static `--color-section-label-*` tokens and are consumed by SmallLabel.

**Future proposals (not implemented):** semantic action/focus/surface aliases, a stronger orange (#C2410C) for white text if needed, and status inks (success #166534, error #B91C1C, warning #92400E, informational #0A2FB6). Review contrast and appearance before changing any value.

### Contrast and state

Target WCAG 2.2 AA. Contrast for normal text must reach 4.5:1; large text 3:1. Calculated against white (solid, not translucent) brand primary ≈10.02:1, heading ink ≈14.94:1, section heading ≈6.50:1, current description ≈3.25:1, light gray ≈1.9:1, and white on orange ≈2.98:1. Therefore muted grays must not carry essential text on white; use #4D5E80 for readable descriptions. Preserve #FF6300 as a brand accent, but propose dark navy text on it (≈5:1) or a darker orange variant for text-bearing white CTAs. Recheck rendered backgrounds, opacity and focus rings. Do not rely only on color for statuses. The adoption phase preserves the original color and font values. Contrast improvements are separate, reviewable visual changes.

## 2. Typography and writing

Fonts are loaded with `next/font/local` in [root layout](../src/app/layout.tsx). Use `font-iranYekan` for Persian labels, headings and body; `font-yekanBakhFaNum` for displayed metrics, dates and numeric values. Both define 300–900 weights. Use real semantic HTML independently of the visual size. Do not introduce a third font without approval. Verify license permission before distributing or embedding fonts in new assets.

| Role                             | Mobile  | Wide screen | Weight  | Line height          |
| -------------------------------- | ------- | ----------- | ------- | -------------------- |
| Hero H1 (observed)               | 24px    | 48px        | 800     | relaxed / 64px at lg |
| Section H2 (observed LargeLabel) | 14–24px | 30px at xl  | 900     | comfortable          |
| Card H3 (observed)               | 18px    | 20px at sm  | 800     | normal               |
| Body (proposed default)          | 14px    | 16px        | 400–500 | 24–28px              |
| Label / metadata (proposed)      | 12px    | 14px        | 500–700 | 18–22px              |
| Primary action (observed)        | 14px    | 16px        | 600     | normal               |

One meaningful H1 per page, then H2/H3 in order. In `LargeLabel`, the English decorative word is aria-hidden and only the Persian heading is semantic. Keep language Persian for end users; use Latin direction for code, URL, email and technical identifiers when necessary. Normalize and validate numeric inputs separately; store raw canonical values rather than localized display strings.

## 3. Spacing, layout, responsive behavior

**Project gallery invariant.** Keep the existing [project list](../src/views/global/projects/Projects.tsx) and [home gallery](../src/views/global/home/Projects.tsx) staggered. At `lg` and above, use three RTL columns with start offsets of 4rem, 0 and 7rem from right to left, 2.5rem gaps and natural card heights. Below `lg`, keep the original single-column order. Preserve the current cover, arrow, radii and hover treatment even with sparse results. See [project showcase](project-showcase.md) for the restored hero, compact image-only banner using the original Container, and detail navigation. Keep public view counts hidden while preserving the original card design. Apply the requested ExtraBold correction only to newly introduced showcase styles; leave global font definitions and existing components unchanged. The detail page uses the same Container, a two-column RTL introduction and compact image gallery (maximum 520px), stacked on mobile; use the muted section background for project details and the shared CTA blue surface with a white/orange split action. All project cards navigate internally before optional external links.

Use Tailwind's spacing scale (4px base): 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96px. Avoid unrelated arbitrary values; use exceptions only when matching the baseline. `Container` implements `container mx-auto px-4 sm:px-6 lg:px-8`: 16/24/32px horizontal padding. Use it for standard site sections. Cards use p-3 (12px) and content px-2/pt-5/pb-7 (8/20/28px); section rhythm uses mt-16/lg:mt-24 (64/96px) in the existing order callout.

| Breakpoint  | Width  |
| ----------- | ------ |
| xs (custom) | 360px  |
| sm          | 640px  |
| md          | 768px  |
| lg          | 1024px |
| xl          | 1280px |
| 2xl         | 1536px |

Mobile-first: start with one column, move to two at md and three at lg for content collections (as in BlogCard). Check 360, 640, 768, 1024, 1280, 1536 and 320px for narrow overflow. Preserve Persian RTL reading order; current code uses `.rtl` and `.ltr`; prefer logical start/end spacing for new reusable components. Set explicit direction on mixed-language sections. Avoid text clipping, horizontal scroll and keyboard-inaccessible navigation.

## 4. Shape, borders, elevation and motion

| Element                   | Current baseline                                               |
| ------------------------- | -------------------------------------------------------------- |
| Normal CTA / nav          | rounded / rounded-md (4–6px)                                   |
| Input / standard controls | rounded-lg (8px)                                               |
| Modal / callout           | rounded-2xl (16px)                                             |
| Content card shell        | `rounded-content-card` (26px)                                  |
| Card clickable container  | `rounded-content-link` (22px)                                  |
| Card cover                | `rounded-content-cover` (18px); `aspect-content-cover` (16:10) |
| Badge / circular arrow    | rounded-full                                                   |

Cards share `shadow-content-card`, a subtle layered shadow: `0 1px 2px rgba(16,24,40,.04), 0 14px 34px -20px rgba(16,24,40,.25)`. Hover border becomes primary/30 and shadow deepens (`shadow-content-card-hover`; the team variant retains `shadow-content-card-hover-soft`); translate up 6px, cover scales to 1.06 over 700ms. Forms use lighter shadow color `shadow-control-shadow` (#EDEFF1). Modals use backdrop blur and scale/opacity animation. Observed durations: controls 200–300ms, card 500ms, cover 700ms; modal 200–250ms. Prefer color/opacity/transform transitions and reduced-motion variants; avoid hover-only functionality. These timing recipes are visual baseline, not a requirement to animate everything.

## 5. Component catalogue

| Component / source                                                                                                     | Purpose                                       | Standard                                                                              |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------- |
| [Container](../src/components/Container.tsx)                                                                           | Standard page width                           | Consistent responsive padding                                                         |
| [Header](../src/components/Header.tsx), [Navbar](../src/components/Navbar.tsx), [Footer](../src/components/Footer.tsx) | Public navigation                             | Current page, responsive menu, consistent logo and accessible links                   |
| [SplitCtaLink](../src/components/ui/SplitCtaLink.tsx)                                                                  | Shared marketing navigation CTA               | Hero/order variants preserve their existing responsive layout                         |
| [ContentCard](../src/components/ui/ContentCard.tsx)                                                                    | Reusable content-card shell and style recipes | Project/blog/team variants retain different layouts and hover shadows                 |
| [PlaceAnOrder](../src/components/PlaceAnOrder.tsx)                                                                     | Marketing callout + orange split CTA          | One primary CTA per section; use link for navigation, button for action               |
| [LargeLabel](../src/components/LargeLabel.tsx)                                                                         | Section heading                               | Decorative English word hidden from assistive tech                                    |
| [SmallLabel](../src/components/SmallLabel.tsx)                                                                         | Tag/status                                    | Pill shape, readable label; no color-only meaning                                     |
| [Input](../src/components/Input.tsx)                                                                                   | Floating-label form field                     | Label connected to field; focus, disabled, invalid, required, helper and error states |
| [Switch](../src/components/Switch.tsx)                                                                                 | Boolean field                                 | Accessible name + state, keyboard access, disabled state                              |
| [Modal](../src/components/Modal.tsx)                                                                                   | Detail / confirm dialog                       | sm/md/lg/xl widths; keyboard focus trap, Escape, focus restore, accessible name       |
| [Toast](../src/components/Toast.tsx)                                                                                   | Success/error feedback                        | Polite status / assertive error, close button; never sole source of critical feedback |
| [ProjectCard](../src/views/global/projects/ProjectCard.tsx), [BlogCard](../src/views/global/blogs/BlogCard.tsx)        | Content cards                                 | 16:10 cover, consistent 26/18px shape, headline, summary, relevant metadata           |
| [WifiLoader](../src/components/WifiLoader.tsx)                                                                         | Existing loading treatment                    | Meaningful loading text; honor reduced motion                                         |
| [Dashboard components](../src/components/dashboard)                                                                    | Admin shell / controls                        | Reuse shared form/status components; compact layouts with readable table headers      |

The right column describes **target behavior**, not a claim every component already satisfies it. For any reusable control provide default, hover, focus-visible, disabled, loading, error and success states where relevant; for content lists provide loading, empty, error and populated states. Prefer 44×44px interactive hit areas as a design target. Ensure dialogs and navigation work by keyboard and screen reader.

## 6. Adoption and remaining implementation rules

- **Button:** the marketing orange split CTA now uses `SplitCtaLink` (hero/order variants). Extract other common variants in future PRs: primary blue; secondary white/neutral; danger red; sizes sm/md/lg; icon-only button with accessible label. Use native button/link semantics.
- **Card (implemented):** use `ContentCard` and `contentCardStyles` for project, blog and team cards. Keep variant-specific structure and metadata with the consuming component. Link to internal content where appropriate; expose external links only where approved for publication.
- **Field:** extend current Input rather than making unrelated versions. Keep validation text linked with aria-describedby and aria-invalid. Use appropriate input type, autocomplete and locale.
- **Badge (implemented):** prefer `SmallLabel` variants `orange`, `blue`, `contact`, or `green`; legacy custom color props remain supported for exceptional cases.
- **Feedback:** standardize Toast/Sonner usage and error presentation before adding new notifications.
- **Illustration:** reuse brand assets in `src/assets/images` and `src/components/icons`. The decorative SVGs are site-owned assets, not a requirement to create new illustrations. Use meaningful alt text for informative images; decorative assets get empty alt or aria-hidden. Use approved images at correct aspect ratio; use Next Image, size hints, responsive media.
- **Handoff:** attach a redacted screenshot of existing and proposed state; specify token names, all relevant states, RTL and mobile behavior, and any new token reason. Update this guide in the UI PR. Maintain a private design source if editable assets are not intended for sharing.
- **No redesign by default:** do not change color palette, type, logo, visual hierarchy or baseline shapes without maintainer approval.

Use the shared components where the existing patterns apply. Keep new tokens in globals.css and avoid introducing another copy of a named value. New component variants should document their supported states and preserve the current design unless a visual change is approved.

Example of current token usage:

```tsx
<button
  type="button"
  className="rounded-lg bg-primary px-5 py-3 font-iranYekan font-semibold text-white focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50"
>
  ثبت
</button>
```

References: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [Tailwind theme variables](https://tailwindcss.com/docs/theme).
