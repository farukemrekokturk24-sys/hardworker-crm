import type { Metadata } from "next";
import { HwHome } from "@/components/site/hw/home";
import { getSiteProjects, getInteriorShots, getSiteStats } from "@/lib/queries";
import { getCampaignItems } from "@/lib/campaign";
import { INTERIOR_FALLBACK } from "@/lib/site-media";
import { DEFAULT_LOCALE, LOCALES, LOCALE_OG, isLocale, localePath } from "@/lib/i18n";
import { siteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

// Şirketin kuruluş yılı — "18+ yıl" gibi sabit sayı yazmak yerine hesaplanır.
const KURULUS = 2008;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  return {
    title: "Hardworker Construction — Her Proje Yeni Bir Hayat",
    description:
      "Kuzey Kıbrıs Gazimağusa'da 18 yılı aşkın tecrübeyle zamanında teslim edilen yaşam projeleri: Luxera Salamis, Sunrise Platinium, Premium, Diamond ve Gold.",
    alternates: {
      canonical: localePath(l, "/"),
      languages: Object.fromEntries(LOCALES.map((x) => [x, `${siteUrl()}${localePath(x, "/")}`])),
    },
    openGraph: { locale: LOCALE_OG[l] },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;

  const [projects, interiors, stats, campaign] = await Promise.all([
    getSiteProjects(l),
    getInteriorShots(10),
    getSiteStats(),
    getCampaignItems(),
  ]);

  return (
    <HwHome
      projects={projects}
      interiors={interiors.length >= 4 ? interiors : [...INTERIOR_FALLBACK]}
      campaign={campaign}
      stats={{
        years: new Date().getFullYear() - KURULUS,
        projects: stats.projects,
        units: stats.units,
      }}
      key={l}
    />
  );
}
