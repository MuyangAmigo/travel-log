import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

process.env.NEXT_PUBLIC_BASE_PATH = "/travel-log";

const siteHeaderUrl = new URL("./SiteHeader.tsx", import.meta.url);
const languageSwitcherUrl = new URL("./LanguageSwitcher.tsx", import.meta.url);
const themeToggleUrl = new URL("./ThemeToggle.tsx", import.meta.url);
const basePathUrl = new URL("../lib/base-path.ts", import.meta.url);
const mockNextLinkUrl = "data:text/javascript,export default function Link({ href, children, ...props }) { return globalThis.__mockCreateElement('a', { href, 'data-next-link': 'true', ...props }, children); }";
const mockTripsUrl = "data:text/javascript," + encodeURIComponent(`
export const locales = ["zh", "en"];
export const dict = {
  zh: {
    siteTitle: "Junjie 的旅行手记",
    tagline: "走过的路，遇过的人，吃过的饭。",
    back: "返回",
    moreOptions: "更多选项",
    edit: "编辑旅行手记",
  },
  en: {
    siteTitle: "Junjie's Travel Journal",
    tagline: "Paths walked. People met. Meals eaten.",
    back: "Back",
    moreOptions: "More options",
    edit: "Edit journal",
  },
};
`);

globalThis.__mockCreateElement = createElement;

const transpiledUrls = new Set([
  siteHeaderUrl.href,
  languageSwitcherUrl.href,
  themeToggleUrl.href,
]);

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/link") {
      return { url: mockNextLinkUrl, shortCircuit: true };
    }
    if (specifier === "@/lib/trips") {
      return { url: mockTripsUrl, shortCircuit: true };
    }
    if (specifier === "@/lib/base-path") {
      return { url: basePathUrl.href, shortCircuit: true };
    }
    if (specifier === "@/components/ThemeToggle") {
      return { url: themeToggleUrl.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!transpiledUrls.has(url)) return nextLoad(url, context);
    return {
      format: "module",
      shortCircuit: true,
      source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }).outputText,
    };
  },
});

const { default: SiteHeader } = await import(siteHeaderUrl.href);
const { default: LanguageSwitcher } = await import(languageSwitcherUrl.href);
hooks.deregister();

test("LanguageSwitcher toggle mode swaps its icon and target based on current locale", () => {
  const zhMarkup = renderToStaticMarkup(
    createElement(LanguageSwitcher, {
      current: "zh",
      basePath: "/trips/phuket-2026",
      mode: "toggle",
    })
  );
  assert.match(zhMarkup, /class="lang-toggle"/u);
  assert.match(zhMarkup, /data-lang-icon="en"/u);
  assert.match(zhMarkup, /href="\/en\/trips\/phuket-2026"/u);
  assert.match(zhMarkup, /data-next-link="true"/u);
  assert.match(zhMarkup, /hrefLang="en"/u);
  assert.match(zhMarkup, /aria-label="Switch to English"/u);
  assert.equal((zhMarkup.match(/<a\b/gu) ?? []).length, 1);

  const enPrivateMarkup = renderToStaticMarkup(
    createElement(LanguageSwitcher, {
      current: "en",
      basePath: "/trips/bangkok-2023",
      forceDocumentNavigation: true,
      mode: "toggle",
    })
  );
  assert.match(enPrivateMarkup, /data-lang-icon="zh"/u);
  assert.match(enPrivateMarkup, /href="\/travel-log\/zh\/trips\/bangkok-2023"/u);
  assert.doesNotMatch(enPrivateMarkup, /data-next-link/u);
  assert.match(enPrivateMarkup, /hrefLang="zh"/u);
  assert.match(enPrivateMarkup, /aria-label="切换到中文"/u);
});

test("LanguageSwitcher defaults to segmented mode for the index dock", () => {
  const markup = renderToStaticMarkup(
    createElement(LanguageSwitcher, { current: "zh" })
  );
  assert.match(markup, /<nav class="lang-switch"/u);
  assert.equal((markup.match(/<a\b/gu) ?? []).length, 2);
  assert.match(markup, /aria-current="page"/u);
});

test("SiteHeader puts theme and language in the expandable tray with edit as the pinned default icon", () => {
  const markup = renderToStaticMarkup(
    createElement(SiteHeader, {
      locale: "zh",
      backToIndex: true,
      mainContentId: "trip-main",
      languageSwitcher: createElement(LanguageSwitcher, {
        current: "zh",
        basePath: "/trips/phuket-2026",
        mode: "toggle",
      }),
    })
  );
  assert.equal((markup.match(/<header\b/gu) ?? []).length, 1);
  assert.match(markup, /href="#trip-main" class="skip-link"/u);
  assert.match(markup, /class="site-brand" aria-label="返回 Junjie 的旅行手记"/u);
  assert.match(markup, /class="site-brand-back"/u);
  assert.match(markup, /class="site-actions site-actions-expandable"/u);
  assert.match(markup, /class="site-actions-tray"/u);
  assert.match(markup, /class="site-edit-link"/u);
  assert.match(markup, /href="\/edit"/u);
  assert.match(markup, /class="theme-toggle"/u);
  assert.match(markup, /class="lang-toggle"/u);
  assert.doesNotMatch(markup, /site-header-more|popoverTarget/u);
  assert.ok(markup.indexOf('class="theme-toggle"') < markup.indexOf('class="lang-toggle"'));
  assert.ok(markup.indexOf('class="lang-toggle"') < markup.indexOf('class="site-edit-link"'));
});

test("SiteHeader renders only ThemeToggle without an expandable tray when language and edit are omitted", () => {
  const markup = renderToStaticMarkup(
    createElement(SiteHeader, {
      locale: "zh",
      showEditorLink: false,
      backToIndex: true,
    })
  );
  assert.equal((markup.match(/<header\b/gu) ?? []).length, 1);
  assert.doesNotMatch(markup, /site-actions-expandable|site-actions-tray/u);
  assert.doesNotMatch(markup, /href="\/edit"/u);
  assert.match(markup, /class="theme-toggle"/u);
});

test("sticky header scroll clearance is scoped to #trip-main so chapter scroll-margin-top is not compounded", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /#trip-main\s*\{[^}]*scroll-margin-top:\s*80px;/u);
  assert.doesNotMatch(css, /scroll-padding-top\s*:/u);
});
