import type { ReactNode } from "react";
import Link from "next/link";
import { dict, type Locale } from "@/lib/trips";
import ThemeToggle from "@/components/ThemeToggle";

interface Props {
  locale: Locale;
  showEditorLink?: boolean;
  index?: boolean;
  years?: string[];
  backToIndex?: boolean;
  languageSwitcher?: ReactNode;
  mainContentId?: string;
}

export default function SiteHeader({
  locale,
  showEditorLink = true,
  index = false,
  years = [],
  backToIndex = false,
  languageSwitcher,
  mainContentId,
}: Props) {
  const t = dict[locale];
  const photo = (
    <img
      className="site-avatar"
      src="https://muyangamigo.github.io/junjieweb/images/profile_photo.jpeg"
      alt=""
      width={index ? 48 : 32}
      height={index ? 48 : 32}
      decoding="async"
    />
  );

  if (index) {
    return (
      <header className="index-hero">
        <Link href={`/${locale}`} className="index-brand">
          {photo}
          <div>
            <h1 className="site-title">{t.siteTitle}</h1>
            <p className="site-sub">{t.tagline}</p>
          </div>
        </Link>
        <svg className="index-flight" viewBox="0 0 310 94" fill="none" stroke="currentColor" aria-hidden="true">
          <circle cx="9" cy="68" r="4" fill="currentColor" />
          <path strokeDasharray="4 5" strokeLinecap="round" strokeWidth="1.5" d="M18 68C77 76 124 4 89 16C57 27 106 113 179 44" />
          <path fill="currentColor" stroke="none" d="M170 34l9 1 7-6-17-5 4-3 22 1 9-7q8-5 8-1t-6 8l-9 7-4 21-5 3-1-17-7 5-3 9-3 1 1-11-8-6Z" />
          <g transform="translate(261 47) rotate(12)">
            <circle r="42" strokeWidth="1.5" />
            <circle r="38" />
            <path d="M-34-11H34M-34 11H34" />
            <g fontFamily="Georgia, serif" textAnchor="middle" fill="currentColor" stroke="none">
              <text y="-19" fontSize="10" letterSpacing="2">TRAVEL</text>
              <text y="5" fontSize="14">{years.length > 1 ? `${years.at(-1)}–${years[0].slice(2)}` : years[0]}</text>
              <text y="26" fontSize="10" letterSpacing="3">LOG</text>
            </g>
          </g>
        </svg>
      </header>
    );
  }

  const brandAriaLabel = backToIndex
    ? locale === "zh"
      ? `返回 ${t.siteTitle}`
      : `Back to ${t.siteTitle}`
    : undefined;

  const editLink = showEditorLink ? (
    <Link
      href="/edit"
      className="site-edit-link"
      aria-label={t.edit}
      title={t.edit}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M13.5 6.5l4 4M4 20l4.4-1 10.3-10.3a2.8 2.8 0 00-4-4L4.4 15 4 20z" />
      </svg>
    </Link>
  ) : null;

  const hasExpandableTray = Boolean(editLink);

  return (
    <header className="site-header">
      {mainContentId && (
        <a href={`#${mainContentId}`} className="skip-link">
          {locale === "zh" ? "跳至正文" : "Skip to content"}
        </a>
      )}
      <Link href={`/${locale}`} className="site-brand" aria-label={brandAriaLabel}>
        {backToIndex && (
          <span className="site-brand-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </span>
        )}
        {photo}
        <span className="site-brand-title">{t.siteTitle}</span>
        {backToIndex && (
          <span className="site-brand-back" aria-hidden="true">
            {t.back}
          </span>
        )}
      </Link>
      <div className={hasExpandableTray ? "site-actions site-actions-expandable" : "site-actions"}>
        {hasExpandableTray ? (
          <>
            <div className="site-actions-tray">
              <div className="site-actions-tray-inner">
                <ThemeToggle locale={locale} />
                {languageSwitcher}
              </div>
            </div>
            {editLink}
          </>
        ) : (
          <>
            <ThemeToggle locale={locale} />
            {languageSwitcher}
          </>
        )}
      </div>
    </header>
  );
}
