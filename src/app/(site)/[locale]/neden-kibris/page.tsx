import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { HwPageHero } from "@/components/site/hw/page-hero";
import { getSiteProjects } from "@/lib/queries";
import { getCampaignItems } from "@/lib/campaign";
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
  return {
    title: "Neden Kıbrıs?",
    description:
      "Kuzey Kıbrıs'ta gayrimenkul yatırımı: yükselen değerler, güçlü kira talebi ve şeffaf satın alma süreci.",
    alternates: {
      canonical: localePath(l, "/neden-kibris"),
      languages: Object.fromEntries(
        LOCALES.map((x) => [x, `${siteUrl()}${localePath(x, "/neden-kibris")}`])
      ),
    },
  };
}

// Yatırım gerekçeleri. Kampanya iddiası içermez — indirim, kira garantisi ve
// vade metinleri müşteriden teyit gelene kadar yalnızca panelden açılan
// kampanya listesinde yayınlanır (bkz. src/lib/campaign.ts).
const NEDENLER = [
  {
    title: "Yükselen gayrimenkul değerleri",
    text: "Sınırlı arsa arzı ve artan talep, Kuzey Kıbrıs'ta gayrimenkulün değerini koruyor.",
  },
  {
    title: "Güçlü kira talebi",
    text: "Üniversite öğrencileri ve turizm kaynaklı yoğun kiralama talebi, yıl boyu süren bir kira geliri anlamına geliyor.",
  },
  {
    title: "Yılda 300 güneşli gün",
    text: "Akdeniz iklimi, temiz denizi ve yaşam kalitesiyle Kıbrıs yalnızca bir yatırım değil, yaşanacak bir yer.",
  },
  {
    title: "Uluslararası eğitim merkezi",
    text: "Gazimağusa ve çevresi, binlerce uluslararası öğrenciye ev sahipliği yapan üniversitelere komşu.",
  },
  {
    title: "Kolay ulaşım",
    text: "Türkiye'den sık uçuşlar, Avrupa'ya yakınlık ve gelişen havalimanı altyapısı ile adaya erişim kolaylaşıyor.",
  },
  {
    title: "Şeffaf satın alma süreci",
    text: "Tapu işlemleri, satın alma izni ve sözleşme süreçlerinde baştan sona yanınızdayız.",
  },
];

const ADIMLAR = [
  {
    t: "Proje ve daire seçimi",
    d: "Bütçenize ve amacınıza uygun seçenekleri birlikte belirliyoruz. Yerinde gezi ya da 360° sanal tur düzenliyoruz.",
  },
  {
    t: "Rezervasyon",
    d: "Seçtiğiniz daire için rezervasyon bedeli alınır ve daire sizin adınıza bloke edilir.",
  },
  {
    t: "Sözleşme ve peşinat",
    d: "Satış sözleşmesi imzalanır, peşinat ödenir. Güncel peşinat ve vade koşullarını satış ekibimiz paylaşır.",
  },
  {
    t: "Taksitler ve inşaat takibi",
    d: "Kalan tutar belirlenen vadeyle ödenir. İnşaat ilerlemesini düzenli olarak paylaşırız.",
  },
  {
    t: "Tapu ve teslim",
    d: "Satın alma izni ve tapu işlemleri tamamlanır, anahtarınızı teslim alırsınız.",
  },
];

export default async function WhyCyprusPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);
  const [projects, campaign] = await Promise.all([getSiteProjects(l), getCampaignItems()]);

  return (
    <>
      <HwPageHero
        locale={l}
        homeLabel={d.nav.home}
        crumbs={[{ href: "/neden-kibris", label: d.nav.whyCyprus }]}
        eyebrow={d.common.investmentGuide}
        title="Neden Kuzey Kıbrıs?"
        lead="Akdeniz'in ortasında, yükselen değerler ve güçlü kira talebi sunan bir yatırım adresi."
        image={projects.find((p) => p.cover)?.cover ?? null}
      />

      <section className="hw-sec">
        <div className="hw-wrap">
          <div className="hw-sec__head" data-reveal>
            <p className="hw-eyebrow">Avantajlar</p>
            <h2 className="hw-h2">
              Yatırımınızı <em>değerlendiren</em> altı neden
            </h2>
          </div>
          <div className="hw-grid">
            {NEDENLER.map((r, i) => (
              <div
                key={r.title}
                className={`hw-tile ${i === 1 ? "hw-tile--dark" : ""}`}
                data-reveal
                style={{ ["--d" as string]: `${i * 70}ms` }}
              >
                <span className="hw-tile__n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {campaign.length > 0 && (
        <section className="hw-sec hw-sec--tint">
          <div className="hw-wrap">
            <div className="hw-sec__head" data-reveal>
              <p className="hw-eyebrow">Ödeme</p>
              <h2 className="hw-h2">Güncel koşullar</h2>
            </div>
            <div className="hw-grid">
              {campaign.map((c, i) => (
                <div
                  key={c.title}
                  className="hw-tile"
                  data-reveal
                  style={{ ["--d" as string]: `${i * 70}ms` }}
                >
                  <span className="hw-tile__n">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="hw-sec">
        <div className="hw-wrap">
          <div className="hw-sec__head" data-reveal>
            <p className="hw-eyebrow">Süreç</p>
            <h2 className="hw-h2">Satın alma adım adım</h2>
            <p className="hw-lead">
              Yurt dışından yatırım yapıyorsanız bile süreci baştan sona biz yönetiriz.
            </p>
          </div>
          <ol className="hw-steps hw-steps--light">
            {ADIMLAR.map((s, i) => (
              <li
                key={s.t}
                className="hw-step"
                data-reveal
                style={{ ["--d" as string]: `${i * 80}ms` }}
              >
                <span className="hw-step__bar" />
                <h3>
                  {String(i + 1).padStart(2, "0")} — {s.t}
                </h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="hw-sec hw-sec--tight">
        <div className="hw-wrap">
          <div className="hw-contact" data-reveal>
            <div>
              <p className="hw-eyebrow">{d.end.contactEyebrow}</p>
              <p className="hw-contact__big">
                Size özel ödeme planını
                <br />
                birlikte hazırlayalım.
              </p>
            </div>
            <div className="hw-contact__acts">
              <Link href={localePath(l, "/iletisim")} className="hw-cta-pill">
                <span>Danışmanla görüşün</span>
                <i>
                  <ArrowUpRight size={16} />
                </i>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
