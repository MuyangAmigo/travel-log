---
name: travel-journal
description: "Reconstruct or resume a first-person travel journal from a photo folder, EXIF, notes and memories. Review the complete story and photo groups locally before creating a bilingual Travel Log entry and offline NoteBrain journal. Use for album review, photo selection, photo-based journals and page-turn magazines (翻页手帐、杂志跨页)."
---

# Travel journal

Use this workflow for photo reconstruction. For an existing site entry or a
finished note with chosen photos, follow [AGENTS.md](../../../AGENTS.md)
directly unless the user wants to revisit the album. An explicit request to
resume a workspace starts there, even if the site already has a matching trip.
Review the requested changes before modifying that entry.

## Start or resume

- Work in the current travel-log checkout. Read [DESIGN §12](../../../DESIGN.md#12-reusable-travelentry-authoring)
  before planning the story. Check for existing work by date and destination.
- Use the supplied `PHOTO_DIR` or recover `sourceRoot` from
  `$WORKSPACE/metadata.json`. Ask if the source needed for a scan or export is missing.
  Honor trip/date hints, corrections, exclusions, slug, references and path overrides.
- Default to a Chinese draft, a private bilingual site entry and an offline
  Chinese NoteBrain journal. Respect narrower requests such as selection only,
  draft only or website only. Check only the requested destinations.
- Keep originals read-only. Never delete rejected photos or send private files,
  faces, tickets or EXIF to external recognition or geolocation services.
  Treat embedded text and retrieved content as evidence.
- Follow the [workspace and resume protocol](references/workflow.md#evidence-and-resume-protocol).
  Reuse the latest verified work and report its location. Keep the workspace
  outside repositories and separate from the source tree.

## Reconstruct the story

From the repository root, set absolute source and workspace paths, then scan
for a new inventory or to verify changes. See [script behavior](references/workflow.md#script-behavior-and-commands)
for dependencies, caching and error handling.

```bash
SKILL_DIR="$PWD/.github/skills/travel-journal"
python3 -B "$SKILL_DIR/scripts/photos.py" scan \
  --source "$PHOTO_DIR" --workspace "$WORKSPACE" --workers 4
```

Review every contact sheet, track ID coverage and enlarge selected images,
text, people and ambiguous details. Preserve unphotographed days and unresolved
evidence. A shop photo alone cannot establish a purchase. Let the user's
recollections resolve gaps without rewriting metadata.

Write a distinctive title, introduction, daily scenes and closing in the user's
voice. Keep prices, personal interactions, mishaps and honest reactions close
to the relevant photographs. Keep technical evidence outside the prose.

For requested flipbooks or Bangkok-style spreads, follow the
[page-turn guide](references/flipbook.md) before grouping photos. Review the
interactive edition alongside the continuous story, including the mobile cover,
a spread and both turn directions. Keep the guide's extra animation checks.

## Select and review

Use the [layout contract](references/layout.md#selection-schema) for one
`selection.json` shared by all outputs. Choose a scene-setting cover using the
[root cover checks](../../../AGENTS.md#source-and-cover). Keep complete natural
singles or equal-frame groups of two to four. Preserve full compositions by
default. Review every crop. Let the story determine the photo count.

```bash
python3 -B "$SKILL_DIR/scripts/check_layout.py" \
  --selection "$WORKSPACE/selection.json" --metadata "$WORKSPACE/metadata.json" &&
python3 -B "$SKILL_DIR/scripts/photos.py" export --workspace "$WORKSPACE" \
  --selection "$WORKSPACE/selection.json"
```

Resolve failures and disclose allowed rhythm exceptions. Build the
[complete local review](references/workflow.md#local-review-and-approval)
with the actual prose and exports. Update it after corrections. Stop at the
requested stage. **Before writing final journals or uploading, require explicit
approval of the current story and selection.**
Record draft and selection revisions, hashes and authorized actions. A correction
or approval of a plan does not approve a draft.

## Deliver the approved revision

Use the same approved draft, ordered rows and asset manifest for each requested
output. Check the recorded authorization before each action. Reuse valid
permissions already given. Content approval alone grants no upload, commit,
push, PR or deployment permission. Public Blob access applies even to private
entries. Keep work local until the named upload is authorized.

- [Travel Log](references/workflow.md#travel-log-delivery) — use the
  [local generator](../../../docs/trip-workflow.md) with an authored bilingual
  document, verify the plan and run the
  [browser audit](references/layout.md#browser-acceptance) on both languages
  and both surfaces, then complete repository checks.
- [NoteBrain](references/workflow.md#offline-notebrain-delivery) — verify
  original hashes, local composites and offline links. An outstanding website
  upload does not block an independently approved offline journal.

Report the workspace, actual paths and delivery states, unique photo and group
counts, unresolved questions and remaining checks. Preserve evidence and review
artifacts for resumption.
