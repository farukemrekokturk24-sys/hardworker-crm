import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { HwPageHero } from "@/components/site/hw/page-hero";
import { getSiteProjects, getSiteStats } from "@/lib/queries";
import { getDict } from "@/i18n";
import { DEFAULT_LOCALE, LOCALES, isLocale, localePath } from "@/lib/i18n";
import { siteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

const KURULUS = 2008;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  return {
    title: "Hakkımızda",
    description:
      "Hardworker Construction, Kuzey Kıbrıs'ta 18 yılı aşkın tecrübeyle zamanında teslim edilen, kaliteli ve güvenilir konut projeleri geliştirir.",
    alternates: {
      canonical: localePath(l, "/hakkimizda"),
      languages: Object.fromEntries(
        LOCALES.map((x) => [x, `${siteUrl()}${localePath(x, "/hakkimizda")}`])
      ),
    },
  };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);
  const [projects, stats] = await Promise.all([getSiteProjects(l), getSiteStats()]);
  const yil = new Date().getFullYear() - KURULUS;

  return (
    <>
      <HwPageHero
        locale={l}
        homeLabel={d.nav.home}
        crumbs={[{ href: "/hakkimizda", label: d.nav.about }]}
        eyebrow="Hardworker Construction Ltd."
        title={`${yil} yıldır Kıbrıs'ta yaşam alanları inşa ediyoruz`}
        lead="Her projede aynı disiplini uyguluyoruz: sağlam mühendislik, dürüst iletişim ve zamanında teslim."
        image={projects[0]?.cover ?? null}
        meta={[
          { value: `${yil}+`, label: d.end.statYears },
          { value: String(stats.projects), label: d.end.statProjects },
          { value: `${stats.units}`, label: d.end.statUnits },
          { value: `${stats.sold}`, label: "Teslim edilen daire" },
        ]}
      />

      <section className="hw-sec">
        <div className="hw-wrap hw-two">
          <div data-reveal style={{ minWidth: 0 }}>
            <p className="hw-eyebrow">Biz kimiz</p>
            <h2 className="hw-h2" style={{ marginTop: 12 }}>
              Yenilikçi bir vizyon,
              <br />
              <em>güvenilir</em> bir imza
            </h2>
            <div className="hw-prose" style={{ marginTop: 22 }}>
              <p>
                Hardworker Construction, Gazimağusa merkezli bir inşaat ve gayrimenkul
                geliştirme şirketidir. Kuruluşumuzdan bu yana Kuzey Kıbrıs&apos;ta onlarca
                konut projesi geliştirdik ve yüzlerce aileyi yeni evleriyle buluşturduk.
              </p>
              <p>
                Bizim için bir proje, yalnızca bir yapı değil; içinde yaşanacak bir hayattır.
                Bu yüzden her projede konumu, mimariyi, sosyal alanları ve altyapıyı birlikte
                planlıyoruz. Eğitim kurumlarına yakınlık, denize erişim ve huzurlu bir çevre
                seçtiğimiz arsaların ortak özelliğidir.
              </p>
              <p>
                Yurt dışından yatırım yapan müşterilerimiz için süreci baştan sona yönetiyoruz:
                tapu işlemleri, ödeme planı, eşya paketi ve kiralama desteği dahil.
              </p>
            </div>
            <Link href={localePath(l, "/projeler")} className="hw-cta-pill" style={{ marginTop: 30 }}>
              <span>{d.common.allProjects}</span>
              <i>
                <ArrowUpRight size={16} />
              </i>
            </Link>
          </div>

          <div className="hw-about__pics" data-reveal style={{ ["--d" as string]: "120ms" }}>
            {projects.slice(0, 2).map((p) => (
              <figure key={p.slug} className="hw-pic">
                {p.cover && <Image src={p.cover} alt={p.name} fill sizes="(max-width: 900px) 50vw, 22vw" />}
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="hw-sec hw-sec--tint">
        <div className="hw-wrap">
          <div className="hw-sec__head" data-reveal>
            <p className="hw-eyebrow">Değerlerimiz</p>
            <h2 className="hw-h2">Her projede aynı taahhüt</h2>
          </div>
          <div className="hw-grid">
            {d.values.map((v, i) => (
              <div
                key={v.title}
                className={`hw-tile ${i === 0 ? "hw-tile--dark" : ""}`}
                data-reveal
                style={{ ["--d" as string]: `${i * 70}ms` }}
              >
                <span className="hw-tile__n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
