import type { Metadata } from "next";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import { HwPageHero } from "@/components/site/hw/page-hero";
import { ContactForm } from "@/components/site/contact-form";
import { OfficeMap } from "@/components/site/office-map";
import { BRAND } from "@/lib/constants";
import { getSiteProjects } from "@/lib/queries";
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
    title: "İletişim",
    description:
      "Hardworker Construction ile iletişime geçin. Gazimağusa ofisimiz, telefon ve WhatsApp hattımız üzerinden size yardımcı olalım.",
    alternates: {
      canonical: localePath(l, "/iletisim"),
      languages: Object.fromEntries(
        LOCALES.map((x) => [x, `${siteUrl()}${localePath(x, "/iletisim")}`])
      ),
    },
  };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);
  const projects = await getSiteProjects(l);

  return (
    <>
      <HwPageHero
        short
        locale={l}
        homeLabel={d.nav.home}
        crumbs={[{ href: "/iletisim", label: d.nav.contact }]}
        eyebrow={d.common.contactUs}
        title={d.nav.contact}
        lead="Projelerimiz, fiyatlar ve ödeme planları hakkında merak ettiğiniz her şeyi sorun."
        image={projects[1]?.cover ?? projects[0]?.cover ?? null}
      />

      <section className="hw-sec">
        <div className="hw-wrap hw-two">
          <div className="hw-box" style={{ minWidth: 0, padding: "32px 30px" }}>
            <h3>Mesaj gönderin</h3>
            <p className="hw-note" style={{ marginBottom: 20 }}>
              Formu doldurun, satış danışmanımız en kısa sürede sizinle iletişime geçsin.
            </p>
            <ContactForm />
          </div>

          <aside className="hw-aside">
            <div className="hw-box">
              <h3>Ofisimiz</h3>
              <ul className="hw-contact-list">
                <li>
                  <MapPin size={16} />
                  <div>
                    <strong>Adres</strong>
                    <a href={BRAND.mapsUrl} target="_blank" rel="noreferrer">
                      {BRAND.address}
                    </a>
                  </div>
                </li>
                <li>
                  <Phone size={16} />
                  <div>
                    <strong>Telefon</strong>
                    <a href={`tel:${BRAND.phoneRaw}`}>{BRAND.phone}</a>
                    <a href={`tel:${BRAND.phone2Raw}`}>{BRAND.phone2}</a>
                  </div>
                </li>
                <li>
                  <Mail size={16} />
                  <div>
                    <strong>E-posta</strong>
                    <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
                  </div>
                </li>
                <li>
                  <Clock size={16} />
                  <div>
                    <strong>Çalışma saatleri</strong>
                    <span>Pazartesi – Cumartesi · 09:00 – 18:00</span>
                  </div>
                </li>
              </ul>
              <a
                href={`https://wa.me/${BRAND.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="hw-btn"
                style={{ width: "100%", marginTop: 20, background: "#1f9d55" }}
              >
                <MessageCircle size={16} /> WhatsApp ile yazın
              </a>
            </div>

            <div className="hw-map">
              <OfficeMap />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
