import Image from "next/image";
import Link from "next/link";
import { Phone, MessageCircle, MapPin, Mail } from "lucide-react";
import { FacebookIcon, InstagramIcon, YoutubeIcon } from "@/components/brand/social-icons";
import { BRAND } from "@/lib/constants";
import { localePath, type Locale } from "@/lib/i18n";
import type { Dict } from "@/i18n";
import { Cinzel } from "next/font/google";

// Yalnızca imza satırında kullanılır; ayrı yüklenir.
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

export type FooterProject = { slug: string; name: string };

/**
 * Site alt bölümü. Her sayfada görünür; sosyal hesaplar logodan tek tıkla
 * açılır, telefon ve WhatsApp doğrudan erişilebilir.
 */
export function HwFooter({
  projects,
  locale,
  d,
}: {
  projects: FooterProject[];
  locale: Locale;
  d: Dict;
}) {
  const sosyal = [
    { href: BRAND.social.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: BRAND.social.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: BRAND.social.youtube, label: "YouTube", Icon: YoutubeIcon },
  ];

  return (
    <footer className="hw-foot">
      <div className="hw-wrap hw-foot__top">
        <div className="hw-foot__brand">
          <Image src="/brand/logo.png" alt="Hardworker" width={34} height={39} />
          <p>{BRAND.fullName}</p>
          <div className="hw-foot__social">
            {sosyal.map(({ href, label, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}>
                <Icon size={17} />
              </a>
            ))}
          </div>
        </div>

        <nav className="hw-foot__col" aria-label={d.nav.projects}>
          <h3>{d.nav.projects}</h3>
          {projects.map((p) => (
            <Link key={p.slug} href={localePath(locale, `/projeler/${p.slug}`)}>
              {p.name}
            </Link>
          ))}
        </nav>

        <nav className="hw-foot__col" aria-label={d.nav.subMenu}>
          <h3>Hardworker</h3>
          <Link href={localePath(locale, "/hakkimizda")}>{d.nav.about}</Link>
          <Link href={localePath(locale, "/neden-kibris")}>{d.nav.whyCyprus}</Link>
          <Link href={localePath(locale, "/iletisim")}>{d.nav.contact}</Link>
          <Link href={localePath(locale, "/kvkk")}>{d.footer.legal}</Link>
          <Link href={localePath(locale, "/gizlilik")}>{d.footer.privacy}</Link>
        </nav>

        <div className="hw-foot__col hw-foot__col--contact">
          <h3>{d.nav.contact}</h3>
          <a href={`tel:${BRAND.phoneRaw}`}>
            <Phone size={14} /> {BRAND.phone}
          </a>
          <a href={`https://wa.me/${BRAND.whatsapp}`} target="_blank" rel="noreferrer">
            <MessageCircle size={14} /> {d.common.whatsapp}
          </a>
          <a href={`mailto:${BRAND.email}`}>
            <Mail size={14} /> {BRAND.email}
          </a>
          <a href={BRAND.mapsUrl} target="_blank" rel="noreferrer">
            <MapPin size={14} /> {BRAND.address}
          </a>
        </div>
      </div>

      <div className="hw-wrap hw-foot__legal">
        <span>
          © {new Date().getFullYear()} {BRAND.fullName} — {d.footer.rights}
        </span>
        <span>
          <Link href={localePath(locale, "/kvkk")}>{d.footer.legal}</Link> ·{" "}
          <Link href={localePath(locale, "/gizlilik")}>{d.footer.privacy}</Link>
        </span>
      </div>
      <span className="hw-foot__giant" aria-hidden>
        HARDWORKER
      </span>
      <p className={`hw-foot__credit ${cinzel.className}`}>
        Designed and powered by <strong>PARLA</strong>
      </p>
    </footer>
  );
}
