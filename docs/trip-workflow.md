# Create and check a photo journal

Run commands from the checkout root. Use Node 22.15+ and the site's installed
dependencies, Python 3.10+ and Pillow. Start with the [photo workflow](../.github/skills/travel-journal/SKILL.md).
After approval, compose the bilingual [structured document](../site/src/lib/trip-document.ts)
as `$WORKSPACE/content.json` alongside `metadata.json`, `selection.json`,
`assets.json` and `web/`. The workspace stays outside Git. Use one gallery per
approved row, in order. This tool handles exported WebPs with complete frames.
For separate cropped thumbnails or custom spreads use [manual authoring](../AGENTS.md#creation-workflow).

## Local creation

Set `WORKSPACE` to the absolute workspace path and `PUBLISHED_AT` to the
confirmed first-publication timestamp including timezone. The first command
validates the document against both schemas, the selected rows and the local
files without writing the entry. The second creates four files, registers
the trip and first-publication time, opts Photo Story into the shared
`contained` layout and runs browser checks. Existing entries are protected.

```bash
node --experimental-strip-types scripts/trip.mjs "$WORKSPACE" --published "$PUBLISHED_AT"
node --experimental-strip-types scripts/trip.mjs "$WORKSPACE" --published "$PUBLISHED_AT" --write --audit
```

Omit `--audit` to create without launching a browser. An audit failure leaves
the local entry in place for correction. Keep the workspace and repository
documents in sync. Rerun checks on an existing entry without a timestamp or
`--write` flag.

```bash
node --experimental-strip-types scripts/trip.mjs "$WORKSPACE" --audit
```

## Browser setup and coverage

Provide Playwright and Chromium for `--audit`. For an isolated install outside
the checkout, run the following once and export `NODE_PATH` in each shell.
If using an installed Google Chrome, set `TRIP_BROWSER_CHANNEL=chrome` and
skip the Chromium download.

```bash
npm install --prefix "$WORKSPACE/tools" playwright
export NODE_PATH="$WORKSPACE/tools/node_modules"
"$WORKSPACE/tools/node_modules/.bin/playwright" install chromium
```

Leave ports 3000 and 7072 free and stop other Next dev sessions in this
checkout. The audit starts and stops the local reader, mock editor API and
a loopback server containing only verified images. It opens the local bilingual
preview without editing or publishing. Each pass writes 16 JSON reports in the
workspace covering Chinese and English, reader and editor, at 1440, 900, 390
and 320px. Inspect the command exit status and the current pass's reports.
Check story accuracy, cover and crop choices, loading shifts, interaction and
themes separately. Run [tests and production build](../AGENTS.md#validation-and-delivery)
before delivery.

## Image delivery

Set `TRIP_SLUG` to the document slug. The positional input is the export
workspace. Passing a folder of raw photos will fail. Default mode checks
local files only. Use `--serve` to print an origin for manual local previews.

```bash
./scripts/upload-trip-images.sh "$TRIP_SLUG" "$WORKSPACE"
```

**The following command writes public images**, including for private journals.
Only run it after confirming the current selection and obtaining authorization
for the [named Azure destination](../AGENTS.md#images-and-azure-blob-storage).
Use an Azure CLI login with storage account read and blob data permissions.
The flag records operator intent at invocation. The tool cannot verify consent.

```bash
./scripts/upload-trip-images.sh "$TRIP_SLUG" "$WORKSPACE" --upload
```

The uploader snapshots the validated manifest files, preflights every target,
skips byte-identical public blobs and stops on conflicts or failed lookups.
New writes are conditional. Each public URL must return HTTP 200 and matching
SHA-256. A failed upload can leave a partial batch. Inspect the error and
rerun the same approved export to verify and resume. Inspect actual images
before marking delivery complete. No command commits or deploys.
