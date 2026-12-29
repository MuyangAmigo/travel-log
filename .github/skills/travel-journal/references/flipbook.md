# Page-turn travel magazines

Use this option for requests such as “翻页手帐”, “杂志跨页”, “像曼谷那本”,
or an interactive photo book. Keep the usual journal workflow for ordinary
entries. For an existing trip, preserve its chosen presentation unless asked
to change it.

## Plan the issue

Use [Bangkok 2023](../../../../site/src/components/BangkokEdition/) as a
worked example. The [structured journal](../../../../site/src/content/trips/bangkok-2023/content.json)
supplies the approved story and photo IDs. The book is an optional companion
to the continuous reader. Keep the existing schema, editor and offline journal.
Do not register a new style or copy the Bangkok slug, page count or palette.

1. In the workspace, sketch a spread list with page number, day, scene,
   headline, approved photo IDs, caption, focal point and phone reading order.
   Map both languages to the same pages. Plan one cover, then pairs of facing
   pages. A final single page is fine. Derive navigation bounds from the book.
2. Choose a distinctive scene for the cover. Pull colors from the trip itself.
   Bangkok pairs rainbow pink with violet in Siam, gold with blue at the
   temples, and sunset orange with indigo along the river. Repeat a few
   typographic cues, margins and folios to hold the issue together.
3. Give each spread a subject. Combine a large scene with close-ups, a
   portrait with a handwritten aside, a meal grid with a time, or a quiet
   full-page photo with a short reflection. Reserve space for the spine.
   Keep text readable over photos with local contrast or a gradient.
   Every page must also make sense alone on a phone.
4. Inspect each crop, overlap and circular detail. Keep faces, gestures,
   spires, dishes and important text visible. Link detail views to the
   complete image. Record cover and detail reuse separately. Keep the
   original selection rows, equal frames and full compositions in the
   continuous reader and offline composites. Review the book and its crops
   before delivery, alongside the standard journal approval.

## Build the interaction

- Keep the route's shared TripPresentation and a visible continuous-reading
  link. Scope the book to its entry. Reuse shared behavior before adapting
  the [page-turn example](../../../../site/src/components/BangkokEdition/turn.js).
  Use the document's image IDs and img() resolver. Keep private book markup
  inside the encrypted route. Avoid standalone plaintext files in public/.
- On wide screens show a centered front cover, then facing pages with a
  restrained spine shadow and a few neighboring edges. Start with a 540 × 740
  design surface per page. Scale to available space. Keep the stationary page
  visible while the turning page crosses the spine.
- Animate separate outgoing and incoming faces. Rotate each around its own
  spine edge, from 0° to just under 90° or the reverse. Switch visible faces
  at halfway, hide backfaces and hold the final pose until cleanup. Never
  rotate readable content through 180° or use negative horizontal scale.
  Bangkok uses 790 ms for spreads, 590 ms for singles, easing
  `cubic-bezier(.31,.08,.18,1)`, and a shadow strongest near the midpoint.
- Keep one turn active. Handle rapid navigation, cancellation, resizing and
  the first and last pages. Clean up temporary inert layers. Honor reduced
  motion with immediate changes. Support arrows, keyboard, thumbnail index,
  horizontal swipes, photo zoom, Escape and focus restoration. Preserve
  vertical scrolling and pinch zoom. Distinguish swipes from taps.

## Mobile cover and reading

The portrait cover must fill the entire book canvas from the first paint.
Use the [cover CSS](../../../../site/src/components/BangkokEdition/magazine.css)
as a starting point. Use the frame's own dimensions, a full-bleed background
with a reviewed focal point, and no inner-page scale transform on the cover.
Overlay readable controls and title within safe insets. Preload the cover.
Keep the full image accessible even when the cover edges are trimmed.

Measure the actual container or frame viewport. Recalculate on nonzero
initial layout, ResizeObserver updates, orientation changes and pageshow.
A hidden or newly mounted iframe can begin at zero size. Never retain a
minimum-scale thumbnail after the frame expands. Keep the current page when
switching between spreads and single pages. Offer a large-text view and
uncropped, scrollable reading mode for compact screens.

## Verify before delivery

Run the usual structured and browser checks. Add the following checks for
the book, which the continuous gallery audit cannot see.

- Inspect both languages at 1440 and 900 px and in 390 × 844 and 320 × 568
  phone viewports. Test the real route and a nested side-by-side preview.
  Check first load, reload, return to cover, rotation and restoration from
  a hidden frame. Compare the rendered cover rectangle with the **book
  viewport** on both axes within 2 CSS pixels. Verify the photo has loaded.
- Step through every page. Check translated text, controls, focal points,
  overflow, zoom, large text, touch and keyboard navigation. Test actual
  swipes on photos in both directions. Inspect both light and dark shells.
- Slow or pause turns immediately before, at and after halfway and at
  completion. Read an asymmetric heading or date on each face. Check forward
  and backward turns, rapid taps and reduced motion. Reject mirrored text,
  blank flashes, remaining overlays and unresponsive controls.
- Save screenshots and measurements in the workspace. Report actual gaps.
  Check the final encrypted export for plaintext book artifacts. Explain
  public repository and image visibility independently of the page gate.
