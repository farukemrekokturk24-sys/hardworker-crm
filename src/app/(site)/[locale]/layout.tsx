import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DwellTracker } from "@/components/site/dwell-tracker";
import { PriceGateProvider } from "@/components/site/price-gate";
import { Assistant } from "@/components/site/assistant";
import { SiteLocaleProvider } from "@/components/site/hw/ctx";
import { HwShell } from "@/components/site/hw/shell";
import { HwFooter } from "@/components/site/hw/footer";
import { HwFloating } from "@/components/site/hw/floating";
import { canSeePrices } from "@/lib/visitor";
import { getAssistantData } from "@/lib/assistant";
import { prisma } from "@/lib/prisma";
import { getDict } from "@/i18n";
import { LOCALES, isLocale, isReadyLocale } from "@/lib/i18n";
import "../site.css";

/**
 * Çevirisi tamamlanmamış dil arama motorlarına verilmez; adres doğrudan
 * açılırsa çalışır ama dizine girmez.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (isLocale(locale) && !isReadyLocale(locale)) {
    return { robots: { index: false, follow: false } };
  }
  return {};
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const d = getDict(locale);

  const [unlocked, projects, assistant] = await Promise.all([
    canSeePrices(),
    prisma.project.findMany({
      where: { published: true },
      select: { slug: true, name: true },
      orderBy: { order: "asc" },
    }),
    getAssistantData(),
  ]);

  return (
    <PriceGateProvider unlocked={unlocked}>
      <SiteLocaleProvider locale={locale} dict={d}>
        <HwShell>
          <main>{children}</main>
          <HwFooter projects={projects} locale={locale} d={d} />
          <HwFloating />
          <DwellTracker />
          <Assistant data={assistant} />
        </HwShell>
      </SiteLocaleProvider>
    </PriceGateProvider>
  );
}
