"use client";

import { Children, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import type { indexFilters } from "@/lib/index-filters";
import type { Locale } from "@/lib/trips";
import ThemeToggle from "@/components/ThemeToggle";

type IndexView = "gallery" | "list";
type IndexSort = "travel-date" | "recent-publication";

interface Props {
  children: ReactNode;
  locale: Locale;
  publishedOrder: number[];
  filters: ReturnType<typeof indexFilters>;
  languageSwitcher: ReactNode;
  labels: {
    group: string;
    gallery: string;
    list: string;
    sortBy: string;
    recentPublication: string;
    travelDate: string;
    controls: string;
    moreOptions: string;
    edit: string;
  };
}

const STORAGE_KEY = "travel-log-index-view";
const SORT_STORAGE_KEY = "travel-log-index-sort";

function isIndexView(value: string | null): value is IndexView {
  return value === "gallery" || value === "list";
}

function isIndexSort(value: string | null): value is IndexSort {
  return value === "travel-date" || value === "recent-publication";
}

export default function IndexViewSwitcher({
  children,
  locale,
  publishedOrder,
  filters: { entries, options, years },
  languageSwitcher,
  labels,
}: Props) {
  const [view, setView] = useState<IndexView>("gallery");
  const [sort, setSort] = useState<IndexSort>("travel-date");

  useEffect(() => {
    try {
      const savedView = window.localStorage.getItem(STORAGE_KEY);
      if (isIndexView(savedView)) setView(savedView);
      const savedSort = window.localStorage.getItem(SORT_STORAGE_KEY);
      if (isIndexSort(savedSort)) setSort(savedSort);
    } catch (error) {
      console.warn("Unable to read saved index preferences.", error);
    }
  }, []);

  function selectView(nextView: IndexView) {
    setView(nextView);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextView);
    } catch (error) {
      console.warn("Unable to save the index view preference.", error);
    }
  }

  function selectSort(nextSort: IndexSort) {
    setSort(nextSort);
    try {
      window.localStorage.setItem(SORT_STORAGE_KEY, nextSort);
    } catch (error) {
      console.warn("Unable to save the index sort preference.", error);
    }
  }

  const [country, setCountry] = useState("");
  const [year, setYear] = useState("");
  const zh = locale === "zh";
  const cards = Children.toArray(children);
  const order = sort === "recent-publication" ? publishedOrder : entries.map((_, i) => i);
  const matches = (place: string, date: string) => (i: number) =>
    (!place || entries[i].country === place) && (!date || entries[i].year === date);
  const countFor = (place: string, date: string) => order.filter(matches(place, date)).length;
  const visible = order.filter(matches(country, year));
  const places = [{ value: "", label: zh ? "全部" : "All" }, ...options]
    .map(option => ({ ...option, count: countFor(option.value, year) }));
  const countryLabel = zh ? "国家" : "Country";

  return (
    <>
      <div className="index-filters">
        <div className="country-tabs" role="group" aria-label={countryLabel}>
          {places.map(({ value, label, count }) => (
            <button key={value} type="button" aria-pressed={country === value}
              disabled={!count} onClick={() => setCountry(value)}>
              {label} <span>({count})</span>
            </button>
          ))}
        </div>
        <select className="country-picker" aria-label={countryLabel} value={country}
          onChange={event => setCountry(event.target.value)}>
          {places.map(({ value, label, count }) => (
            <option key={value} value={value} disabled={!count}>
              {value ? label : zh ? "全部国家" : "All countries"} ({count})
            </option>
          ))}
        </select>
        <select aria-label={zh ? "出游年份" : "Travel year"} value={year}
          onChange={event => setYear(event.target.value)}>
          <option value="">{zh ? "全部年份" : "All years"} ({countFor(country, "")})</option>
          {years.map(value => {
            const count = countFor(country, value);
            return <option key={value} value={value} disabled={!count}>{value} ({count})</option>;
          })}
        </select>
      </div>
      <span className="sr-only" role="status">
        {visible.length} {zh ? "篇手记" : visible.length === 1 ? "entry" : "entries"}
      </span>
      <div className="trip-grid" data-view={view}>
        {visible.map(index => cards[index])}
      </div>

      <aside className="index-controls" aria-label={labels.controls}>
        {languageSwitcher}
        <span className="control-divider" aria-hidden="true" />
        <div className="index-view-switch" role="group" aria-label={labels.group}>
          <button
            type="button"
            className={view === "gallery" ? "active" : ""}
            aria-label={labels.gallery}
            aria-pressed={view === "gallery"}
            title={labels.gallery}
            onClick={() => selectView("gallery")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
          </button>
          <button
            type="button"
            className={view === "list" ? "active" : ""}
            aria-label={labels.list}
            aria-pressed={view === "list"}
            title={labels.list}
            onClick={() => selectView("list")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="5" height="5" rx="1" />
              <path d="M12 6.5h9" />
              <rect x="3" y="15" width="5" height="5" rx="1" />
              <path d="M12 17.5h9" />
            </svg>
          </button>
        </div>
        <span className="control-divider" aria-hidden="true" />
        <button
          type="button"
          className="index-sort-button"
          popoverTarget="index-sort-options"
          aria-label={`${labels.sortBy}: ${sort === "travel-date" ? labels.travelDate : labels.recentPublication}`}
          title={`${labels.sortBy}: ${sort === "travel-date" ? labels.travelDate : labels.recentPublication}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h11M4 18h6" />
          </svg>
        </button>
        <div id="index-sort-options" className="index-sort-options" popover="auto" role="group" aria-label={labels.sortBy}>
          <label>
            <input
              type="radio"
              name="trip-sort"
              checked={sort === "travel-date"}
              onChange={() => selectSort("travel-date")}
            />
            {labels.travelDate}
          </label>
          <label>
            <input
              type="radio"
              name="trip-sort"
              checked={sort === "recent-publication"}
              onChange={() => selectSort("recent-publication")}
            />
            {labels.recentPublication}
          </label>
        </div>
        <ThemeToggle locale={locale} />
        <button
          type="button"
          className="index-more-button"
          popoverTarget="index-more-options"
          aria-label={labels.moreOptions}
          title={labels.moreOptions}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="5" cy="12" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="19" cy="12" r="1.5" />
          </svg>
        </button>
        <div id="index-more-options" className="index-more-options" popover="auto">
          <Link href="/edit">{labels.edit}</Link>
        </div>
      </aside>
    </>
  );
}
