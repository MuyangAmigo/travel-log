import Link from "next/link";
import type { Locale } from "@/lib/trips";
import { locales } from "@/lib/trips";
import { withBasePath } from "@/lib/base-path";

interface Props {
  current: Locale;
  basePath?: string;
  forceDocumentNavigation?: boolean;
  mode?: "segmented" | "toggle";
}

const LABELS: Record<Locale, string> = {
  zh: "中文",
  en: "EN",
};

const SWITCH_LABELS: Record<Locale, string> = {
  zh: "切换到中文",
  en: "Switch to English",
};

export default function LanguageSwitcher({
  current,
  basePath = "",
  forceDocumentNavigation = false,
  mode = "segmented",
}: Props) {
  if (mode === "toggle") {
    const target: Locale = current === "zh" ? "en" : "zh";
    const href = `/${target}${basePath}`;
    const label = SWITCH_LABELS[target];
    const icon =
      target === "en" ? (
        <svg className="lang-toggle-icon" data-lang-icon="en" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4.5" />
          <path d="M10.4 8.5H6.8v7h3.6M6.8 12h3M12.9 15.5v-7l4.3 7v-7" />
        </svg>
      ) : (
        <svg className="lang-toggle-icon" data-lang-icon="zh" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4.5" />
          <rect x="6.8" y="9" width="10.4" height="5.4" rx="0.8" />
          <path d="M12 6.5v11" />
        </svg>
      );

    if (forceDocumentNavigation) {
      return (
        <a
          href={withBasePath(href)}
          className="lang-toggle"
          hrefLang={target}
          lang={target}
          aria-label={label}
          title={label}
        >
          {icon}
        </a>
      );
    }

    return (
      <Link
        href={href}
        className="lang-toggle"
        hrefLang={target}
        lang={target}
        aria-label={label}
        title={label}
      >
        {icon}
      </Link>
    );
  }

  return (
    <nav className="lang-switch" aria-label={current === "zh" ? "语言" : "Language"}>
      {locales.map((l) => {
        const href = `/${l}${basePath}`;
        const className = l === current ? "active" : "";

        if (forceDocumentNavigation) {
          return (
            <a key={l} href={withBasePath(href)} className={className} hrefLang={l} lang={l} aria-current={l === current ? "page" : undefined}>
              {LABELS[l]}
            </a>
          );
        }

        return (
          <Link key={l} href={href} className={className} hrefLang={l} lang={l} aria-current={l === current ? "page" : undefined}>
            {LABELS[l]}
          </Link>
        );
      })}
    </nav>
  );
}
