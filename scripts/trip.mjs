// Run from the checkout with Node 22. See docs/trip-workflow.md.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { parseTripDocument } from "../site/src/lib/trip-document.ts";
import { parseTripDocument as parseApiDocument } from "../api/src/trip-document.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(path, "utf8");

function insertAfter(source, marker, line) {
  if (source.split(marker).length !== 2) throw Error(`Expected one registry marker: ${marker}`);
  return source.replace(marker, () => marker + line);
}

export function prepare(root, document, published) {
  const { slug, metadata } = parseApiDocument(parseTripDocument(document));
  if (!/^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(published)
      || !Number.isFinite(Date.parse(published))
      || new Date(published.slice(0, 10)).toISOString().slice(0, 10) !== published.slice(0, 10)) {
    throw Error("Provide a confirmed --published ISO timestamp including timezone");
  }
  const src = join(root, "site/src");
  const dir = join(src, "content/trips", slug);
  const reference = join(src, "content/trips/phuket-2026");
  const registry = join(src, "lib/trips.ts");
  const styles = join(src, "lib/trip-style.ts");
  const oldRegistry = read(registry);
  const oldStyles = read(styles);
  const id = "trip" + slug.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join("") + "Meta";
  if (existsSync(dir) || oldRegistry.includes(`/trips/${slug}/`) || oldRegistry.includes(`"${slug}"`)
      || oldRegistry.includes(id) || oldStyles.includes(`"${slug}"`)) {
    throw Error(`Existing entry or identifier conflict: ${slug}`);
  }
  let updated = insertAfter(oldRegistry, 'import type { TripStyle } from "./trip-style";',
    `\nimport { meta as ${id} } from "@/content/trips/${slug}/meta";`);
  updated = insertAfter(updated, "export const trips: TripMeta[] = [", `\n  ${id},`);
  updated = insertAfter(updated, "const publishedAtBySlug: Record<string, string> = {",
    `\n  "${slug}": "${published}",`);
  const changes = [[registry, oldRegistry, updated]];
  if (metadata.style === "photo-story") {
    changes.push([styles, oldStyles, insertAfter(oldStyles,
      'export const photoStoryLayouts = new Map<string, "axis" | "wide" | "contained">([',
      `\n  ["${slug}", "contained"],`)]);
  }
  const files = {
    "content.json": JSON.stringify(document, null, 2) + "\n",
    "meta.ts": read(join(reference, "meta.ts")).replaceAll('"phuket-2026"', JSON.stringify(slug)),
    "zh.tsx": read(join(reference, "zh.tsx")),
    "en.tsx": read(join(reference, "en.tsx")),
  };
  if (!files["meta.ts"].includes(`export const SLUG = "${slug}"`)) throw Error("Check the meta template");
  return { dir, files, changes };
}

export function create({ dir, files, changes }) {
  mkdirSync(dir);
  const created = [];
  const applied = [];
  try {
    for (const [name, content] of Object.entries(files)) {
      const file = join(dir, name);
      writeFileSync(file, content, { flag: "wx" });
      created.push(file);
    }
    for (const [path, before, after] of changes) {
      if (read(path) !== before) throw Error(`Registry changed during generation: ${path}`);
      writeFileSync(path, after);
      applied.push([path, before, after]);
    }
  } catch (error) {
    for (const [path, before, after] of applied) if (read(path) === after) writeFileSync(path, before);
    for (const path of created) unlinkSync(path);
    rmdirSync(dir);
    throw error;
  }
}

async function main() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    published: { type: "string" }, write: { type: "boolean" }, audit: { type: "boolean" },
  } });
  if (positionals.length !== 1 || (!values.published && values.write)) {
    throw Error("Usage: trip.mjs WORKSPACE [--published ISO_TIME [--write]] [--audit]");
  }
  const workspace = resolve(positionals[0]);
  const document = parseApiDocument(parseTripDocument(JSON.parse(read(join(workspace, "content.json")))));
  const { slug, metadata } = document;
  const blocks = document.pages.flatMap(page => page.blocks);
  if (blocks[0].type !== "cover" || !isDeepStrictEqual(blocks[0].title, metadata.title)) {
    throw Error("First block must be a named cover matching the listing");
  }
  for (const gallery of blocks.filter(block => block.type === "gallery")) {
    for (const item of gallery.images) for (const lang of ["zh", "en"]) {
      if (!(item.caption?.[lang]?.trim() || gallery.caption?.[lang]?.trim())) {
        throw Error(`Missing ${lang} caption: ${item.imageId}`);
      }
    }
  }
  const selection = JSON.parse(read(join(workspace, "selection.json")));
  if (metadata.style === "photo-story" && selection.selectionRows.some(row => row.treatment !== "contain")) {
    throw Error("Automatic Photo Story layout requires contain rows. Review custom crops separately.");
  }
  const images = join(root, "scripts/upload-trip-images.sh");
  execFileSync(images, [slug, workspace], { stdio: "inherit" });
  if (values.published) {
    const plan = prepare(root, document, values.published);
    console.log(`${slug} • ${metadata.private ? "private" : "PUBLIC"} • ${values.published} • ${plan.dir}`);
    if (!values.write) {
      if (values.audit) throw Error("Cannot audit an unwritten entry. Use --write or audit an existing entry.");
      return console.log("Dry run. Pass --write to create locally.");
    }
    create(plan);
    console.log("Created and registered local entry.");
  } else if (!isDeepStrictEqual(document, JSON.parse(read(join(root, "site/src/content/trips", slug, "content.json"))))) {
    throw Error("Workspace and repository documents differ");
  }
  if (values.audit) {
    const { audit } = await import("./audit-trip.mjs");
    await audit({ root, workspace, document, selection, images });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message, error.issues ?? ""); process.exitCode = 1; });
}
