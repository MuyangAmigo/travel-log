# Layout contract

## Selection schema

Keep `selection.json` in the workspace. Replace the sample facts and IDs.
Only map schema-supported fields into the site document.

```json
{
  "version": 1,
  "revision": "v1",
  "coverId": "p-0123456789abcdef",
  "selected": [
    {
      "photoId": "p-0123456789abcdef",
      "day": "2025-01-01",
      "eventId": "arrival",
      "reason": "Approved scene-setting view",
      "caption": {"zh": "从这里开始。", "en": "Where the trip began."}
    }
  ],
  "selectionRows": [
    {
      "id": "arrival-view",
      "day": "2025-01-01",
      "eventId": "arrival",
      "sectionId": "arrival",
      "layout": "one",
      "photoIds": ["p-0123456789abcdef"],
      "shape": null,
      "treatment": "contain",
      "reason": "The whole composition needs a quiet pause"
    }
  ],
  "exclusions": [],
  "layoutExceptions": []
}
```

Use `selected` for unique source photos with nonempty bilingual captions.
Use `selectionRows` for reading order. Place each selected ID exactly once,
exclude byte-identical copies and reuse one selected ID as `coverId`. The
checker rejects cover-only assets. Record alternatives in `analysis.json`.
Give each row a composition reason and an evidence-backed ISO date. Keep
rows chronological. Never combine dates. Resolve undated photos before use.

Additional row fields:

| Field | Use |
| --- | --- |
| `cropReviewedIds` | Required for `treatment: "crop"`; exactly every ID in the row after visual inspection |
| `crossEventReason` | Required if a row pairs different events within the same day |

`shape` is `null`, `square`, `landscape`, `wide`, `portrait` or `hero`.
`null` means **omit** `shape` in content, never write `"natural"`.
Fixed review frame ratios are 1:1, 4:3, 16:9, 3:4 and 16:9 respectively;
verify current CSS actually matches these in the chosen trip scope.

## Symmetry and rhythm gates

`check_layout.py` exits nonzero for violations. Treat its output as a gate,
not optional advice.

| Layout | Required count | Contract |
| --- | --- | --- |
| `one` | 1 | Centered, natural ratio, `shape: null`, `contain` |
| `two` | 2 | Identical frames; relate subject/scale; equal widths |
| `three` | 3 | Complete equal-frame row, not 2+an orphan; stack on phones |
| `four` | 4 | Complete group; prefer two equal rows of two through scoped shared CSS |

For natural-ratio multi-image rows require oriented source ratios within **2%**
of each other. Otherwise choose one shared shape with `contain`; letterboxing
is preferable to lost faces/bodies/spires. `crop` requires `cropReviewedIds`;
all row items still have the same shape. Do not use weighted-left/right,
polaroid tilt, filters or fake extra cells for this symmetry-first workflow.

Allow at most **three consecutive identical combinations** of `layout`,
`shape` and `treatment`, even in short journals. For **six or more groups**,
use at least **two distinct combinations**. When the source or story warrants
repetition, add
`{"rule":"diversity","reason":"Concrete source/story reason"}` or
`{"rule":"repetition","reason":"Concrete source/story reason"}` to
`layoutExceptions`, show that reason and the affected groups during review,
and include it in content approval. Do not invent weak singles/crops just to
pass a number. Exceptions do not waive missing photos, wrong days or unequal
frames. Reject unsupported exception rules.

Use as many distinct photographs as the story needs. Split five into
`2+1+2` or `1+4` when the subjects fit. Prefer a single to padding a row.
Preserve event order and disclose any cross-event pairing.

## Travel Log mapping

Re-read `site/src/lib/trip-document.ts`, `TripDocumentRenderer.tsx`,
`TripPresentation.module.css` and `globals.css` before implementation.
Use `row.id` as gallery block ID and `row.sectionId` as `page.sectionId`;
create one gallery per row, in row order. Set `layout` to the contract value and
apply the row's one non-null `shape` to **every** gallery item.
Use source photo IDs as `images[].id`, and exported filenames/intrinsic dimensions
from `assets.json`. Those IDs already satisfy the lower-kebab-case schema.
The selection checker requires bilingual captions for each selected photo.
For publication, use `gallery.images[].caption` for individual captions or
`gallery.caption` for approved group text. Record group wording with the row
in the draft and review. A shared caption belongs below all photographs, even
when stacked. Attaching it to the first image leaves its peers uncaptioned.

Map `contain`/`crop` to scoped shared presentation CSS and inspected thumbnails:
they are **not** supported GalleryBlock fields. Natural single photos must be
centered, full compositions and at most 420px. With mixed native ratios, use
one matching shape plus `object-fit: contain; height: auto`, verified in both
locales. Never rely on `object-fit: cover` just because the frames are equal.
The exporter makes uncropped full derivatives; it does not implement approved
CSS crops. If generating `thumbnailFilename`, preserve `filename` as the complete
image and verify the lightbox opens it, not the thumbnail.

For Photo Story the generator registers `contained` in
[photoStoryLayouts](../../../../site/src/lib/trip-style.ts). This shares the
reading axis, gallery width and complete frames used by Shenyang 2022 and
Bangkok 2023. Four-image groups use 2×2 and pairs stack at 480px. Verify
actual composition in the selected style.

The [document check](workflow.md#travel-log-delivery) verifies row IDs, image
order, layout, shape, section, cover ID and exported filenames and dimensions.
It does not compare caption wording, asset bytes or the rendered CSS.

## Browser acceptance

Measure rendered frame rectangles, not just source image dimensions. In each
multi-column row, frame width/height differences must be **at most 2px**,
and rows must share the prose/gallery center axis. No orphan cell, stretch,
cropped essential subject, horizontal overflow or hidden selected image.
At 1440/900/390/320px inspect both locales, full image load and editor iframes.
Use the DESIGN prose/gallery width targets, correct document/style selector and
`lang`; inspect real mobile stacking rather than trusting a layout enum.

Record screenshots/measurements and crop decisions in the workspace. A contact
sheet, equal-frame offline composite or passing JSON checker cannot prove the
website layout; mark browser checks blocked if tooling is unavailable.

Run [the automated audit](../../../../docs/trip-workflow.md#browser-setup-and-coverage)
or import `auditLayout` from [the audit module](../scripts/audit_layout.mjs).
With Playwright, pass the current locale (`zh` or `en`) at each viewport.

```js
const report = await page.evaluate(auditLayout, {
  selection,
  locale,
  imageAssets: content.images,
});
```

For the editor, call `frame.evaluate` inside the isolated preview. Follow the
[320px test instructions](../../../../AGENTS.md#content-and-implementation-checks).
The self-contained function uses the rendered root's `ownerDocument` and
`defaultView`. Save each report separately as
`layout-audit-<reader|editor>-<locale>-<width>.json` in the workspace.
Expect 16 reports per full pass (two surfaces × two languages × four widths).
Check `report.viewportWidth` against the intended frame width. Inspect normal
lazy loading and layout shifts on a fresh page before forcing image loads.
Before eager decoding and geometry checks, the audit promotes a validated,
nonblank `data-deferred-src` to `src` only when `src` is absent. It never
overwrites an existing `src` (including an explicitly empty value) and restores
the previous loading policy after the audit. Direct `frame.evaluate` therefore
supports deferred editor images without a separate hydration step.
Unusable sources, failed image loads, and decoding failures remain explicit
audit errors; do not skip them to obtain a passing report.
Require `errors.length === 0` in every route and frame. It checks loaded assets
against source IDs, equal rendered peer rectangles (≤2px), natural/contain
compositions, document overflow, orphan cells, reading caps/axis and phone
three-image stacking. It does not decide photographic quality, compare draft
facts, or test normal lazy loading, layout shifts, lightbox/keyboard/theme
behavior; inspect those separately.
