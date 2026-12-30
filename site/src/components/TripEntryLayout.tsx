"use client";

import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";

export type TripEntrySection = {
  id: string;
  marker: string;
  label: string;
  detail: string;
};

type TripEntryLayoutProps = {
  children: ReactNode;
  className?: string;
  locale: "zh" | "en";
  sections?: readonly TripEntrySection[];
};

const COPY = {
  zh: {
    navigation: "旅程章节",
    current: "当前章节",
    progress: "阅读进度",
    page: "第 {page} 页",
    marker: "页面 {page}",
  },
  en: {
    navigation: "Trip chapters",
    current: "Current chapter",
    progress: "Reading progress",
    page: "Page {page}",
    marker: "PAGE {page}",
  },
} as const;

function getText(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

function truncate(value: string, maxLength = 110): string {
  return value.length > maxLength
    ? `${value.slice(0, maxLength - 1).trimEnd()}…`
    : value;
}

function getMarker(card: HTMLElement, page: string, locale: "zh" | "en") {
  if (card.dataset.tripMarker) return card.dataset.tripMarker;

  const dayCircle = card.querySelector(".day-circle");
  if (dayCircle) {
    const parts = Array.from(dayCircle.querySelectorAll(":scope > span"))
      .map(getText)
      .filter(Boolean);
    const marker = parts.length > 0 ? parts.join(" ") : getText(dayCircle);
    if (marker) return marker;
  }

  return COPY[locale].marker.replace("{page}", page);
}

function getLabel(card: HTMLElement, page: string, locale: "zh" | "en") {
  return (
    card.dataset.tripLabel ||
    getText(card.querySelector(".day-title")) ||
    getText(card.querySelector(".cover-title")) ||
    getText(card.querySelector(".nbox-lbl")) ||
    getText(card.querySelector(".bill h4")) ||
    COPY[locale].page.replace("{page}", page)
  );
}

function getDetail(card: HTMLElement) {
  if (card.dataset.tripDetail) return card.dataset.tripDetail;

  const subtitle = getText(card.querySelector(".day-sub"));
  if (subtitle) return subtitle;

  const coverDetail = [
    getText(card.querySelector(".cover-subtitle")),
    getText(card.querySelector(".cover-date")),
  ]
    .filter(Boolean)
    .join(" · ");
  if (coverDetail) return coverDetail;

  return truncate(getText(card.querySelector(".jtxt p")));
}

function discoverSections(
  cards: HTMLElement[],
  locale: "zh" | "en"
): TripEntrySection[] {
  const discovered = new Map<string, TripEntrySection>();

  cards.forEach((card, index) => {
    const page = String(index + 1).padStart(2, "0");
    const id = card.dataset.tripSection?.trim() || `trip-section-${index + 1}`;
    card.dataset.tripSection = id;

    if (!discovered.has(id)) {
      if (!card.id) card.id = id;
      discovered.set(id, {
        id,
        marker: getMarker(card, page, locale),
        label: getLabel(card, page, locale),
        detail: getDetail(card),
      });
    }
  });

  return Array.from(discovered.values());
}

export default function TripEntryLayout({
  children,
  className,
  locale,
  sections,
}: TripEntryLayoutProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [visibleSections, setVisibleSections] = useState<readonly TripEntrySection[]>(
    sections ?? []
  );
  const [activeId, setActiveId] = useState(sections?.[0]?.id ?? "");
  const [pageTurns, setPageTurns] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const chaptersId = useId();
  const chaptersToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const viewport = root?.ownerDocument.defaultView;
    if (!root || !viewport) return;

    const cards = Array.from(root.querySelectorAll<HTMLElement>(".card-wrap"));
    if (cards.length === 0) return;

    setPageTurns(!!root.querySelector("[data-sketchbook]"));
    const discoveredSections = discoverSections(cards, locale);
    const nextSections = sections?.length ? sections : discoveredSections;
    setVisibleSections(nextSections);
    setActiveId((current) =>
      nextSections.some((section) => section.id === current)
        ? current
        : nextSections[0]?.id ?? ""
    );

    let frame = 0;

    const syncActiveSection = () => {
      viewport.cancelAnimationFrame(frame);
      frame = viewport.requestAnimationFrame(() => {
        const activationLine = viewport.innerHeight * 0.34;
        let active = cards[0];

        for (const card of cards) {
          if (card.getBoundingClientRect().top > activationLine) break;
          active = card;
        }

        // A short final chapter may never reach the activation line.
        const scroller = root.ownerDocument.scrollingElement;
        if (scroller && scroller.scrollTop > 0
          && scroller.scrollTop + viewport.innerHeight >= scroller.scrollHeight - 2) {
          active = cards[cards.length - 1];
        }

        const nextId = active.dataset.tripSection;
        if (nextId) setActiveId(nextId);
      });
    };

    syncActiveSection();
    const observer =
      typeof viewport.ResizeObserver === "undefined" ? null : new viewport.ResizeObserver(syncActiveSection);
    cards.forEach((card) => observer?.observe(card));
    viewport.addEventListener("scroll", syncActiveSection, { passive: true });
    viewport.addEventListener("resize", syncActiveSection);

    return () => {
      viewport.cancelAnimationFrame(frame);
      observer?.disconnect();
      viewport.removeEventListener("scroll", syncActiveSection);
      viewport.removeEventListener("resize", syncActiveSection);
    };
  }, [locale, sections, children]);

  function navigateSection(event: MouseEvent<HTMLElement>, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const root = rootRef.current;
    const target = root?.ownerDocument.getElementById(id);
    if (!root || !target) return;
    event.preventDefault();
    setChaptersOpen(false);
    if (event.currentTarget.closest(".trip-entry-disclosure")) {
      chaptersToggleRef.current?.focus({ preventScroll: true });
    }
    target.scrollIntoView({ block: "start", behavior: pageTurns ? "instant" : "auto" });
    const viewport = root.ownerDocument.defaultView;
    if (pageTurns) {
      if (event.currentTarget.matches("main")) target.focus({ preventScroll: true });
      const leaf = target.querySelector<HTMLElement>(".journal-leaf");
      if (leaf && viewport?.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
        const forward = visibleSections.findIndex((section) => section.id === id) > activeIndex;
        leaf.style.transformOrigin = forward ? "left top" : "right top";
        leaf.animate([
          { transform: "perspective(1600px) rotateY(0deg)", opacity: 1 },
          { transform: `perspective(1600px) rotateY(${forward ? -92 : 92}deg)`, opacity: 0 },
        ], { duration: 540, easing: "cubic-bezier(.28,.62,.32,1)" });
      }
    }
    setActiveId(id);
    if (viewport === window) {
      viewport.history.replaceState(null, "", `#${encodeURIComponent(id)}`);
    }
  }

  const activeIndex = Math.max(
    0,
    visibleSections.findIndex((section) => section.id === activeId)
  );
  const activeSection = visibleSections[activeIndex] ?? visibleSections[0];
  const labels = COPY[locale];

  function turnLink(step: number, label: string) {
    const section = visibleSections[activeIndex + step];
    return section ? (
      <a className="journal-arrow" href={`#${section.id}`}
        aria-label={`${label} · ${section.label}`} title={section.label}
        onClick={(event) => navigateSection(event, section.id)}>
        {step < 0 ? "←" : "→"}
      </a>
    ) : <span />;
  }

  return (
    <div
      ref={rootRef}
      className={["trip-entry-layout", className].filter(Boolean).join(" ")}
    >
      <aside className="trip-entry-rail trip-entry-rail-left">
        <nav className="trip-entry-rail-card" aria-label={labels.navigation}>
          <div className="trip-entry-rail-kicker">{labels.navigation}</div>
          <div className="trip-entry-nav">
            {visibleSections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={(event) => navigateSection(event, section.id)}
                className={section.id === activeId ? "active" : undefined}
                aria-current={section.id === activeId ? "location" : undefined}
              >
                <span className="trip-entry-nav-marker">{section.marker}</span>
                <span>{section.label}</span>
              </a>
            ))}
          </div>
        </nav>
      </aside>

      <div className="trip-entry-compact">
        {activeSection && (
          <div
            onKeyDown={(event) => {
              if (event.key === "Escape" && chaptersOpen) {
                event.preventDefault();
                setChaptersOpen(false);
                chaptersToggleRef.current?.focus();
              }
            }}
          >
            {pageTurns && turnLink(-1, locale === "zh" ? "上一页" : "Previous page")}
            <button
              ref={chaptersToggleRef}
              type="button"
              className="trip-entry-disclosure-toggle"
              aria-expanded={chaptersOpen}
              aria-controls={chaptersId}
              onClick={() => setChaptersOpen((open) => !open)}
            >
              <span>{activeSection.marker}</span>
              <strong>{activeSection.label}</strong>
            </button>
            {pageTurns && turnLink(1, locale === "zh" ? "下一页" : "Next page")}
            <div
              id={chaptersId}
              className="trip-entry-disclosure"
              data-open={chaptersOpen}
              inert={!chaptersOpen}
              aria-hidden={!chaptersOpen}
            >
              <div>
                <nav aria-label={labels.navigation}>
                  {visibleSections.map((section) => (
                    <a key={section.id} href={`#${section.id}`} onClick={(event) => navigateSection(event, section.id)}>
                      <span>{section.marker}</span>
                      {section.label}
                    </a>
                  ))}
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      <main id="trip-main" tabIndex={-1} className="trip-entry-main" onClick={pageTurns ? (event) => {
        const target = event.target as Element;
        const link = target.closest<HTMLAnchorElement>("a[data-page-link]");
        if (link) navigateSection(event, link.hash.slice(1));
      } : undefined}>
        {children}
      </main>

      <aside className="trip-entry-rail trip-entry-rail-right">
        {activeSection && (
          <div className="trip-entry-rail-card" aria-live="polite">
            <div className="trip-entry-rail-kicker">{labels.current}</div>
            <div className="trip-entry-current-marker">{activeSection.marker}</div>
            <h2>{activeSection.label}</h2>
            <p>{activeSection.detail}</p>
            <div
              className="trip-entry-progress"
              role="progressbar"
              aria-label={labels.progress}
              aria-valuemin={1}
              aria-valuemax={visibleSections.length}
              aria-valuenow={activeIndex + 1}
            >
              <span
                style={{
                  transform: `scaleX(${(activeIndex + 1) / visibleSections.length})`,
                }}
              />
            </div>
            <div className="trip-entry-progress-label">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(visibleSections.length).padStart(2, "0")}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
