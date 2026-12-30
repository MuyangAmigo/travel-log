import { notFound } from "next/navigation";
import {
  locales,
  getAllTripSlugs,
  getTrip,
  loadTripContent,
  type Locale,
} from "@/lib/trips";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BangkokEdition from "@/components/BangkokEdition";
import SiteHeader from "@/components/SiteHeader";
import TripPresentation from "@/components/TripPresentation";

export function generateStaticParams() {
  const slugs = getAllTripSlugs();
  return locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const trip = getTrip(slug);
  if (!trip) return {};
  return {
    title: trip.title[locale as Locale] ?? trip.title.zh,
  };
}

export default async function TripPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;
  const trip = getTrip(slug);
  if (!trip) notFound();

  const tripContent =
    slug === "bangkok-2023" ? null : await loadTripContent(slug, loc);
  if (slug !== "bangkok-2023" && !tripContent) notFound();
  const Content = tripContent?.Content;

  return (
    <>
      <SiteHeader
        locale={loc}
        backToIndex
        mainContentId="trip-main"
        languageSwitcher={
          <LanguageSwitcher
            current={loc}
            basePath={`/trips/${slug}`}
            forceDocumentNavigation={trip.private}
            mode="toggle"
          />
        }
      />
      {slug === "bangkok-2023" ? (
        <BangkokEdition locale={loc} />
      ) : (
        Content && (
          <TripPresentation
            locale={loc}
            sections={tripContent.sections}
            style={trip.style}
            coverImage={trip.coverImage}
          >
            <Content />
          </TripPresentation>
        )
      )}
    </>
  );
}
