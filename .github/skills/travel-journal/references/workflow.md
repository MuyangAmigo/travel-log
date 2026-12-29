# Workflow and persistent artifacts

## Evidence and resume protocol

For a new trip, choose a persistent private workspace outside both repositories.
Source and workspace must be separate, non-nested directories. Read the source
in place. Create artifacts as their stages are reached.

| File | Contract |
| --- | --- |
| `metadata.json` | Script-owned v1 inventory: source root, relative paths, path-derived IDs, SHA-256, status, raw EXIF, oriented sizes, preview mapping, errors, exact duplicate groups |
| `analysis.json` | Agent-owned v1: reviewed sheet/ID coverage, visual descriptions, comparison/alternatives, uncertainty and normalized time/GPS interpretation with its basis |
| `itinerary.json` | Agent-owned v1: chronological days/events, evidence IDs, file/visual/user/document/public-source types, unresolved details |
| `user-context.json` | Agent-owned v1: user statements/corrections in order, qualifiers and resolutions; never overwrite raw EXIF |
| `exclusions.json` | Agent-owned v1: excluded IDs and reasons; mirror IDs in `selection.json.exclusions` |
| `selection.json` | [Agent-written plan](layout.md#selection-schema) validated by the checker; current revision, cover, selected IDs, final ordered rows and layout exceptions |
| `draft.md` | Real first-person Chinese journal, with row IDs marking media positions |
| `review/` | Local complete visual review, using local derivatives; alternatives and full-image access |
| `assets.json` | Exporter-owned v1 mappings: source IDs/hashes, web filenames/sizes/hashes, offline compositions and their cell geometry |
| `approval.json` | Agent-owned v1: exact approval text, revision, SHA-256 of draft/selection/cover/user-context, named destinations and separately authorized operations |

Use `version: 1` in agent-owned JSON and keep event, photo and row IDs stable.
On resume, read the latest artifacts, exclusions, corrections and permissions.
Check source hashes before export or final delivery. Reuse unchanged work.

Track draft and selection revisions independently in `approval.json`. For
example, draft v4 with a corrected price can use selection v3 and its v3
`assets.json`. Bind the new approval to both revisions and their hashes. Only
change `selection.json.revision` when the plan changes. The exporter copies
that revision and hashes the exact selection file, including whitespace.

| Change | Resume from |
| --- | --- |
| Prose or factual correction | Update the user record, evidence, draft, affected totals and review. Reuse the unchanged plan and exports. |
| Photo, caption, cover or grouping | Update the plan and affected prose. Recheck, re-export and refresh the review. |
| Changed source bytes | Rescan, inspect changed IDs and revisit affected events and selections. A path-based ID can stay the same when its photo changes. |
| Upload permission only | Match the approved revision, asset hashes and destination. Continue at upload without reconfirming unchanged content. |

Keep user corrections and exclusions across rescans. Reopen review for material
changes to approved content, selection, layout, privacy or selected source bytes.
Preserve earlier approval records and identify exactly what changed.

Use capture EXIF as evidence, not download/mtime dates. Preserve offset,
subseconds, GPS clock and raw fields. Normalize only with supported timezone
evidence; flag device clock disagreement, DST, midnight/country crossings.
Distinguish receipt/event dates from capture dates, scheduled/live/actual flights,
and camera GPS from landmark position. ExifTool extraction is more complete
than Pillow fallback: label tool/limits, never assume missing GPS means absent
from an unsupported source format.

Every supplied file has a record, including unsupported files and videos.
Inspect every ready image via all contact sheets, then enlarge selected or
ambiguous candidates and text. Process unresolved images with available
tools or surface the block; `error`/`unsupported` is not visual review.
Compare near-duplicates visually for different expressions and viewpoints.
Register videos and Live Photo companions separately. If needed, inspect a few
local frames with ffmpeg. Avoid counting the same moment twice.

Keep unphotographed days. Ask for missing memories; once provided, mark them
as recollection rather than an unknown gap. Exclude user-identified unrelated
material from itinerary, alternatives, open questions and all outputs permanently.
Do not inspect unrelated NoteBrain journals or send private context to web search.
Public landmark research may use minimal nonsensitive venue clues only.

## Local review and approval

Create `review/index.html` with the full draft, daily routes, captions, cover,
and ordered groups. Show the uncropped composites and any proposed web crops
separately. Explain mobile stacking in source order. Include expandable evidence,
alternatives, duplicate comparisons, undated files, unresolved questions,
cross-event choices and rhythm exceptions. Make original files available for
local inspection by ID outside the server. Keep review assets local.

If HTTP is needed, serve only a self-contained review directory. Copy only
needed review derivatives there. Keep originals, raw EXIF, approval records
and symlinks to private files outside the served tree.

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$WORKSPACE/review"
```

Verify readiness and open the page. Stop the server when review ends. State
what could not be inspected if browser tooling is unavailable.

Show revision, title, dates, slug, cover ID, unique photo and group counts,
privacy, new/update status and exact output paths. Ask about material unknowns
before approval. For delivery, request approval for the current story and
selection for the requested local outputs. Record exact wording, revision and
hashes in `approval.json`, including the cover's source hash. Track public
upload to the named path and Git or deployment actions separately. A single
reply may explicitly authorize several actions. Never infer permission from
silence or a correction.

## Travel Log delivery

Follow [site creation](../../../../AGENTS.md#creation-workflow) and
[image handling](../../../../AGENTS.md#images-and-azure-blob-storage).
Write the approved bilingual document to `$WORKSPACE/content.json`.
Use [local creation and audit](../../../../docs/trip-workflow.md#local-creation)
to generate the four files and register a new entry. For manual previews use
the image helper's `--serve` mode with the site's development override. Keep
the review server separate. Reserve `--upload` for authorized public delivery.

Before copying or uploading, match `assets.json` fields `revision` and
`selectionSha256` to the approved selection and verify each file's SHA-256.
Use only listed files. An export can leave older derivatives on disk.
The generator checks the [gallery mapping](layout.md#travel-log-mapping).
For a manual check set `TRIP_SLUG`
to the approved slug and run from the repository root using the same
`SKILL_DIR` and `WORKSPACE` as the scan.

```bash
TRIP_DIR="site/src/content/trips/$TRIP_SLUG"
python3 -B "$SKILL_DIR/scripts/check_layout.py" \
  --selection "$WORKSPACE/selection.json" --metadata "$WORKSPACE/metadata.json" \
  --document "$TRIP_DIR/content.json" --assets "$WORKSPACE/assets.json"
```

Compare prose and captions with the approved review separately. Run the
[browser audit](layout.md#browser-acceptance) and the
[repository checks](../../../../AGENTS.md#validation-and-delivery). Resolve
failures before claiming completion. A local preview cannot verify remote assets.

## Offline NoteBrain delivery

Default vault is `/Users/junjieli/NoteBrain`. Honor path overrides. Read
applicable vault instructions and check only matching destination/date entries.
Do not scan `Notes/Reference` or unrelated journals. Creating an approved new
journal is separate from syncing published metadata into an existing diary.
For a sync request follow the vault's sync rules and preserve personal prose.

Use `Journal/Travel Journal/YYYY-MM-DD-<Chinese-title>-english-slug.md`.
Use the confirmed trip start date, remove punctuation from the filename and
keep it within the vault limit. Keep the full approved title in the journal.
Follow current vault naming and frontmatter rules. Include title, date,
`categories: [Travel]`, lowercase relevant tags, optional confirmed `date_end`.
Report matching notes before overwriting, moving or merging anything. Require
explicit authorization for the specific change.

Store assets in `Journal/Travel Journal/assets/<slug>/photos/` and `/pairs/`.
Copy every approved individual original byte-identically, verify SHA-256, and
disclose that local originals retain possible GPS/time. Never upload these.
Use exported equal-frame **uncropped** group composites for reliable Markdown
symmetry without vault-wide CSS/plugins. For every composite retain relative
links to each independent original immediately below it.
Resolve all links from the final note location, percent-encoding paths when
necessary; ensure offline use without localhost/session paths/Azure.
Keep raw evidence and approval records in the private workspace. Use a local
asset manifest for offline links and hashes.

Only add a canonical Travel Log URL if the actual published page was verified.
Otherwise label it prepared locally, not published. Leave existing notes,
Obsidian settings and dashboards untouched. Hand off actual paths/states,
unique-photo/group counts and remaining uncertainty/blockers.

## Script behavior and commands

Require Python 3.10+ and Pillow (`python3 -m pip install Pillow` in a workspace
virtual environment **only after missing-dependency failure**). Use available
ExifTool, sips or ImageMagick without sending files to external services.
`photos.py` runs at most eight workers (default four); keep tool processes
bounded. Hash files once per scan and decode at thumbnail size when possible.
Save records in sorted relative-path order; IDs depend on relative path, not
basename, and remain stable unless a source is renamed.

Scan exits **2** with a saved manifest on recorded file or metadata errors.
Check diagnostics. Exit **1** indicates a command failure such as a wrong source root.
Unsupported files and videos remain registered but are not ready images.
If ExifTool fails, preserve partial metadata/previews, report the error and fix
it before claiming complete extraction. Pillow fallback explicitly labels its
metadata limitations. No automatic timezone/identity inference occurs.
Reusing the workspace with another source root is rejected.

Export requires a valid selection/metadata and unchanged selected source hashes.
It creates `web/<photo-id>.webp` (long edge ≤2000px), uncropped `groups/<row-id>.jpg`
with identical contained cells, and `assets.json`; reruns reuse matching outputs.
Only selected images are transcoded. Web derivatives are metadata-free.
Offline composites use contained cells even for rows marked for web cropping.

Run bundled checks without installing the site:

```bash
python3 -B -m unittest discover -s "$SKILL_DIR/scripts" -p 'test_*.py'
node --test "$SKILL_DIR/scripts/audit_layout.test.mjs"
```
