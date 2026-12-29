# Travel Log

Work in the current checkout and preserve existing edits. Read
[site guidance](site/AGENTS.md) before editing `site/`. The bilingual Next.js
App Router site exports static pages under `/travel-log`. Azure Functions in
`api/` handle authentication and editing. See [auth and editor setup](docs/microsoft-auth.md).

## Choose the workflow

| Request | Start here |
| --- | --- |
| Reconstruct a trip from a photo folder or resume a photo project | Use [travel-journal](.github/skills/travel-journal/SKILL.md) for evidence, selection, local review and approval. Return here for the website. |
| Turn a supplied journal and its chosen photos into a site entry | Start with [source and cover](#source-and-cover). No album scan or NoteBrain copy is required. |
| Revise an existing entry | Edit the affected blocks in both languages. Preserve established IDs, privacy, presentation, media and first-publication time unless the request changes them. Skip unchanged asset preparation. |
| Change guidance only | Follow [documentation checks](#documentation-checks). |

Before creating an entry, check for an existing trip by destination and dates.
Resolve overlaps before overwriting or merging. Read [DESIGN §12](DESIGN.md#12-reusable-travelentry-authoring) before choosing
the reading sequence or layout. It governs every new entry and requested redesign.
The photo skill adds constraints for its selected galleries. Its intermediate
files and approval process apply to that workflow.

For a requested flipbook or 翻页手帐, follow the
[page-turn guide](.github/skills/travel-journal/references/flipbook.md).
Keep it scoped to its trip alongside the shared continuous reader. Use
Bangkok 2023 for double-sided turns, varied spreads and full-bleed mobile covers.

## Source and cover

- Direct corrections take precedence over the supplied note or reconstructed
  draft. Preserve chronology, prices, purchases, disagreements, mishaps,
  disappointments and first-person reactions. Use supported transitions only.
  Translate naturally with the same facts, chapter boundaries, block order and photos.
- Use an experience-led title such as `看熊猫，吃火锅，慢慢耍` or `水巷墨香`.
  Keep destination names in the localized location field. Match localized
  listing and inner-cover titles. Keep dates in `date` and `dateRange`, and
  duration phrases such as `四天三夜` out of titles.
- Keep every required photo in a supplied journal, excluding blank banners and
  filler. For a raw album, the approved selection defines the required set.
  Keep essential compositions intact and show them near the corresponding prose.
- Choose a scene-setting cover. Reserve portraits, selfies and people-led
  images for the story. Before choosing or replacing a cover, compare both
  resolved URLs and actual images against existing covers. Cross-trip reuse
  or near-duplicates require an explicit request. In-story reuse is fine.

## Images and Azure Blob Storage

**Private pages still have public listings and public Blob photos.** Explain
this before upload. Obtain authorization for the selected assets and named
destination. Never upload originals with EXIF, sensitive codes or excluded
files. Keep originals read-only and all photo staging outside Git.

- For local work pending upload, use the [development override](site/src/lib/local-trip-images.ts).
  Serve only prepared WebPs at `http://127.0.0.1:<port>/<slug>/<filename>`.
  Set `NEXT_PUBLIC_LOCAL_TRIP_SLUG` and `NEXT_PUBLIC_LOCAL_TRIP_IMAGE_ORIGIN`
  (origin only) when starting dev. Filenames must match `^[a-z0-9-]+\.webp$`.
  This works in reader and editor previews. A production build ignores it.
- Before production delivery, upload and verify new or renamed web assets at
  `https://junjieblob.blob.core.windows.net/images/travel/<slug>/<filename>`.
  Check account `junjieblob`, resource group `junjieweb`, container `images`,
  subscription `Visual Studio Enterprise Subscription`. Pass
  `--subscription a0adf30d-bf1c-4bff-9a92-b6d937d0154f` on every Azure CLI call.
- Use non-overwriting uploads. Compare hashes before reusing an existing blob.
  Resolve failed lookups before writing. Never print keys or tokens. For skill
  exports use the [manifest uploader](docs/trip-workflow.md#image-delivery).
  It defaults to a local check. Only `--upload` writes public files.
- Verify HTTP 200 and inspect the actual image for every upload and the cover.
  Remove this run's temporary staging after verification. If upload is pending,
  keep the result local and report which assets still need verification.

## Creation workflow

For an approved skill export, use the [local generator and browser checks](docs/trip-workflow.md).
It automates file creation and registration after the bilingual document is
authored. For manual work, follow the same conventions below.

1. Use [the structured schema](site/src/lib/trip-document.ts) in
   `site/src/content/trips/<slug>/content.json`. Keep `metadata.private` explicit
   and check the resolved meta. Use image IDs and filenames, bilingual alt text,
   and intrinsic width and height when available. Every gallery photo needs a
   bilingual caption, individually or via `gallery.caption` for the whole group.
   Keep captions distinct from alt text.
2. Follow [meta.ts](site/src/content/trips/phuket-2026/meta.ts) and the
   [locale module](site/src/content/trips/phuket-2026/zh.tsx) for both
   `zh.tsx` and `en.tsx`. Match directory, `SLUG` and document slug. Export
   `img(filename)`, parsed `document` via `parseTripDocument`, and `meta` via
   `tripDocumentToMeta`. Use `createTripLocale` with `img` for content and sections.
   The build needs a valid document beside every trip's `meta.ts`.
3. Use stable `pages[].sectionId` and optional `sections[].navigation`. The
   [renderer](site/src/components/TripDocumentRenderer.tsx) handles card anchors.
   The [route](site/src/app/[locale]/trips/[slug]/page.tsx) owns `TripPresentation`,
   layout, scaling and lightbox. Keep these shared across reader and editor.
   Frame effects use the rendered root's `ownerDocument` and `defaultView`.
4. Follow [presentation scope](DESIGN.md#presentation-scope-and-reuse). Reuse
   [global styles](site/src/app/globals.css) and [scoped CSS](site/src/components/TripPresentation.module.css).
   Check reading width, gallery width and frame treatment separately.
   Opt Photo Story trips into `photoStoryLayouts` in [trip-style.ts](site/src/lib/trip-style.ts)
   once. Use `contained` for full compositions. Preserve unrelated trips. Supported styles
   are `classic` (default), `photo-story` and `field-journal`. Keep site and API
   validation aligned. Avoid per-trip scripts and URL or storage style overrides.
5. Register the `meta` import and identifier in the literal `trips` array in
   [trips.ts](site/src/lib/trips.ts). Keep the import, array and `.sort(...)`
   form used by [parseRegisteredTripSlugs](api/src/github-editor-repository.js).
   Add the confirmed first-publication timestamp to `publishedAtBySlug` as a
   timezone-qualified ISO 8601 value accepted by `Date.parse`. Keep it separate
   from travel dates and document metadata. Preserve all existing timestamps.
6. Check [index filters](site/src/lib/index-filters.ts). Use `国家 · 地点` in
   `metadata.location.zh`. The first segment drives country grouping in both
   languages. Add a localized label and flag for a new country. The year comes
   from the travel date.

## Validation and delivery

### Documentation checks

For documentation-only work, verify links, paths, commands and schema/style
claims against code and run `git diff --check`. Skip dependency installation and
the site build. Describe outstanding implementation dependencies accurately.

### Content and implementation checks

Use Node 22 as in [CI](.github/workflows/github-pages.yml). Run `npm install`
in `site/` if needed. If an invalid lockfile blocks installation, regenerate
locally as CI does and keep unrelated lockfile changes out of the patch.
Use `npm run dev` for local reading and the [loopback editor mock](docs/microsoft-auth.md#local-production-build)
for isolated previews. Dev serves plaintext. For GitHub Pages use root-relative
`next/link` routes and `withBasePath()` for raw anchors and document redirects.

The [editor size picker](site/src/components/editor/TripPreviewFrame.tsx)
offers 1440, 900 and 390px. For 320px, temporarily set the preview iframe's
width to 320px in the local test browser, verify its inner width and restore
it afterward. Resizing the editor window alone scales the same frame.

Run this sequence from the repository root. The build uses local test values
and does not test real sign-in.

```bash
cd site
npm run test:trip-document &&
NEXT_PUBLIC_BASE_PATH=/travel-log \
NEXT_PUBLIC_MICROSOFT_CLIENT_ID=11111111-2222-3333-4444-555555555555 \
NEXT_PUBLIC_MICROSOFT_REDIRECT_URI=http://localhost:3000/auth/callback/ \
TRAVEL_LOG_AUTH_API_URL=http://localhost:7071/api/unlock \
TRAVEL_LOG_PRIVATE_PASSWORD=test npm run build
```

### Completion checklist

Use the full checklist for entry delivery. For a local draft, distinguish
completed checks from those awaiting upload or publication.

- [ ] For flipbooks check desktop spreads and phone singles in both languages.
  Verify full portrait covers on load, reload and return. Check both turn
  directions and midpoints for mirrored text, touch, keyboard and large type.
- [ ] Compare both locales with the source, required photos, title, dates and
  privacy. Verify any new cover or uploads as described above.
- [ ] Preview the Chinese index, checking crop, title and private badge. Check
  both sort orders, including a newly published older trip, and country/year filters.
- [ ] Inspect both locale routes and both editor frames at 1440, 900, 390 and
  320px. Verify [reading targets](DESIGN.md#reading-axis-and-photography),
  selector scope, `lang`, authored widths, shared center axis, complete portraits
  and meals, mobile triple stacking, full loading, layout shifts and overflow.
- [ ] Check chapter anchors, current section, rails or menu, keyboard focus,
  lightbox opening, Escape and focus return in both contexts. Check both themes
  and reduced motion. Verify unrelated trips retain their presentation.
- [ ] Confirm tests and build passed. For each private trip verify encrypted
  `site/out/{zh,en}/trips/<slug>/index.html` and no plaintext `.txt` payloads
  under either route. [Encryption](scripts/encrypt-private-trips.mjs) runs in
  `npm run build`. Hard-refresh when checking a formerly public page.
- [ ] Report actual local, uploaded and published states and any unchecked items.
  Keep unrelated generated files out. Commit, push, open or update PRs and deploy
  only within the user's authorization. An existing PR grants no extra scope.
  For authorized follow-ups, keep the PR accurate, including non-obvious factual
  corrections. PR checks provide no Pages preview. A push to `main` triggers deployment.
