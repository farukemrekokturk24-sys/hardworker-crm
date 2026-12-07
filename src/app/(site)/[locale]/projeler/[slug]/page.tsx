import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  MapPin, CheckCircle2, Download, Phone, ArrowUpRight, MessageCircle,
} from "lucide-react";
import { Gallery } from "@/components/site/gallery";
import { UnitTable, type PublicUnit } from "@/components/site/unit-table";
import { AppointmentForm } from "@/components/site/appointment-form";
import { GatePageContext } from "@/components/site/price-gate";
import { PaymentPlanner } from "@/components/site/payment-planner";
import { ProjectHeroMedia } from "@/components/site/project-hero-media";
import { SectionNav } from "@/components/site/project-sections";
import { HwPageHero } from "@/components/site/hw/page-hero";
import { HwPrice } from "@/components/site/hw/price";
import { HwTourCard } from "@/components/site/hw/tour";
import { getProjectBySlug } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { trackView, canSeePrices } from "@/lib/visitor";
import { projectVideo } from "@/lib/media";
import { paymentTermsPublished } from "@/lib/campaign";
import { PROJECT_STATUS_LABELS, BRAND, projectTour } from "@/lib/constants";
import { formatPrice, formatArea } from "@/lib/utils";
import { getDict } from "@/i18n";
import { DEFAULT_LOCALE, LOCALES, isLocale, localePath } from "@/lib/i18n";
import { siteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string; locale: string }> };
type SpecialTerm = { downPct: number; benefitTr: string };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const p = await prisma.project.findFirst({
    where: { slug, published: true },
    select: { name: true, seoTitle: true, seoDescription: true, tagline: true, coverImage: true },
  });
  if (!p) return { title: "Proje bulunamadı" };
  return {
    title: p.seoTitle ?? p.name,
    description: p.seoDescription ?? p.tagline ?? undefined,
    alternates: {
      canonical: localePath(l, `/projeler/${slug}`),
      languages: Object.fromEntries(
        LOCALES.map((x) => [x, `${siteUrl()}${localePath(x, `/projeler/${slug}`)}`])
      ),
    },
    openGraph: {
      title: p.seoTitle ?? p.name,
      description: p.seoDescription ?? p.tagline ?? undefined,
      images: p.coverImage ? [p.coverImage] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: Params) {
  const { slug, locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);

  const [project, showPrices, termsPublic] = await Promise.all([
    getProjectBySlug(slug),
    canSeePrices(),
    paymentTermsPublished(),
  ]);
  if (!project) notFound();

  await trackView({ projectId: project.id, action: "VIEW" });

  const units: PublicUnit[] = project.units.map((u) => ({
    id: u.id,
    unitNo: u.unitNo,
    type: u.type,
    definition: u.definition,
    floor: u.floor,
    grossArea: u.grossArea,
    terraceArea: u.terraceArea,
    gardenArea: u.gardenArea,
    facing: u.facing,
    price: showPrices ? u.price : null,
    hasPrice: u.price !== null,
    currency: u.currency,
    status: u.status,
    blockName: u.block?.name ?? null,
  }));

  const available = units.filter((u) => u.status === "AVAILABLE");
  const reserved = units.filter((u) => u.status === "RESERVED");
  const prices = project.units
    .filter((u) => u.status === "AVAILABLE")
    .map((u) => u.price)
    .filter((v): v is number => !!v);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const areas = units.map((u) => u.grossArea).filter((v): v is number => !!v);
  const types = [...new Set(units.map((u) => u.type))];
  // Rezerve daire varken proje tükenmiş sayılmaz.
  const noneFree = units.length > 0 && available.length === 0;
  const soldOut = noneFree && reserved.length === 0;
  const lastUnits = noneFree && reserved.length > 0;

  const features = (project.features as string[] | null) ?? [];
  const amenities = (project.amenities as { icon: string; labelTr: string }[] | null) ?? [];
  const terms = (project.specialTerms as SpecialTerm[] | null) ?? [];
  const vid = projectVideo(project.slug);
  // Arkasında gerçek tur olmayan projede 360 bölümü hiç basılmaz.
  const tour = projectTour(project.slug, project.tourUrl);

  const heroImages = project.images
    .filter((i) => ["exterior", "render", "interior"].includes(i.category))
    .slice(0, 5)
    .map((i) => i.url);

  const sections = [
    { id: "genel", label: "Genel Bakış" },
    { id: "daireler", label: "Daireler ve Fiyatlar" },
    ...(termsPublic || project.downPaymentPct ? [{ id: "odeme", label: "Ödeme Planı" }] : []),
    ...(project.images.length ? [{ id: "galeri", label: "Galeri" }] : []),
    { id: "konum", label: "Konum ve İletişim" },
  ];

  const wa = `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(
    `Merhaba, ${project.name} projesi hakkında bilgi almak istiyorum.`
  )}`;

  return (
    <>
      <GatePageContext projectId={project.id} projectName={project.name} />

      {/* ================================================================ HERO */}
      <HwPageHero
        locale={l}
        homeLabel={d.nav.home}
        crumbs={[
          { href: "/projeler", label: d.nav.projects },
          { href: `/projeler/${project.slug}`, label: project.name },
        ]}
        eyebrow={
          soldOut
            ? d.common.soldOut
            : lastUnits
              ? `Son ${reserved.length} daire · rezerve`
              : PROJECT_STATUS_LABELS[project.status]
        }
        title={project.name}
        lead={project.tagline}
        image={project.heroImage ?? project.coverImage ?? heroImages[0] ?? null}
        meta={[
          ...(project.deliveryLabel
            ? [{ value: project.deliveryLabel, label: d.common.delivery }]
            : []),
          {
            value: soldOut ? d.common.soldOut : `${available.length}/${units.length}`,
            label: "Satıştaki daire",
          },
          ...(areas.length
            ? [
                {
                  value: `${formatArea(Math.min(...areas))}–${formatArea(Math.max(...areas))}`,
                  label: "Alan aralığı",
                },
              ]
            : []),
        ]}
      >
        <div className="hw-page__acts">
          <a href={wa} target="_blank" rel="noreferrer" className="hw-cta-pill">
            <span>{d.common.contactUs}</span>
            <i>
              <ArrowUpRight size={16} />
            </i>
          </a>
          <a href={`tel:${BRAND.phoneRaw}`} className="hw-cta-pill hw-cta-pill--light">
            <span>{BRAND.phone}</span>
            <i>
              <Phone size={15} />
            </i>
          </a>
        </div>
      </HwPageHero>

      {/* Dönen proje medyası — ön cephe önce gelir */}
      {(vid || heroImages.length > 0) && (
        <section className="hw-sec hw-sec--tight">
          <div className="hw-wrap">
            <div className="hw-media-frame">
              <ProjectHeroMedia
                video={vid?.video}
                poster={vid?.poster}
                images={heroImages}
                alt={project.name}
              />
            </div>
          </div>
        </section>
      )}

      <SectionNav sections={sections} />

      {/* ============================================================ GENEL */}
      <section id="genel" className="hw-sec" style={{ scrollMarginTop: "7rem" }}>
        <div className="hw-wrap hw-two">
          <div style={{ minWidth: 0 }}>
            {project.descriptionTr && (
              <div data-reveal>
                <p className="hw-eyebrow">Proje hakkında</p>
                <h2 className="hw-h2" style={{ marginTop: 12 }}>
                  {project.name}
                </h2>
                <div className="hw-prose" style={{ marginTop: 20 }}>
                  <p style={{ whiteSpace: "pre-line" }}>{project.descriptionTr}</p>
                </div>
              </div>
            )}

            {features.length > 0 && (
              <div data-reveal style={{ marginTop: 44 }}>
                <p className="hw-eyebrow">Öne çıkan özellikler</p>
                <div className="hw-feats" style={{ marginTop: 18 }}>
                  {features.map((f) => (
                    <div key={f} className="hw-feat">
                      <CheckCircle2 size={17} />
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {amenities.length > 0 && (
              <div data-reveal style={{ marginTop: 44 }}>
                <p className="hw-eyebrow">Bina donanımı</p>
                <div className="hw-filters" style={{ marginTop: 18, marginBottom: 0 }}>
                  {amenities.map((a) => (
                    <span key={a.labelTr} className="hw-chip" style={{ cursor: "default" }}>
                      {a.labelTr}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="hw-aside">
            <div className="hw-box">
              <h3>Özet</h3>
              <dl className="hw-dl">
                {minPrice !== null && (
                  <div>
                    <dt>Başlangıç fiyatı</dt>
                    <dd>
                      <HwPrice
                        price={showPrices && minPrice ? formatPrice(minPrice) : null}
                        projectId={project.id}
                        projectName={project.name}
                      />
                    </dd>
                  </div>
                )}
                {types.length > 0 && (
                  <div>
                    <dt>Daire tipleri</dt>
                    <dd>{types.join(" · ")}</dd>
                  </div>
                )}
                {project.downPaymentPct && (
                  <div>
                    <dt>Peşinat</dt>
                    <dd>%{project.downPaymentPct}</dd>
                  </div>
                )}
                {(project.district || project.city) && (
                  <div>
                    <dt>Konum</dt>
                    <dd>{[project.district, project.city].filter(Boolean).join(", ")}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="hw-box">
              <h3>Yerinde görün</h3>
              <p className="hw-note" style={{ marginBottom: 16 }}>
                Satış danışmanımız size özel gezi planlasın. Uzaktaysanız görüntülü tur
                düzenleyebiliriz.
              </p>
              <AppointmentForm projectId={project.id} projectName={project.name} />
            </div>

            {tour && (
              <HwTourCard url={tour.url} label={tour.label} projectName={project.name} />
            )}

            <div className="hw-box">
              <h3>{d.nav.contact}</h3>
              <div style={{ display: "grid", gap: 8 }}>
                <a href={`tel:${BRAND.phoneRaw}`} className="hw-btn hw-btn--line">
                  <Phone size={15} /> {BRAND.phone}
                </a>
                <a href={wa} target="_blank" rel="noreferrer" className="hw-btn hw-btn--line">
                  <MessageCircle size={15} /> {d.common.whatsapp}
                </a>
                {project.paymentPlanUrl && termsPublic && (
                  <a
                    href={project.paymentPlanUrl}
                    className="hw-btn hw-btn--line"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Download size={15} /> Ödeme Planı (PDF)
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* ========================================================== DAİRELER */}
      <section id="daireler" className="hw-sec hw-sec--tint" style={{ scrollMarginTop: "7rem" }}>
        <div className="hw-wrap">
          <div className="hw-sec__head" data-reveal>
            <p className="hw-eyebrow">Envanter</p>
            <h2 className="hw-h2">Daireler ve fiyatlar</h2>
            <p className="hw-lead">
              Durum anlık güncellenir. Blok ve tipe göre filtreleyin, size uygun daireyi bulun.
            </p>
          </div>
          <div className="hw-scroll">
            <UnitTable units={units} projectId={project.id} projectName={project.name} />
          </div>
        </div>
      </section>

      {/* ============================================================ ÖDEME */}
      {(termsPublic || project.downPaymentPct) && (
        <section id="odeme" className="hw-sec" style={{ scrollMarginTop: "7rem" }}>
          <div className="hw-wrap">
            <div className="hw-sec__head" data-reveal>
              <p className="hw-eyebrow">Ödeme</p>
              <h2 className="hw-h2">Ödeme planı</h2>
              <p className="hw-lead">
                {termsPublic && project.paymentTermsTr
                  ? project.paymentTermsTr
                  : `%${project.downPaymentPct ?? 35} peşinat. Kalan tutarın vadesi ve güncel koşullar için satış ekibimizle görüşün.`}
              </p>
            </div>

            {/* Kademeli indirim ve kira garantisi metinleri müşteriden teyit
                gelene kadar yayınlanmaz; panelden açılır. */}
            {termsPublic && terms.length > 0 && (
              <div className="hw-grid" style={{ marginBottom: 28 }}>
                {terms.map((t, i) => (
                  <div
                    key={t.downPct}
                    className="hw-tile"
                    data-reveal
                    style={{ ["--d" as string]: `${i * 70}ms` }}
                  >
                    <span className="hw-tile__n">%{t.downPct} peşinatta</span>
                    <p style={{ marginTop: 12, fontSize: 14, lineHeight: 1.6, color: "var(--hw-soft)" }}>
                      {t.benefitTr}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <PaymentPlanner
              basePrice={showPrices ? minPrice : null}
              hasPrice={minPrice !== null}
              defaultDownPct={project.downPaymentPct ?? 35}
              defaultMonths={project.installmentMonths ?? 36}
              terms={termsPublic ? terms : []}
              projectId={project.id}
              projectName={project.name}
            />

            <p className="hw-note" style={{ marginTop: 20, maxWidth: 720 }}>
              Hesaplama bilgilendirme amaçlıdır. Fiyatlar ve koşullar değişebilir; güncel
              teklif için satış danışmanımızla görüşün.
            </p>
          </div>
        </section>
      )}

      {/* =========================================================== GALERİ */}
      {project.images.length > 0 && (
        <section id="galeri" className="hw-sec hw-sec--tint" style={{ scrollMarginTop: "7rem" }}>
          <div className="hw-wrap">
            <div className="hw-sec__head" data-reveal>
              <p className="hw-eyebrow">Görseller</p>
              <h2 className="hw-h2">Proje galerisi</h2>
              <p className="hw-lead">Dış mekân, iç mekân, kat planları ve inşaat ilerlemesi.</p>
            </div>
            <Gallery images={project.images} projectName={project.name} />
          </div>
        </section>
      )}

      {/* ============================================================ KONUM */}
      <section id="konum" className="hw-sec" style={{ scrollMarginTop: "7rem" }}>
        <div className="hw-wrap">
          <div className="hw-contact" data-reveal>
            <div>
              <p className="hw-eyebrow">Konum</p>
              <p className="hw-contact__big">
                {[project.district, project.city].filter(Boolean).join(", ") || "Kuzey Kıbrıs"}
              </p>
              {project.address && (
                <p style={{ marginTop: 14, fontSize: 14, color: "rgba(255,255,255,0.7)" }}>
                  {project.address}
                </p>
              )}
            </div>
            <div className="hw-contact__acts">
              <Link href={localePath(l, "/iletisim")} className="hw-cta-pill">
                <span>{d.common.makeAppointment}</span>
                <i>
                  <ArrowUpRight size={16} />
                </i>
              </Link>
              {project.lat && project.lng && (
                <a
                  href={`https://maps.google.com/?q=${project.lat},${project.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hw-line"
                >
                  <MapPin size={16} /> {d.common.getDirections}
                </a>
              )}
              <a href={`tel:${BRAND.phoneRaw}`} className="hw-line">
                <Phone size={16} /> {BRAND.phone}
              </a>
              <a href={wa} target="_blank" rel="noreferrer" className="hw-line">
                <MessageCircle size={16} /> {d.common.whatsapp}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
