import Link from "next/link";
import { dict, type Locale } from "@/lib/trips";
import ThemeToggle from "@/components/ThemeToggle";

interface Props {
  locale: Locale;
  showEditorLink?: boolean;
  index?: boolean;
  years?: string[];
}

const EDITOR_LABELS: Record<Locale, string> = {
  zh: "编辑",
  en: "Edit",
};

export default function SiteHeader({
  locale,
  showEditorLink = true,
  index = false,
  years = [],
}: Props) {
  const editorLabel = EDITOR_LABELS[locale];
  const photo = (
    <img
      className="site-avatar"
      src="https://muyangamigo.github.io/junjieweb/images/profile_photo.jpeg"
      alt=""
      width={48}
      height={48}
      decoding="async"
    />
  );

  if (index) {
    return (
      <header className="index-hero">
        <Link href={`/${locale}`} className="index-brand">
          {photo}
          <div>
            <h1 className="site-title">{dict[locale].siteTitle}</h1>
            <p className="site-sub">{dict[locale].tagline}</p>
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

  return (
    <header className="site-header">
      <Link href={`/${locale}`} className="site-brand">
        {photo}
        <span>{dict[locale].siteTitle}</span>
      </Link>
      <div className="site-actions">
        {showEditorLink && (
          <Link
            href="/edit"
            className="site-edit-link"
            aria-label={editorLabel}
            title={editorLabel}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M13.5 6.5l4 4M4 20l4.4-1 10.3-10.3a2.8 2.8 0 00-4-4L4.4 15 4 20z" />
            </svg>
            <span>{editorLabel}</span>
          </Link>
        )}
        <ThemeToggle locale={locale} />
      </div>
    </header>
  );
}
