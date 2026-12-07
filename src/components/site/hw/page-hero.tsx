import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { localePath, type Locale } from "@/lib/i18n";

export type Crumb = { href: string; label: string };

/**
 * İç sayfaların üst bölümü. Koyu zemin, şeffaf menünün üstünde okunur kalır.
 */
export function HwPageHero({
  eyebrow,
  title,
  lead,
  image,
  crumbs = [],
  locale,
  homeLabel,
  meta,
  children,
  short,
}: {
  eyebrow?: string;
  title: string;
  lead?: string | null;
  image?: string | null;
  crumbs?: Crumb[];
  locale: Locale;
  homeLabel: string;
  meta?: { value: string; label: string }[];
  children?: React.ReactNode;
  /** Metin ağırlıklı sayfalarda daha alçak başlık. */
  short?: boolean;
}) {
  return (
    <section className={`hw-page ${short ? "hw-page--short" : ""}`}>
      {image && (
        <div className="hw-page__bg">
          <Image src={image} alt="" fill sizes="100vw" priority />
        </div>
      )}
      <div className="hw-page__shade" />
      <div className="hw-wrap hw-page__in">
        <p className="hw-page__crumb">
          <Link href={localePath(locale, "/")}>{homeLabel}</Link>
          {crumbs.map((c) => (
            <span key={c.href} style={{ display: "contents" }}>
              <ChevronRight size={12} aria-hidden />
              <Link href={localePath(locale, c.href)}>{c.label}</Link>
            </span>
          ))}
        </p>
        {eyebrow && <p className="hw-eyebrow hw-eyebrow--light">{eyebrow}</p>}
        <h1 className="hw-page__title">{title}</h1>
        {lead && <p className="hw-page__lead">{lead}</p>}
        {meta && meta.length > 0 && (
          <dl className="hw-page__meta">
            {meta.map((m) => (
              <div key={m.label}>
                <strong>{m.value}</strong>
                <span>{m.label}</span>
              </div>
            ))}
          </dl>
        )}
        {children}
      </div>
    </section>
  );
}
