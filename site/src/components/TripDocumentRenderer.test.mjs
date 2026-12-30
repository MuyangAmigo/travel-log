import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { parseTripDocument } from "../lib/trip-document.ts";

const rendererUrl = new URL("./TripDocumentRenderer.tsx", import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === "@/lib/trip-document" || specifier === "@/lib/trip-style"
        ? new URL(`../lib/${specifier.split("/").at(-1)}.ts`, import.meta.url).href
        : specifier,
      context
    );
  },
  load(url, context, nextLoad) {
    if (url !== rendererUrl.href) return nextLoad(url, context);
    return {
      format: "module",
      shortCircuit: true,
      source: ts.transpileModule(readFileSync(rendererUrl, "utf8"), {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }).outputText,
    };
  },
});
const { default: TripDocumentRenderer } = await import(rendererUrl.href);
hooks.deregister();

const beijing = parseTripDocument(JSON.parse(readFileSync(
  new URL("../content/trips/beijing-winter-awakening-2022/content.json", import.meta.url),
  "utf8"
)));

function renderGallery(gallery, locale = "en", deferImages = false) {
  return renderToStaticMarkup(createElement(TripDocumentRenderer, {
    document: {
      ...beijing,
      pages: [{ id: "gallery-page", sectionId: "overview", blocks: [gallery] }],
    },
    locale,
    imageUrl: (filename) => `/images/${filename}`,
    deferImages,
  }));
}

function readingSequence(markup) {
  return [...markup.matchAll(/<img\b([^>]*)>|<div class="(?:cap|pol-t)">/gu)]
    .map((match) => match[1] === undefined
      ? "caption"
      : /(?:src|data-deferred-src)="\/images\/([^"]*)"/u.exec(match[1])?.[1]);
}

test("gallery-level captions follow all images in serialized DOM order", () => {
  const gallery = {
    id: "shared-caption",
    type: "gallery",
    layout: "two",
    caption: { zh: "两个视角。\n第二行 & <细节>", en: "Two views.\nSecond line & <details>" },
    images: [{ imageId: "b001" }, { imageId: "b002" }],
  };
  for (const locale of ["zh", "en"]) {
    const markup = renderGallery(gallery, locale);
    assert.deepEqual(readingSequence(markup), ["b001.webp", "b002.webp", "caption"]);
    assert.match(markup, /<\/div><div class="cap">/u, "caption must be outside the image frame");
    assert.ok(markup.includes(locale === "zh"
      ? "两个视角。<br/>第二行 &amp; &lt;细节&gt;"
      : "Two views.<br/>Second line &amp; &lt;details&gt;"));
  }
});

test("legacy per-image captions retain their adjacent DOM order and frame classes", () => {
  for (const variant of ["framed", "polaroid"]) {
    const gallery = {
      id: "individual-captions",
      type: "gallery",
      layout: "two",
      variant,
      images: [
        { imageId: "b001", caption: { zh: "第一个视角", en: "First view" } },
        { imageId: "b002", caption: { zh: "第二个视角", en: "Second view" } },
      ],
    };
    const markup = renderGallery(gallery);
    assert.deepEqual(readingSequence(markup), ["b001.webp", "caption", "b002.webp", "caption"]);
    const frameClass = variant === "polaroid" ? "pol" : "pf";
    assert.equal(markup.match(new RegExp(`<div class="${frameClass}">`, "gu")).length, 2);
    assert.ok(markup.includes("First view") && markup.includes("Second view"));
    assert.doesNotMatch(markup, /<\/div><div class="cap">/u);
    assert.deepEqual(readingSequence(renderGallery({
      ...gallery,
      images: gallery.images.map(({ imageId }) => ({ imageId })),
    })), ["b001.webp", "b002.webp"]);
  }
});

test("every Beijing group caption follows every photo in both locale pages and deferred previews", () => {
  const galleries = beijing.pages.flatMap((page) => page.blocks)
    .filter((block) => block.type === "gallery");
  for (const locale of ["zh", "en"]) {
    for (const deferImages of [false, true]) {
      for (const gallery of galleries) {
        const markup = renderGallery(gallery, locale, deferImages);
        const expected = gallery.images.flatMap((item) => {
          const image = beijing.images.find((image) => image.id === item.imageId);
          return [image.filename, ...(item.caption ? ["caption"] : [])];
        });
        if (gallery.caption) expected.push("caption");
        assert.deepEqual(readingSequence(markup), expected, `${gallery.id} / ${locale} / deferred=${deferImages}`);
        if (gallery.images.length > 1) {
          assert.ok(gallery.caption, `${gallery.id} requires a gallery-level caption`);
          assert.ok(gallery.images.every((item) => !item.caption));
          assert.ok(markup.includes(renderToStaticMarkup(createElement("div", {
            className: "cap",
          }, gallery.caption[locale]))));
        }
      }
    }
  }
});

test("all journal captions render in both locales and deferred editor previews", () => {
  const root = new URL("../content/trips/", import.meta.url);
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const document = parseTripDocument(JSON.parse(readFileSync(
      new URL(`${entry.name}/content.json`, root), "utf8"
    )));
    for (const locale of ["zh", "en"]) {
      for (const deferImages of [false, true]) {
        const markup = renderToStaticMarkup(createElement(TripDocumentRenderer, {
          document: {
            ...document,
            pages: document.pages.map((page) => ({
              ...page,
              blocks: page.blocks.filter((block) => block.type === "gallery"),
            })),
          },
          locale,
          imageUrl: (filename) => `/images/${filename}`,
          deferImages,
        }));
        const expected = document.pages.flatMap((page) => page.blocks)
          .filter((block) => block.type === "gallery")
          .flatMap((gallery) => {
            const sequence = gallery.images.flatMap((item) => {
              const image = document.images.find((image) => image.id === item.imageId);
              return [image.thumbnailFilename ?? image.filename, ...(item.caption ? ["caption"] : [])];
            });
            if (gallery.caption) sequence.push("caption");
            for (const caption of [
              ...gallery.images.map((item) => item.caption),
              gallery.caption,
            ].filter(Boolean)) {
              const escaped = renderToStaticMarkup(createElement("span", null, caption[locale]))
                .replace(/^<span>|<\/span>$/gu, "").replace(/\n/gu, "<br/>");
              assert.ok(markup.includes(escaped), `${entry.name}: missing rendered ${locale} caption`);
            }
            return sequence;
          });
        assert.deepEqual(readingSequence(markup), expected,
          `${entry.name} / ${locale} / deferred=${deferImages}`);
      }
    }
  }
});

const chiangMai = parseTripDocument(JSON.parse(readFileSync(
  new URL("../content/trips/chiang-mai-2026/content.json", import.meta.url), "utf8"
)));

test("Chiang Mai galleries use matching frames when photo ratios differ by more than 2%", () => {
  const ratios = new Map(chiangMai.images.map(({ id, width, height }) => [id, width / height]));
  for (const block of chiangMai.pages.flatMap((page) => page.blocks)) {
    if (block.type !== "gallery" || block.images.length < 2) continue;
    const shapes = new Set(block.images.map((item) => item.shape));
    assert.equal(shapes.size, 1, `${block.id} needs a consistent shape`);
    if (shapes.has(undefined)) {
      const row = block.images.map(({ imageId }) => ratios.get(imageId));
      assert.ok(Math.max(...row) / Math.min(...row) <= 1.02, `${block.id} needs equal frames`);
    }
  }
});

test("illustrated field journals keep the map, schedules and photos in both reading modes", () => {
  const document = chiangMai;
  const { metadata, pages, images } = document;
  assert.equal(metadata.private, true);
  assert.equal(metadata.style, "field-journal");
  assert.deepEqual(pages[0].blocks[0].title, metadata.title);
  assert.equal(metadata.coverImageId, "p158");
  assert.equal(pages[0].blocks[0].backgroundImageId, "sketch-map");

  const photoIds = pages.flatMap((page) => page.blocks)
    .filter((block) => block.type === "gallery")
    .flatMap((block) => block.images.map(({ imageId }) => imageId));
  assert.equal(photoIds.length, 105);
  assert.ok(!photoIds.includes("p76"));
  const farmPair = pages.flatMap((page) => page.blocks)
    .find((block) => block.type === "gallery" && block.images.some((item) => item.imageId === "p81"));
  assert.deepEqual(farmPair.images.map((item) => item.imageId), ["p61", "p81"]);
  assert.deepEqual(new Set(photoIds), new Set(images.filter((image) => image.id !== "sketch-map")
    .map((image) => image.id)));
  assert.ok(images.every((image) => image.width > 0 && image.height > 0));

  for (const locale of ["zh", "en"]) {
    for (const deferImages of [false, true]) {
      const render = (doc) => renderToStaticMarkup(createElement(TripDocumentRenderer, {
        document: doc, locale, imageUrl: (filename) => "/images/" + filename, deferImages,
      }));
      const html = render(document);
      const map = html.match(/<nav class="journal-map".*?<\/nav>/su)?.[0];
      assert.ok(map);
      assert.deepEqual([...map.matchAll(/href="#([^"]+)"/gu)].map((match) => match[1]),
        ["day-1", "day-2", "day-3", "day-4", "day-5"]);
      for (const [, id] of html.matchAll(/href="#([^"]+)"/gu)) {
        assert.ok(html.includes(`id="${id}"`), `Missing destination ${id}`);
      }
      assert.equal(html.match(/class="tlwrap"/gu)?.length, 6);
      assert.equal(html.match(/class="journal-fold journal-memo"/gu)?.length, 6);
      assert.equal(html.match(/data-deferred-src=/gu)?.length ?? 0, deferImages ? 105 : 0);
      assert.doesNotMatch(render({ ...document, metadata: { ...metadata, style: "classic" } }),
        /journal-map|data-sketchbook|journal-fold/u);
    }
  }
});

test("Photo Story layout opt-ins match in both languages and isolated previews", () => {
  for (const [slug, expected] of [
    ["phuket-2026", "axis"], ["kansai-2025", "wide"], ["kansai-family-2024", "wide"],
    ["jiuzhaigou-2024", "wide"], ["macau-2023", "wide"], ["beijing-winter-awakening-2022", "wide"],
    ["sanya-winter-sun-2023", "wide"], ["guangzhou-weekend-2022", "wide"],
    ["shenyang-2022", "contained"], ["bangkok-2023", "contained"], ["unregistered", null],
  ]) {
    for (const style of ["photo-story", "classic", "field-journal"]) {
      for (const locale of ["zh", "en"]) for (const deferImages of [false, true]) {
        const markup = renderToStaticMarkup(createElement(TripDocumentRenderer, {
          document: { ...beijing, slug, metadata: { ...beijing.metadata, style }, pages: [] },
          locale, deferImages, imageUrl: String,
        }));
        assert.equal(markup.match(/data-photo-layout="([^"]+)"/)?.[1] ?? null,
          style === "photo-story" ? expected : null, `${slug} / ${style} / ${locale}`);
      }
    }
  }
});

test("Bangkok 2023 route renders only the flipbook magazine while other trips keep continuous reading", async () => {
  const bangkokEditionUrl = new URL("./BangkokEdition/index.tsx", import.meta.url).href;
  const tripPageUrl = new URL("../app/%5Blocale%5D/trips/%5Bslug%5D/page.tsx", import.meta.url).href;
  const tsxPaths = new Set([fileURLToPath(bangkokEditionUrl), fileURLToPath(tripPageUrl)]);
  const stubUrl = (name) => new URL(`./__stub__/${name}.mjs`, import.meta.url).href;
  const bangkokContentUrl = new URL("../content/trips/bangkok-2023/content.json", import.meta.url).href;
  const tripDocUrl = new URL("../lib/trip-document.ts", import.meta.url).href;

  const stubModules = new Map([
    [stubUrl("next-navigation"), `export function notFound() { throw new Error("NOT_FOUND"); }`],
    [stubUrl("next-link"), `import { createElement } from "react";
      export default function Link({ href, children, ...props }) { return createElement("a", { href, ...props }, children); }`],
    [stubUrl("site-header"), `import { createElement } from "react";
      export default function SiteHeader({ locale }) { return createElement("header", { className: "site-header", "data-locale": locale }); }`],
    [stubUrl("language-switcher"), `import { createElement } from "react";
      export default function LanguageSwitcher({ current, basePath }) { return createElement("nav", { "data-switcher": basePath, "data-locale": current }); }`],
    [stubUrl("trip-presentation"), `import { createElement } from "react";
      export default function TripPresentation({ locale, style, children }) { return createElement("div", { "data-trip-presentation": style, "data-locale": locale }, children); }`],
    [stubUrl("bangkok-meta"), `import { readFileSync } from "node:fs";
      import { parseTripDocument } from ${JSON.stringify(tripDocUrl)};
      export const SLUG = "bangkok-2023";
      export const img = (filename) => "https://example.test/travel/bangkok-2023/" + filename;
      export const document = parseTripDocument(JSON.parse(readFileSync(new URL(${JSON.stringify(bangkokContentUrl)}), "utf8")));`],
    [stubUrl("trips"), `import { createElement } from "react";
      export const loadedContentSlugs = [];
      export const locales = ["zh", "en"];
      export const dict = { zh: { back: "返回" }, en: { back: "Back" } };
      export function getAllTripSlugs() { return ["bangkok-2023", "bangkok-2026"]; }
      export function getTrip(slug) {
        if (slug === "bangkok-2023") return { slug, style: "photo-story", coverImage: "cover.webp", private: true, title: { zh: "天黑前赶上了河风", en: "Before the Last Light" } };
        if (slug === "bangkok-2026") return { slug, style: "classic", coverImage: "cover2.webp", private: true, title: { zh: "曼谷", en: "Bangkok" } };
        return undefined;
      }
      export async function loadTripContent(slug, locale) {
        loadedContentSlugs.push(slug + ":" + locale);
        return {
          sections: [{ id: "cover", marker: "01", label: "Cover", detail: "" }],
          Content: () => createElement("article", { id: "cover", "data-continuous-reader": slug }),
        };
      }`],
  ]);

  const routeHooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (stubModules.has(specifier)) return { url: specifier, shortCircuit: true };
      if (specifier === "next/navigation") return { url: stubUrl("next-navigation"), shortCircuit: true };
      if (specifier === "next/link") return { url: stubUrl("next-link"), shortCircuit: true };
      if (specifier === "@/components/SiteHeader") return { url: stubUrl("site-header"), shortCircuit: true };
      if (specifier === "@/components/LanguageSwitcher") return { url: stubUrl("language-switcher"), shortCircuit: true };
      if (specifier === "@/components/TripPresentation") return { url: stubUrl("trip-presentation"), shortCircuit: true };
      if (specifier === "@/lib/trips") return { url: stubUrl("trips"), shortCircuit: true };
      if (specifier === "@/content/trips/bangkok-2023/meta") return { url: stubUrl("bangkok-meta"), shortCircuit: true };
      if (specifier === "@/components/BangkokEdition") return { url: bangkokEditionUrl, shortCircuit: true };
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (stubModules.has(url)) return { format: "module", shortCircuit: true, source: stubModules.get(url) };
      if (url.startsWith("file:") && tsxPaths.has(fileURLToPath(url))) {
        return {
          format: "module",
          shortCircuit: true,
          source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
            compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX },
          }).outputText,
        };
      }
      return nextLoad(url, context);
    },
  });

  try {
    const { default: BangkokEdition } = await import(bangkokEditionUrl);
    const { default: TripPage } = await import(tripPageUrl);
    const { loadedContentSlugs } = await import(stubUrl("trips"));

    for (const locale of ["zh", "en"]) {
      const editionMarkup = renderToStaticMarkup(createElement(BangkokEdition, { locale }));
      assert.match(editionMarkup, new RegExp(`<main lang="${locale === "zh" ? "zh-CN" : "en"}"`));
      assert.match(editionMarkup, /<iframe\b[^>]*sandbox="allow-scripts"/);
      assert.doesNotMatch(editionMarkup, /href="#cover"|连续阅读|Scroll through the journal/);

      const pageMarkup = renderToStaticMarkup(
        await TripPage({ params: Promise.resolve({ locale, slug: "bangkok-2023" }) })
      );
      assert.match(pageMarkup, /<iframe\b[^>]*sandbox="allow-scripts"/);
      assert.doesNotMatch(pageMarkup, /data-trip-presentation|data-continuous-reader|href="#cover"/);
    }
    assert.deepEqual(loadedContentSlugs, [], "bangkok-2023 should not load continuous-reading content");

    for (const locale of ["zh", "en"]) {
      const otherMarkup = renderToStaticMarkup(
        await TripPage({ params: Promise.resolve({ locale, slug: "bangkok-2026" }) })
      );
      assert.match(otherMarkup, /data-trip-presentation="classic"/);
      assert.match(otherMarkup, /data-continuous-reader="bangkok-2026"/);
      assert.doesNotMatch(otherMarkup, /<iframe\b/);
    }
    assert.deepEqual(loadedContentSlugs, ["bangkok-2026:zh", "bangkok-2026:en"]);
  } finally {
    routeHooks.deregister();
  }
});
