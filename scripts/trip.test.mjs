import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parseRegisteredTripSlugs } from "../api/src/github-editor-repository.js";
import { create, prepare } from "./trip.mjs";

const published = "2026-10-20T12:01:02+08:00";
const read = path => readFileSync(path, "utf8");

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "test-trip-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const src = join(root, "site/src");
  mkdirSync(join(src, "lib"), { recursive: true });
  for (const path of ["lib/trips.ts", "lib/trip-style.ts", "content/trips/phuket-2026"]) {
    cpSync(new URL("../site/src/" + path, import.meta.url), join(src, path), { recursive: true });
  }
  const document = JSON.parse(read(join(src, "content/trips/phuket-2026/content.json")));
  document.slug = "fixture-2025";
  return { root, src, document, registry: join(src, "lib/trips.ts"), styles: join(src, "lib/trip-style.ts") };
}

test("creation preserves the editor allowlist and existing timestamps, rejects duplicates", t => {
  const { root, document, registry, styles } = fixture(t);
  const original = read(registry);
  const plan = prepare(root, document, published);
  assert.equal(existsSync(plan.dir), false);
  assert.equal(read(registry), original);
  create(plan);
  assert.deepEqual(parseRegisteredTripSlugs(read(registry)), [document.slug, ...parseRegisteredTripSlugs(original)]);
  assert.ok(read(registry).includes(`"${document.slug}": "${published}"`));
  assert.equal(read(registry).split("\n").filter(line => !/fixture/i.test(line)).join("\n"), original);
  assert.ok(read(styles).includes('["fixture-2025", "contained"]'));
  assert.deepEqual(JSON.parse(read(join(plan.dir, "content.json"))), document);
  assert.ok(read(join(plan.dir, "meta.ts")).includes('"fixture-2025"'));
  for (const locale of ["zh", "en"]) {
    assert.ok(read(join(plan.dir, locale + ".tsx")).includes(`createTripLocale(document, "${locale}", img)`));
  }
  assert.throws(() => prepare(root, document, published), /conflict/);
});

test("invalid timestamps and schema errors stop before writing, Classic keeps its own layout", t => {
  const { root, document, registry, styles } = fixture(t);
  const original = read(registry);
  for (const value of ["", "2020-01-01", "2020-01-01T00:00:00", "2026-02-30T00:00:00Z"]) {
    assert.throws(() => prepare(root, document, value), /timestamp/);
  }
  assert.throws(() => prepare(root, { ...document, slug: "../bad" }, published));
  assert.equal(read(registry), original);
  document.metadata.style = "classic";
  create(prepare(root, document, published));
  assert.ok(!read(styles).includes(document.slug));
});

test("a concurrent edit aborts creation and rolls back earlier writes", t => {
  const { root, document, registry, styles } = fixture(t);
  const original = read(registry);
  const plan = prepare(root, document, published);
  writeFileSync(styles, "new changes");
  assert.throws(() => create(plan), /changed/);
  assert.equal(read(styles), "new changes");
  assert.equal(read(registry), original);
  assert.equal(existsSync(plan.dir), false);
});
