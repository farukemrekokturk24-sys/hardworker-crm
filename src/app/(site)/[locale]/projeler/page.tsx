import type { Metadata } from "next";
import { HwPageHero } from "@/components/site/hw/page-hero";
import { HwProjectsList } from "@/components/site/hw/projects-list";
import { getSiteProjects, getSiteStats } from "@/lib/queries";
import { getDict } from "@/i18n";
import { DEFAULT_LOCALE, LOCALES, isLocale, localePath } from "@/lib/i18n";
import { siteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);
  return {
    title: d.projects.pageTitle,
    description: d.projects.pageDescription,
    alternates: {
      canonical: localePath(l, "/projeler"),
      languages: Object.fromEntries(
        LOCALES.map((x) => [x, `${siteUrl()}${localePath(x, "/projeler")}`])
      ),
    },
  };
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);

  const [projects, stats] = await Promise.all([getSiteProjects(l), getSiteStats()]);

  return (
    <>
      <HwPageHero
        locale={l}
        homeLabel={d.nav.home}
        crumbs={[{ href: "/projeler", label: d.nav.projects }]}
        eyebrow={d.projects.eyebrow}
        title={d.projects.pageTitle}
        lead={d.projects.pageDescription}
        image={projects[0]?.cover ?? null}
        meta={[
          { value: String(stats.projects), label: d.projects.statProjects },
          { value: String(stats.ongoing), label: d.projects.statOngoing },
          { value: String(stats.completed), label: d.projects.statCompleted },
        ]}
      />

      <section className="hw-sec">
        <div className="hw-wrap">
          <HwProjectsList projects={projects} />
        </div>
      </section>
    </>
  );
}
