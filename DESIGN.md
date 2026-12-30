# Design System Inspired by Airbnb

Airbnb research in sections 1–8 is reference material, not instructions to
recreate its marketplace UI or import its proprietary font. The repository's
shell uses Inter through `--font-ui` in
[`globals.css`](site/src/app/globals.css). For implementation, follow the current
index refinements below, [theme behavior](#10-theme-behavior),
[agent prompts](#11-agent-prompt-guide), and
[TravelEntry authoring](#12-reusable-travelentry-authoring). The repository-specific
[Browser Favicon guidance](#browser-favicon) also remains applicable.

## Journal index refinement

### Shared interface rules

Use the four shared surface tokens for the shell, editor, trip reading surfaces,
and standalone private-trip gate. The light canvas uses Anthropic News's ivory;
the remaining light surfaces and the dark surfaces retain their existing tonal
levels. Use tonal separation rather
than black frames; do not use pure black (`#000`, `#000000`, or equivalent RGB)
in authored interface styles, including shadows and masks. Semantic accent
colors, photography overlays, keyboard focus, and journal annotations remain.

| Layer | Token | Light | Dark L |
|-------|-------|---------|--------|
| Canvas | `--surface-canvas` | `#faf9f5` | 22% |
| Panel | `--surface-panel` | 96% | 24% |
| Raised | `--surface-raised` | 98% | 26% |
| Control | `--surface-control` | 100% | 28% |

Input focus uses no outline or border highlight: deepen the dual-ring shadow
instead. The outer ring must have at least 3:1 contrast against adjacent surfaces.
Preserve a visible system outline in forced-colors mode, where shadows
are unavailable. Links and buttons retain visible keyboard focus. All authored
font weights, including shorthand declarations, subtract
`--font-weight-reduction` (0 in light mode, **40 weight units** in dark mode).
Static fonts may resolve these requested weights to their nearest available face.
Use `tabular-nums` for stable numbers, `text-wrap: pretty` for body copy, and a
`0.125em` downward optical offset on icons without replacing existing transforms.

Chapter disclosure uses a Grid `0fr` to `1fr` transition, not measured heights.
Collapsed content is inert and hidden from assistive technology; its button
exposes `aria-expanded` and `aria-controls`. Escape closes the menu and restores
focus. Reduced-motion mode removes the transition. Editor page reordering uses
a unit-mass **1200 stiffness / 80 damping** spring, sampled through Web Animations,
with no overshoot; reduced-motion mode reorders immediately. Native drag tracking
remains controlled by the browser.

The site currently has no streaming text, like control, or clipboard-copy
confirmation. Do not add these features merely to demonstrate motion. When
those features are introduced, streaming characters must reveal from `blur(6px)`
to sharp over **120ms**, staggered **30ms** per character; animate only newly
arrived characters, keep accessible text intact, and disable blur/stagger for
reduced motion. Likes must use a unit-mass **380 stiffness / 18 damping** spring
with a small bounce. A successful copy checkmark must reset after **2500ms**;
restart its timer on another successful copy, clear it on unmount, and show
clipboard failures as errors rather than success.

The index uses a personal editorial identity rather than a marketplace wordmark:
Junjie's existing About-page portrait, one localized journal title, and one
supporting line. Trip and editor pages use one sticky header bar with the same
portrait and localized name merged into the back-to-index link (compact back
label on phones) on the left, and one rounded control capsule on the right. On
trip pages with pointer hover, the capsule stays minimized to the Edit icon and
expands on hover or keyboard focus to reveal the theme toggle and locale-aware
language toggle icon (`EN` on Chinese pages, `中` on English pages); touch
devices keep all three 44px controls directly tappable.

The index places the same rounded control capsule right after the year filter on
the filter row. On pointer-hover devices, it stays minimized to the sort button
by default and expands leftward on hover, keyboard focus, or while the sort menu
is open without shifting adjacent filters, revealing the theme toggle,
locale-aware language toggle (`EN` / `中`), gallery/list view toggle, and
direct Edit link; touch devices keep all five 44px controls directly tappable
(wrapping the capsule onto a right-aligned row below the two pickers on phones).
Controls have visible keyboard focus. The sort menu anchors below the capsule
and supports native outside-click and Escape dismissal.

### Unified travel cards

The index pairs a serif masthead with an illustrated flight path and a
postmark spanning the registered travel years. The illustration hides on phones.
Inter remains the interface typeface.

Country buttons show flag emoji, localized names and counts in parentheses. At 1000px and
below a native country picker sits beside the year picker. Use the trip start
year for filtering. Each set of counts reflects the other filter and zero-result
options are disabled. Keep the filters on one row above the gallery. Each picker
resets independently with its All option. The control capsule after the year
filter holds the publication and travel-date sort menu. When adding a
country, include its flag and translations in
[`index-filters.ts`](site/src/lib/index-filters.ts).

Gallery entries have equal prominence, including the first result. Clip each
image to its own rounded, shadowed frame and place the serif title, location
and complete date range directly on the canvas below. Keep gallery photos
square on desktop and 4:3 on phones. Overlay privacy badges on the images.

List mode keeps the centered 1040px column, rounded horizontal cards, inline
privacy labels and subtitles. A 220px-wide photo fills the left edge with a
165px minimum height on desktop. Pad the text by 24px vertically and 28px
horizontally. At 640px and below use a `clamp(88px, 24vw, 116px)` thumbnail and
16px by 12px text padding. Keep keyboard focus visible outside each link and
disable transitions for reduced motion.

### Ambient index palette

The index uses a flat warm ivory canvas in light mode, with warm white cards
and a white control capsule. Dark mode retains its subtle
warm/cool gradients, neutral surfaces, and softer primary text. The broad,
low-opacity gradients fade into the base color down the page.
Photography and red accents are unchanged. These CSS-only palette
surface overrides apply only while `.index-wrap` is present, including viewport margins;
trip pages and the editor use the shared surface tokens. There is no background
animation or additional image download.

| Token / role | Light | Dark |
|--------------|-------|------|
| `--page-background` | `--surface-canvas`, warm ivory | `--surface-canvas`, charcoal |
| `--surface-elevated` (cards, sort menu) | `--surface-raised` | `--surface-raised` |
| `--palette-surface` | `--surface-panel` | `--surface-panel` |
| `--palette-surface-muted` (control capsule, hover menu rows) | `--surface-control` | `--surface-control` |
| `--header-background` (sticky headers) | 96% panel / transparent mix | 96% panel / transparent mix |
| Primary text | `#222222` | `#e8e8e6` |
| `--index-gradient-warm` | none | `rgba(177, 149, 123, 0.07)` |
| `--index-gradient-haze` | none | `rgba(126, 151, 179, 0.09)` |

In dark mode, the warm gradient is a `90% 720px` ellipse anchored at the upper left. The haze
is an `80% 900px` ellipse anchored at `100% 160px`. Neither repeats or moves.
Use these broad washes rather than distinct colored blobs, and keep photographs
untinted. `:root:has(.index-wrap)` scopes the tokens; the dark-theme
`body:has(.index-wrap)` paints the gradients. This also covers the viewport margins and requires no
client-side theme or route effects.

## Phuket reading-flow pilot

Phuket (`phuket-2026`) uses a sequential variation of its published `photo-story`
presentation. Its `axis` setting in `photoStoryLayouts` applies the shared
reading rules on the trip route and in the editor's bilingual previews. Classic,
Field Journal, and other trips retain their existing layouts.

Text and media share a center axis, not a width: Chinese prose is capped at
612px and English at 640px, with 18px body text (17px on phones); full-width
galleries can expand to 960px. Text precedes its photographs rather than being
automatically paired beside them. Single photographs without an authored shape
retain their natural aspect ratio in a column capped at 420px; do not crop the
portrait breakfast or full-table photographs into landscape banners. Existing
narrow galleries remain intimate detail spreads. Three-image grids become a
single column on phones.

The existing cards remain chapter/anchor containers but no longer look like
separate sheets. Chapter headings, prose, notes, and a quiet sticky chapter menu
share the reading column. Theme tokens, fonts, privacy, image zoom, and authored
section IDs are unchanged. No reveal animation or new media is required.

Pacing is authored in the bilingual document: breakfast gets a pause after its
photo; night-market stalls lead into prices and dishes, with the full-table
photograph closing the scene; dive photographs follow the corresponding stages.
All source images and recorded costs remain available in both locales.

## 1. Visual Theme & Atmosphere

Airbnb's website is a warm, photography-forward marketplace that feels like flipping through a travel magazine where every page invites you to book. The light theme operates on a foundation of pure white (`#ffffff`), while the dark theme uses a warm near-black (`#111113`). The iconic Rausch Red (`#ff385c`) — named after Airbnb's first street address — remains the singular brand accent in both themes. The result is a clean canvas where listing photography, category icons, and the red CTA button are the primary sources of color.

The typography uses Airbnb Cereal VF — a custom variable font that's warm and approachable, with rounded terminals that echo the brand's "belong anywhere" philosophy. The font operates in a tight weight range: 500 (medium) for most UI, 600 (semibold) for emphasis, and 700 (bold) for primary headings. Slight negative letter-spacing (-0.18px to -0.44px) on headings creates a cozy, intimate reading experience rather than the compressed efficiency of tech companies.

What distinguishes Airbnb is its palette-based token system (`--palette-*`) and multi-layered shadow approach. The primary card shadow uses a three-layer stack (`rgba(0,0,0,0.02) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 6px, rgba(0,0,0,0.1) 0px 4px 8px`) that creates a subtle, warm lift. Combined with generous border-radius (8px–32px), circular navigation controls (50%), and a category pill bar with horizontal scrolling, the interface feels tactile and inviting — designed for browsing, not commanding.

**Key Characteristics:**
- Adaptive white / warm near-black canvas with Rausch Red (`#ff385c`) as singular brand accent
- Airbnb Cereal VF — custom variable font with warm, rounded terminals
- Palette-based token system (`--palette-*`) for systematic color management
- Three-layer card shadows: border ring + soft blur + stronger blur
- Generous border-radius: 8px buttons, 14px badges, 20px cards, 32px large elements
- Circular navigation controls (50% radius)
- Photography-first listing cards — images are the hero content
- Near-black text (`#222222`) — warm, not cold
- Luxe Purple (`#460479`) and Plus Magenta (`#92174d`) for premium tiers

## 2. Color Palette & Roles

### Primary Brand
- **Rausch Red** (`#ff385c`): `--palette-bg-primary-core`, primary CTA, brand accent, active states
- **Deep Rausch** (`#e00b41`): `--palette-bg-tertiary-core`, pressed/dark variant of brand red
- **Error Red** (`#c13515`): `--palette-text-primary-error`, error text on light
- **Error Dark** (`#b32505`): `--palette-text-secondary-error-hover`, error hover

### Premium Tiers
- **Luxe Purple** (`#460479`): `--palette-bg-primary-luxe`, Airbnb Luxe tier branding
- **Plus Magenta** (`#92174d`): `--palette-bg-primary-plus`, Airbnb Plus tier branding

### Text Scale
- **Near Black** (`#222222`): `--palette-text-primary`, primary text — warm, not cold
- **Focused Gray** (`#3f3f3f`): `--palette-text-focused`, focused state text
- **Secondary Gray** (`#6a6a6a`): Secondary text, descriptions
- **Disabled** (`rgba(0,0,0,0.24)`): `--palette-text-material-disabled`, disabled state
- **Link Disabled** (`#929292`): `--palette-text-link-disabled`, disabled links

### Interactive
- **Legal Blue** (`#428bff`): `--palette-text-legal`, legal links, informational
- **Border Gray** (`#c1c1c1`): Border color for cards and dividers
- **Light Surface** (`#f2f2f2`): Circular navigation buttons, secondary surfaces

### Surface & Shadows
- **Pure White** (`#ffffff`): Page background, card surfaces
- **Dark Canvas** (`#111113`): Dark-theme page background
- **Dark Surface** (`#1c1c1e`): Dark-theme card and editorial surfaces
- **Card Shadow** (`rgba(0,0,0,0.02) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 6px, rgba(0,0,0,0.1) 0px 4px 8px`): Three-layer warm lift
- **Hover Shadow** (`rgba(0,0,0,0.08) 0px 4px 12px`): Button hover elevation

## 3. Typography Rules

### Font Family
- **Primary**: `Airbnb Cereal VF`, fallbacks: `Circular, -apple-system, system-ui, Roboto, Helvetica Neue`
- **OpenType Features**: `"salt"` (stylistic alternates) on specific caption elements

### Hierarchy

| Role | Font | Size | Weight | Line Height | Letter Spacing | Notes |
|------|------|------|--------|-------------|----------------|-------|
| Section Heading | Airbnb Cereal VF | 28px (1.75rem) | 700 | 1.43 | normal | Primary headings |
| Card Heading | Airbnb Cereal VF | 22px (1.38rem) | 600 | 1.18 (tight) | -0.44px | Category/card titles |
| Card Heading Medium | Airbnb Cereal VF | 22px (1.38rem) | 500 | 1.18 (tight) | -0.44px | Lighter variant |
| Sub-heading | Airbnb Cereal VF | 21px (1.31rem) | 700 | 1.43 | normal | Bold sub-headings |
| Feature Title | Airbnb Cereal VF | 20px (1.25rem) | 600 | 1.20 (tight) | -0.18px | Feature headings |
| UI Medium | Airbnb Cereal VF | 16px (1.00rem) | 500 | 1.25 (tight) | normal | Nav, emphasized text |
| UI Semibold | Airbnb Cereal VF | 16px (1.00rem) | 600 | 1.25 (tight) | normal | Strong emphasis |
| Button | Airbnb Cereal VF | 16px (1.00rem) | 500 | 1.25 (tight) | normal | Button labels |
| Body / Link | Airbnb Cereal VF | 14px (0.88rem) | 400 | 1.43 | normal | Standard body |
| Body Medium | Airbnb Cereal VF | 14px (0.88rem) | 500 | 1.29 (tight) | normal | Medium body |
| Caption Salt | Airbnb Cereal VF | 14px (0.88rem) | 600 | 1.43 | normal | `"salt"` feature |
| Small | Airbnb Cereal VF | 13px (0.81rem) | 400 | 1.23 (tight) | normal | Descriptions |
| Tag | Airbnb Cereal VF | 12px (0.75rem) | 400–700 | 1.33 | normal | Tags, prices |
| Badge | Airbnb Cereal VF | 11px (0.69rem) | 600 | 1.18 (tight) | normal | `"salt"` feature |
| Micro Uppercase | Airbnb Cereal VF | 8px (0.50rem) | 700 | 1.25 (tight) | 0.32px | `text-transform: uppercase` |

### Principles
- **Warm weight range**: 500–700 dominate. No weight 300 or 400 for headings — Airbnb's type is always at least medium weight, creating a warm, confident voice.
- **Negative tracking on headings**: -0.18px to -0.44px letter-spacing on display creates intimate, cozy headings rather than cold, compressed ones.
- **"salt" OpenType feature**: Stylistic alternates on specific UI elements (badges, captions) create subtle glyph variations that add visual interest.
- **Variable font precision**: Cereal VF enables continuous weight interpolation, though the design system uses discrete stops at 500, 600, and 700.

## 4. Component Stylings

### Buttons

**Primary Dark**
- Background: `#222222` (near-black, not pure black)
- Text: `#ffffff`
- Padding: 0px 24px
- Radius: 8px
- Hover: transitions to error/brand accent via `var(--accent-bg-error)`
- Focus: `0 0 0 2px var(--palette-grey1000)` ring + scale(0.92)

**Circular Nav**
- Background: `#f2f2f2`
- Text: `#222222`
- Radius: 50% (circle)
- Hover: shadow `rgba(0,0,0,0.08) 0px 4px 12px` + translateX(50%)
- Active: 4px white border ring + focus shadow
- Focus: scale(0.92) shrink animation

### Cards & Containers
- Background: `#ffffff`
- Radius: 14px (badges), 20px (cards/buttons), 32px (large)
- Shadow: `rgba(0,0,0,0.02) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 6px, rgba(0,0,0,0.1) 0px 4px 8px` (three-layer)
- Listing cards: full-width photography on top, details below
- Carousel controls: circular 50% buttons

### Inputs
- Search: `#222222` text
- Focus: `var(--palette-bg-primary-error)` background tint + `0 0 0 2px` ring
- Radius: depends on context (search bar uses pill-like rounding)

### Navigation
- Sticky header using the active theme surface
- Airbnb logo (Rausch Red) left-aligned
- Category filter pills: horizontal scroll below search
- Circular nav controls for carousel navigation
- "Become a Host" text link, avatar/menu right-aligned

### Image Treatment
- Listing photography fills card top with generous height
- Image carousel with dot indicators
- Heart/wishlist icon overlay on images
- 8px–14px radius on contained images

### Browser Favicon
- Use [`site/public/favicon-rounded.png`](site/public/favicon-rounded.png), a 64px circular version of the existing profile illustration with transparent corners.
- Round the image itself, not the page CSS; retain alpha transparency when replacing the asset.
- The root layout and private-trip authentication template share this asset, with paths that work both locally and beneath `/travel-log`.

## 5. Layout Principles

### Spacing System
- Base unit: 8px
- Scale: 2px, 3px, 4px, 6px, 8px, 10px, 11px, 12px, 15px, 16px, 22px, 24px, 32px

### Grid & Container
- Full-width header with centered search
- Category pill bar: horizontal scrollable row
- Listing grid: responsive multi-column (3–5 columns on desktop)
- Full-width footer with link columns

### Whitespace Philosophy
- **Travel-magazine spacing**: Generous vertical padding between sections creates a leisurely browsing pace — you're meant to scroll slowly, like browsing a magazine.
- **Photography density**: Listing cards are packed relatively tightly, but each image is large enough to feel immersive.
- **Search bar prominence**: The search bar gets maximum vertical space in the header — finding your destination is the primary action.

### Border Radius Scale
- Subtle (4px): Small links
- Standard (8px): Buttons, tabs, search elements
- Badge (14px): Status badges, labels
- Card (20px): Feature cards, large buttons
- Large (32px): Large containers, hero elements
- Circle (50%): Nav controls, avatars, icons

## 6. Depth & Elevation

| Level | Treatment | Use |
|-------|-----------|-----|
| Flat (Level 0) | No shadow | Page background, text blocks |
| Card (Level 1) | `rgba(0,0,0,0.02) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 6px, rgba(0,0,0,0.1) 0px 4px 8px` | Listing cards, search bar |
| Hover (Level 2) | `rgba(0,0,0,0.08) 0px 4px 12px` | Button hover, interactive lift |
| Active Focus (Level 3) | `rgb(255,255,255) 0px 0px 0px 4px` + focus ring | Active/focused elements |

**Shadow Philosophy**: Airbnb's three-layer shadow system creates a warm, natural lift. Layer 1 (`0px 0px 0px 1px` at 0.02 opacity) is an ultra-subtle border. Layer 2 (`0px 2px 6px` at 0.04) provides soft ambient shadow. Layer 3 (`0px 4px 8px` at 0.1) adds the primary lift. This graduated approach creates shadows that feel like natural light rather than CSS effects.

## 7. Do's and Don'ts

### Do
- Use `#222222` (warm near-black) for text — never pure `#000000`
- Apply Rausch Red (`#ff385c`) only for primary CTAs and brand moments — it's the singular accent
- Use Airbnb Cereal VF at weight 500–700 — the warm weight range is intentional
- Apply the three-layer card shadow for all elevated surfaces
- Use generous border-radius: 8px for buttons, 20px for cards, 50% for controls
- Use photography as the primary visual content — listings are image-first
- Apply negative letter-spacing (-0.18px to -0.44px) on headings for intimacy
- Use circular (50%) buttons for carousel/navigation controls

### Don't
- Don't use pure black (`#000000`) for text — always `#222222` (warm)
- Don't apply Rausch Red to backgrounds or large surfaces — it's an accent only
- Don't use thin font weights (300, 400) for headings — 500 minimum
- Don't use heavy shadows (>0.1 opacity as primary layer) — keep them warm and graduated
- Don't use sharp corners (0–4px) on cards — the generous rounding (20px+) is core
- Don't introduce additional brand colors beyond the Rausch/Luxe/Plus system
- Don't override the palette token system — use `--palette-*` variables consistently

## 8. Responsive Behavior

### Breakpoints
| Name | Width | Key Changes |
|------|-------|-------------|
| Mobile Small | <375px | Single column, compact search |
| Mobile | 375–550px | Standard mobile listing grid |
| Tablet Small | 550–744px | 2-column listings |
| Tablet | 744–950px | Search bar expansion |
| Desktop Small | 950–1128px | 3-column listings |
| Desktop | 1128–1440px | 4-column grid, full header |
| Large Desktop | 1440–1920px | 5-column grid |
| Ultra-wide | >1920px | Maximum grid width |

*Note: Airbnb has 61 detected breakpoints — one of the most granular responsive systems observed, reflecting their obsession with layout at every possible screen size.*

### Touch Targets
- Circular nav buttons: adequate 50% radius sizing
- Listing cards: full-card tap target on mobile
- Search bar: prominently sized for thumb interaction
- Category pills: horizontally scrollable with generous padding

### Collapsing Strategy
- Listing grid: 5 → 4 → 3 → 2 → 1 columns
- Search: expanded bar → compact bar → overlay
- Category pills: horizontal scroll at all sizes
- Navigation: full header → mobile simplified
- Map: side panel → overlay/toggle

### Image Behavior
- Listing photos: carousel with swipe on mobile
- Responsive image sizing with aspect ratio maintained
- Heart overlay positioned consistently across sizes
- Photo quality adjusts based on viewport

## 9. Trip Inner Pages

For new entries, follow the [reusable TravelEntry authoring guide](#12-reusable-travelentry-authoring)
for the common story order, reading layout, and photo treatment. It applies to
every destination, not just the reference trip. The existing styles below describe
current rendering behavior; documenting the common standard does not itself
migrate already published entries.

Trip detail pages intentionally diverge from the Airbnb-style shell. They use a mobile-editorial travel post aesthetic inspired by Chinese social travel guides:

- **Canvas**: fixed 750px `.card` sections scaled down by `.card-wrap` with `--s = min((100vw - gutter) / 750, 1)` on tablet/desktop. At `max-width: 760px`, transforms are disabled and cards become fluid-width with true mobile type sizes for readability.
- **Background**: page-level warm off-white `#f5f5f0` with flat white cards in light mode; warm near-black `#111113` with `#1c1c1e` cards in dark mode. Cards retain 44px padding and 16px vertical rhythm.
- **Accent**: social-red `#ff2442` for cover tags, day badges, timeline times, and pill tags.
- **Type**: Chinese-first UI/body stack through `--font-sans-cn`; body text is large and readable (26px on the 750px canvas, 1.9 line-height).
- **Images**: rounded 12–16px photo grids, no old scrapbook filters, tape, or tilted frames. Images inside a row are previews with matching frame ratios and centered `object-fit: cover` crops, not natural-size layouts. Keep the source photo unpadded and uncropped so the shared lightbox can display it in full; do not bake letterboxing into the image to fill a preview frame. Captions sit below images in muted gray.
- **Content components**: `.nbox` becomes a yellow-highlight note block, `.rbox.warn` becomes an orange warning block, `.tlwrap` becomes a stacked timeline-card list, and `.route` becomes a chip grid.

Structured trip documents use `TripDocumentRenderer` and the existing class vocabulary. `TripPresentation` applies the published layout without changing the source content or reading order.

### Published trip styles

Each trip can set optional `metadata.style` in its `content.json`. Missing means `classic`; existing entries do not need a migration. The shared style registry supplies the IDs and localized editor labels.

| ID | Label | Composition |
| --- | --- | --- |
| `classic` | Classic / 经典游记 | The original card layout, desktop chapter rails, tablet scaling, and fluid mobile cards. |
| `photo-story` | Photo story / 影像游记 | Wide photography, equal-width desktop prose/photo pairs, centered cover and chapter headings, and compact chapter navigation. The [explicitly scoped reading-flow variation](#presentation-scope-and-reuse) replaces the pairs with sequential blocks. |
| `field-journal` | Field journal / 旅途手记 | A narrower continuous reading column, simple day markers and timelines, compact photo groups, and a quiet desktop chapter rail. |

`TripPresentation.module.css` scopes the alternative layouts using `data-trip-style`. Reuse semantic theme tokens and existing image focus hints. Respect authored cover backgrounds; alternatives use the existing listing cover only when no cover background is authored. Classic retains its original cover treatment.

The owner selects a style in the editor's Overall information section. One published choice applies to both languages and all readers. Selection changes the draft preview only; explicit approval and Publish commit the setting, and the site rebuild makes it visible. Reader pages do not expose a style-setting toolbar or use browser storage to override the published style.

Editor live and bilingual approval previews share the production renderer and presentation inside same-origin, script-disabled frames. Their real viewport widths are 1440px, 900px, and 390px; fitting a frame into the editor does not change its responsive breakpoint. Frame-local chapter navigation, scaling, and lightboxes must not affect the parent editor or another locale frame.
Because native image lazy loading is disabled in script-disabled frames, the
shared preview defers gallery sources and uses each frame's own
`IntersectionObserver` to load images near its visible reading area. The
script-disabled sandbox stays unchanged; full-image lightboxes can resolve the
deferred source even before its thumbnail has loaded.

### Guide-and-essay field journal

Hakone 2026 (`hakone-2026`) explicitly opts into a guide-and-essay variation of
`field-journal`. It reuses the common center-axis reading rules, with a split
text/scene cover, dated daily essays, red-margin practical/background notes,
and a complete shared-spending ledger. A quiet sticky chapter menu replaces the
desktop side rail. Other Field Journal documents retain their published layout.

The Chinese daily essays preserve the source wording in full, interleaved with
the original itinerary and curated, time-matched photographs. Source payment
details move to the final ledger rather than interrupt the story. Scene headings
show itinerary times; individual photo captions show camera capture times and
the matching scene, with clearly labelled itinerary-based ranges where a capture
time is absent.

Supporting photos use equal landscape, 3:4 portrait and square pairs, with a few
two-by-two contact pages for meals and related artworks. Collages always contain
two or four images, never an odd tile count. Compact pairs and contact pages
retain two columns on phones; wider scene-setting images and centered
natural-ratio meals or principal portraits vary the rhythm. Every tile opens its
uncropped original through the existing lightbox. Repeated shots and sunny
comparison material of unconfirmed origin are not included in the curated entry.
The cover uses the supplied lake-torii photograph with a modest, explicit colour
enhancement requested by the author, not a theme-dependent filter.

Structured image assets may provide optional positive integer `width` and
`height` together (up to 20,000 each). The renderer emits these intrinsic
dimensions for original-source images to reserve natural-ratio space while
loading; cropped thumbnails rely on the authored shape. Both site and API
validators support these dimensions without changing the three supported style
IDs.

## 10. Theme Behavior

- The first visit follows `prefers-color-scheme`; the header toggle saves an explicit `light` or `dark` choice in `travel-log-theme`.
- Apply the resolved theme to `data-theme` on `<html>` before first paint. Update `color-scheme` so native controls match.
- Use semantic surface, text, border, note, and warning tokens from `globals.css`; do not add component-specific dark-mode color patches.
- The dark theme lifts the red text accent to `#ff4163` (and editorial red text to `#ff5a70`) for small-text contrast while keeping the same brand hue.
- Theme shell pages, trip content, and the private-journal authentication gate consistently. Do not dim or recolor travel photography.
- Dark-theme text and contextual note colors must meet WCAG AA contrast against their surfaces.

## 11. Agent Prompt Guide

Use these prompts for the current repository, not to reconstruct Airbnb's
search, category, or wishlist UI. Reuse existing classes and semantic tokens
from [`globals.css`](site/src/app/globals.css); keep the journal's portrait,
localized identity, and index dock.

### Quick Color Reference
- Background: `--page-background`
- Card/menu surface: `--surface-elevated`; control capsule: `--surface-control`
- Text: `--palette-text-primary`; secondary: `--palette-text-secondary`
- Brand accent: `--palette-bg-primary-core` (`#ff385c` light, `#ff4163` dark)
- Disabled: `--palette-text-disabled`
- Card/hover shadows: `--ab-shadow-card` / `--ab-shadow-hover`
- Selected control surface: `--palette-surface-muted`
- Radii: `--ab-radius-sm`, `--ab-radius-card`, `--ab-radius-lg`
- Shell font: `--font-ui` (Inter with the existing fallback stack)

Resolve these tokens in the active theme rather than hard-coding light colors.
The [ambient index palette](#ambient-index-palette) overrides them only while
`.index-wrap` is present; do not spread its gradients to trip pages or the editor.

### Example Component Prompts
- "Refine a gallery trip card using `.trip-card`, `.tc-media`, and `.tc-body`: one `--surface-elevated` surface, `--ab-radius-card` (20px), and `--ab-shadow-card`. Photo above text, 1:1 on desktop and 4:3 on phones. Use `--font-ui` (Inter), a 16px/600 title, existing secondary metadata styling, the full authored date range, and an overlaid privacy badge."
- "Refine list mode in its centered 1040px column: one shared card surface, a flush 220px-wide full-height photo with a 165px minimum height on desktop, and quiet inline privacy metadata. On phones use the existing `clamp(88px, 24vw, 116px)` photo width and `16px 12px` text padding. Keep outer clipping; no separate photo rounding, shadow, or inset margin."
- "Maintain the index control capsule right after the year filter. Collapse to the sort button on pointer hover and expand leftward without layout shift on hover, keyboard focus, or when the sort menu is open to show theme, locale-aware language, view toggle, and Edit controls with 44px targets and visible keyboard focus. Touch devices keep all five controls directly tappable. The sort menu anchors below the capsule and dismisses on outside click or Escape."
- "Refine the shared header without replacing its identity: keep the existing portrait and localized journal name, use `--font-ui`, semantic text/surface tokens, and the existing responsive layout."
- "Check both index themes: flat warm ivory in light mode, lifted charcoal with broad low-opacity gradients in dark mode, untinted photographs, and sparse red accents."

### Iteration Guide
1. Start with semantic surfaces in both themes; retain the index-only ambient palette
2. Use `--palette-bg-primary-core` sparingly for accents and active controls
3. Use semantic primary/secondary text tokens; do not force light-theme text colors in dark mode
4. Reuse `--ab-shadow-card` and `--ab-shadow-hover` rather than a fixed light-only shadow stack
5. Keep the existing radius scale: 8px buttons, 20px cards, 50% circular controls
6. Use Inter through `--font-ui` and the existing type scale; do not import Airbnb Cereal VF
7. Keep photography first: gallery photos are 1:1 on desktop and 4:3 on phones; inspect crops, focus states, and reduced motion

## 12. Reusable TravelEntry Authoring

**Scope: every new TravelEntry, in both Chinese and English, regardless of
destination.** This is the common authoring and design standard, not a
Phuket-only guide or a requirement to copy one trip. Use it by default when
creating an entry and when an existing entry is explicitly being redesigned,
unless the user requests a different treatment. [AGENTS.md](AGENTS.md) supplies
the source, upload, privacy, and delivery workflow.

A trip is a continuous first-person editorial story, not a product landing page.
For inner-page decisions, this guide takes precedence over the generic marketplace
examples above. Keep the existing font and semantic theme tokens in
[`globals.css`](site/src/app/globals.css); do not import a new font, visual system,
or animation library. Follow the common design now; the
[implementation notes](#presentation-scope-and-reuse) explain where current code
still needs deliberate wiring. Those limitations do not narrow the design's scope.

### Reading rhythm

Write a small scene at a time: **prose establishes expectation → immediately
relevant photograph(s) → personal reaction or transition**. This is a pacing
tool, not a mandatory three-block template. Avoid rigid pain-point / feature /
proof marketing copy, repeated sales-like headings, and generic destination
recommendations.

Start with a distinctive named cover, then chronological day chapters. Keep the
source's times, prices, mishaps, purchases, disagreements, disappointments, and
first-person reactions. Preserve an expense summary when the note includes
costs. Add transitions only where the note or images support them. A timeline
or route summary should clarify movement, not interpose an entire day's future
events between a paragraph and the photograph it introduces.

Choose the sequence from the actual scene. An arrival can lead into the first
view and an initial impression; a meal can move from choosing dishes and prices
to the table photograph and the verdict; a difficult activity can build through
earlier attempts before its outcome. These are examples, not required experiences
or fixed page templates. Keep Chinese and English block order, facts, required
images, and chapter boundaries aligned; translate naturally rather than matching
sentence lengths.

### Reading axis and photography

Prose and media share a stable center axis, not necessarily a width. Use these
reusable starting points when laying out a new entry:

| Element | Reading-flow target |
| --- | --- |
| Editorial area | Up to 1040px, centered |
| Desktop prose | Chinese up to 612px; English up to 640px |
| Body type | 18px desktop/tablet; 17px at 760px and below; line-height 1.85, normal tracking |
| Full galleries | Up to 960px within the editorial area, not viewport-bleed |
| Single natural-ratio image | Up to 420px, centered and fluid on phones |
| Three-image groups | Single column at 760px and below |

These values were measured and previewed in the reference implementation and
adopted here as the common starting point, not universal usability guarantees.
Check each trip's actual Chinese and English paragraphs, available viewport width,
long place names, and authored width overrides. Adapting them to a trip's content
is not permission to silently restyle unrelated published entries.

Give scene-setting images and important moments visual emphasis; use pairs or
grids for supporting details. Preserve the complete required source image set in
both locales. A tall architectural scene, portrait meal photograph, or full-table
composition must not become a wide banner merely to fill space. Keep natural
ratios when the whole composition matters; use an explicit shape only after
checking that its crop is appropriate.
The listing cover must still be a scene-setting image, not a portrait or selfie.

Captions add narrative context; alt text describes what is visible. Neither
should invent a place, person, time, dish, or emotion. Essential photographs stay
in the reading flow, not behind a forced carousel or only in a lightbox.
Inspect slow image loading for layout shifts as well as final crops. Use existing
aspect-ratio support for deliberately shaped images; do not force a crop to hide
a natural-ratio loading problem. Any missing intrinsic-size support belongs in
a separately scoped shared-renderer change, not invented content fields.

Kansai family 2024 authors supporting photographs as equal two-image rows with
matching `shape` values, grouping similar subjects and scales. Unmatched family
portraits and full meals stay centered at their natural ratios. The paired
three-person portraits use matching portrait thumbnails with comparable person
sizes, and one pagoda thumbnail preserves its spire in a square frame. These
three assets use `thumbnailFilename`; other paired frames crop with CSS only.
The existing lightbox still opens the complete original in both cases.
Each pair's shared caption uses `gallery.caption`, centered below the complete
row and after both photographs when they stack on phones. Other trips and
styles keep their published presentation.

### Sections, navigation, and restraint

Weaken sheet-like card boundaries and redundant decoration, day-weather icons,
and page numbers without discarding chapter structure. Keep
`.card-wrap > .card` as the page containers. Retain stable section IDs by putting
`data-trip-section` on every `.card-wrap` in a chapter and the matching anchor
`id` on that chapter's first `.card-wrap`. Structured documents use
`pages[].sectionId` and optional localized `sections[].navigation`;
locale modules export a `sections` array typed as `TripEntrySection`.

The [shared route](site/src/app/[locale]/trips/[slug]/page.tsx) owns
[`TripPresentation`](site/src/components/TripPresentation.tsx), which owns
`TripEntryLayout`, one `CardScaleController`, and `ImageLightbox`. Locale
components must not duplicate them or add arbitrary presentation wrappers and
per-trip JavaScript. Keep the reading-flow chapter menu quiet and sticky, with
visible keyboard focus and unobscured anchor destinations. Retain the existing
rails where the published style calls for them.

Do not add gratuitous animation, scrolljacking, automatic slideshows, or invented
media. Motion is optional only when the content genuinely benefits; respect
`prefers-reduced-motion` and provide a readable non-animated fallback. Keep
photography untinted in both themes.

### Compose existing blocks

Use [`trip-document.ts`](site/src/lib/trip-document.ts) as the schema source.
The existing `prose`, `gallery`, `timeline`, `route`, notes, and expense blocks
already cover the reading sequence. `prose.width` is localized
(`{"zh":"full","en":"full"}`); `gallery.width` is a single `full`, `medium`, or
`narrow` value. Omit prose width or use `full` to let the shared presentation
control the maximum; verify it meets the reading targets rather than assuming a
style name guarantees them. Authored `medium` / `narrow` prose widths produce
inline constraints; inspect those before expecting exactly 612px or 640px.
Use the schema's `spacing` values rather than arbitrary spacer wrappers, and
check the result because presentation CSS can override block spacing.
Use `gallery.caption` for a localized caption describing the whole group; the
renderer places it after every photograph in DOM and visual order. Keep
`gallery.images[].caption` for captions belonging to individual photographs.

For one natural-ratio photograph, use `layout: "one"` and **omit `shape`**.
`shape: "portrait"` still requests a fixed crop; `"natural"` is not a supported
shape. Verify that the selected presentation retains the natural ratio and
applies the single-image width target; current scope details are
[below](#presentation-scope-and-reuse). Preserve a useful narrower gallery where
the story calls for a detail spread.

This destination-neutral bilingual `pages[].blocks` template shows prose →
photograph → reaction. It is not a complete `content.json`. Replace every
bracketed instruction with source-backed writing before publishing, choose unique
block IDs, and replace `scene-image` with an actual `images[]` asset ID whose
filename and bilingual alt text are defined in the document. The structure is
reusable; the experiences must always come from the new trip's source:

```json
[
  {
    "id": "scene-intro",
    "type": "prose",
    "paragraphs": [
      {
        "zh": "[依据原始笔记，用第一人称交代这一幕的来由。]",
        "en": "[Use the source note to introduce this scene in the first person.]"
      }
    ]
  },
  {
    "id": "scene-photo",
    "type": "gallery",
    "layout": "one",
    "images": [
      {
        "imageId": "scene-image",
        "caption": {
          "zh": "[补充这张照片在故事中的意义，不重复 alt 文本。]",
          "en": "[Explain the photograph's place in the story without repeating its alt text.]"
        }
      }
    ]
  },
  {
    "id": "scene-reaction",
    "type": "prose",
    "paragraphs": [
      {
        "zh": "[保留原始笔记中的真实感受，或自然衔接下一件事。]",
        "en": "[Preserve the source note's genuine reaction or transition naturally to the next event.]"
      }
    ]
  }
]
```

### Presentation scope and reuse

**Current implementation status, not a limit on the design's scope.**
The common design was first validated with Phuket and subsequently reused by
Kansai 2025, Kansai family 2024, and later journals including Sanya winter 2023. The Phuket breakfast pause, night-market sequence, and staged dive
story are examples, not required content for other entries. The design applies
to all new entries.

The structured renderer adds `data-trip-document={document.slug}` in
[`TripDocumentRenderer.tsx`](site/src/components/TripDocumentRenderer.tsx) and
`lang={locale === "zh" ? "zh-CN" : "en"}` in `TripPresentation`.
For Photo Story, [photoStoryLayouts](site/src/lib/trip-style.ts) maps each
opted-in slug to one `data-photo-layout` value. The [shared CSS](site/src/components/TripPresentation.module.css)
uses this marker in both readers and editor frames.

| Setting | Shared behavior |
| --- | --- |
| `axis` | Reading column, natural singles capped at 420px and mobile triple stacking |
| `wide` | Adds centered galleries up to 960px |
| `contained` | Adds uncropped frames, centered captions, pairs stacked at 480px and 2×2 four-image groups |

Unlisted slugs retain the baseline Photo Story treatment. Existing document-specific
variations remain scoped to their own entries. A natural single omits all
`.sq`, `.ls`, `.wd`, `.pt` and `.hero` classes.
The separate [Hakone Field Journal variation](#guide-and-essay-field-journal)
shares reading-axis rules under its own document/style opt-in.

Macau 2023 opts into these shared reading rules in both locales and editor
frames. Its approved two-photo rows use complete compositions (`object-fit:
contain`) rather than cropping: matching native ratios remain natural, and
the mixed square/portrait museum details share a 3:4 frame with space around
the square image. Each pair has one centered caption; pairs stack in source
order at 480px and below. Single portraits and full-table photographs stay
natural-ratio. This scoped opt-in does not change other trips or styles.

Beijing (`beijing-winter-awakening-2022`) uses the same reading flow with
62 photographs: eleven wide scene images, 23 natural-ratio singles, nine
two-image groups, two three-image strips and one four-image spread.
Supporting thumbnail groups share an 800px maximum and matching filled frames
(`object-fit: cover`), rather than letterboxing dissimilar images. Full-body
portraits, complete statues and individual clocks stay centered at their natural
ratios; the two tall clocks share matching 9:16 frames. The original uncropped
image remains available in the shared lightbox.
Pairs stack at 480px and below, three-image strips stack at 760px, and the
four-image spread retains two columns. Natural singles are capped at 420px,
and wide scenes at 960px. Each group has one centered caption below all its
photographs, authored as `gallery.caption` rather than a first-image caption
repositioned by CSS. The shared renderer's `data-trip-block` gallery marker supports
the tall-clock exception without new schema fields. These rules apply only to
Beijing's Photo Story presentation, including bilingual editor frames.

Sanya winter 2023 (`sanya-winter-sun-2023`) opts into the shared reading axis in
both languages and editor frames. Its 76 photographs use 50 complete groups:
natural-ratio singles and equal-frame pairs and triples. All gallery images
use `object-fit: contain`, including mixed native ratios; portrait and landscape
frames remain 3:4 and 4:3. Pairs stack on phones, and triples stack at 760px and
below. Each photograph retains its individual bilingual caption and full-image
lightbox access. This document-scoped reuse leaves other trips unchanged.

Guangzhou weekend 2022 (`guangzhou-weekend-2022`) reuses the shared Photo Story
reading axis and Sanya's complete-image `contain` treatment in both locales and
editor frames. Its 25 approved photographs form seven equal-frame pairs and
eleven natural-ratio singles; pairs stack at 480px and below. The four consecutive
singles around the hotel and start of the afternoon preserve distinct events and
full compositions rather than forcing unrelated pairs. Local preparation does
not authorize image upload: use the development-only loopback override until
the approved web derivatives are separately authorized for Blob Storage.

Changsha 2022 uses the explicitly requested default Classic presentation rather
than opting into Photo Story. Its pairs use matching square, 4:3, or 16:9 cropped
`thumbnailFilename` assets; the shared lightbox opens each complete `filename`
asset instead. Unpaired portraits and full-table photographs retain their natural
composition. No Classic-wide or per-trip presentation CSS is added.

Shenyang 2022 (`shenyang-2022`) explicitly reuses the shared reading flow in both
locales and isolated editor frames. Its 48 photographs form 29 approved groups:
13 natural-ratio singles, 14 equal-frame pairs, one triple and one four-photo
spread. Gallery images use `object-fit: contain`; shaped frames are 3:4, 4:3 or
16:9, preserving full compositions rather than cropping portraits or tables.
Pairs stack at 480px, triples at 760px, and the four-photo spread keeps a complete
two-by-two grid. Each photograph retains its approved bilingual caption and
full-image lightbox access. These document/style opt-ins leave other trips
unchanged.

Shared chapter tracking uses the rendered document's scroll position, including
inside editor frames. At the end of a scrollable document, the final chapter
becomes current even when its text is too short to reach the normal activation
line.

Jiuzhaigou, Kansai family, Macau, and Changsha use `gallery.caption` for their
shared two-photo captions, rather than attaching a row's description to its
first image. Every journal gallery photograph has a non-empty Chinese and
English caption, either individually or through its group's caption. Decorative
cover backgrounds use the cover's title and introduction; shopping images retain
their product names and descriptions.

**Shared presentation integration is part of creating the next entry, not a
special exception to this guide.**

1. Register the slug once in `photoStoryLayouts` for Photo Story. The
   [generator](docs/trip-workflow.md) chooses `contained` for full compositions.
   Keep legacy variations isolated. New entries using this setting require no CSS edits.
2. When reusing this CSS, publish `metadata.style: "photo-story"` through the
   existing content/editor flow and verify the actual document marker and language.
   The schema still accepts only `classic`, `photo-story`, and `field-journal`
   (omitted means Classic). Do not invent fields, a fourth style, query switches,
   or localStorage overrides instead of implementing shared support.
3. Check the new entry's route and both locale previews against the common
   targets, preserving frame-local `ownerDocument` / `defaultView` behavior.
   Keep unrelated published entries visually unchanged.

For authored JSX without the structured marker, wire document identity through
the shared presentation path or migrate to the shared renderer as part of the
entry work. Do not fake another trip's slug or duplicate shell components.

Before delivery, use the [completion checklist](AGENTS.md#completion-checklist)
to verify story order, bilingual image completeness, measured responsive layout,
scope isolation, accessibility behavior, and private-page encryption.
