"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { localePath } from "@/lib/i18n";
import { formatPrice } from "@/lib/utils";
import type { SiteProject } from "@/lib/queries";
import { HwPrice } from "./price";
import { useSite } from "./ctx";

type Filtre = "all" | "ONGOING" | "COMPLETED" | "SOLD_OUT";

/** Satışta ve rezerve dairesi kalmayan proje tükenmiş sayılır. */
function tukendi(p: SiteProject) {
  return p.totalUnits > 0 && p.availableUnits === 0 && p.reservedUnits === 0;
}

export function HwProjectsList({ projects }: { projects: SiteProject[] }) {
  const { locale, d } = useSite();
  const [f, setF] = useState<Filtre>("all");

  const filtreler: { key: Filtre; label: string }[] = [
    { key: "all", label: d.projects.filterAll },
    { key: "ONGOING", label: "Devam Eden" },
    { key: "COMPLETED", label: "Tamamlanan" },
    { key: "SOLD_OUT", label: d.common.soldOut },
  ];

  const liste = useMemo(() => {
    if (f === "all") return projects;
    if (f === "SOLD_OUT") return projects.filter(tukendi);
    return projects.filter((p) => p.status === f && !tukendi(p));
  }, [projects, f]);

  return (
    <>
      <div className="hw-filters">
        {filtreler.map((x) => {
          const adet =
            x.key === "all"
              ? projects.length
              : x.key === "SOLD_OUT"
                ? projects.filter(tukendi).length
                : projects.filter((p) => p.status === x.key && !tukendi(p)).length;
          if (!adet && x.key !== "all") return null;
          return (
            <button
              key={x.key}
              type="button"
              className={`hw-chip ${f === x.key ? "is-on" : ""}`}
              onClick={() => setF(x.key)}
              aria-pressed={f === x.key}
            >
              {x.label} ({adet})
            </button>
          );
        })}
      </div>

      {liste.length === 0 ? (
        <p className="hw-note">{d.projects.empty}</p>
      ) : (
        <div className="hw-plist">
          {liste.map((p, i) => (
            <Kart key={p.slug} p={p} index={i} locale={locale} d={d} />
          ))}
        </div>
      )}
    </>
  );
}

function Kart({
  p,
  index,
  locale,
  d,
}: {
  p: SiteProject;
  index: number;
  locale: ReturnType<typeof useSite>["locale"];
  d: ReturnType<typeof useSite>["d"];
}) {
  const bitti = tukendi(p);
  const href = localePath(locale, `/projeler/${p.slug}`);
  // Tükenen projede de iletişim açık kalır: gelen kişi lead olarak düşer ve
  // ekip onu satıştaki projeye yönlendirir.
  const wa = `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(
    `Merhaba, ${p.name} projesi hakkında bilgi almak istiyorum.`
  )}`;

  return (
    <article className="hw-pcard" data-reveal style={{ ["--d" as string]: `${(index % 3) * 90}ms` }}>
      <Link href={href} className="hw-pcard__media" data-cursor={d.common.explore} aria-label={p.name}>
        {p.cover && <Image src={p.cover} alt={p.name} fill sizes="(max-width: 900px) 100vw, 33vw" />}
        <div className="hw-pcard__tags">
          {bitti ? (
            <span className="is-sold">{d.common.soldOut}</span>
          ) : (
            <span className={p.status === "COMPLETED" ? "is-done" : ""}>{p.statusLabel}</span>
          )}
          {p.types && <span>{p.types}</span>}
        </div>
      </Link>

      <div className="hw-pcard__body">
        <h3>
          <Link href={href}>{p.name}</Link>
        </h3>
        {p.tagline && <p className="hw-pcard__tag">{p.tagline}</p>}

        <dl className="hw-pcard__rows">
          {p.district && (
            <div className="hw-pcard__row">
              <dt>Konum</dt>
              <dd>{p.district}</dd>
            </div>
          )}
          {p.delivery && (
            <div className="hw-pcard__row">
              <dt>{d.common.delivery}</dt>
              <dd>{p.delivery}</dd>
            </div>
          )}
          <div className="hw-pcard__row">
            <dt>{bitti ? "Durum" : "Satıştaki daire"}</dt>
            <dd>{bitti ? d.common.soldOut : `${p.availableUnits} / ${p.totalUnits}`}</dd>
          </div>
          {p.hasPrice && !bitti && (
            <div className="hw-pcard__row">
              <dt>Başlangıç</dt>
              <dd>
                <HwPrice
                  price={p.minPrice !== null ? formatPrice(p.minPrice) : null}
                  projectName={p.name}
                />
              </dd>
            </div>
          )}
        </dl>
      </div>

      <div className="hw-pcard__foot">
        <Link href={href} className="hw-btn">
          {d.common.explore}
          <ArrowUpRight size={15} />
        </Link>
        <a href={wa} target="_blank" rel="noreferrer" className="hw-btn hw-btn--line">
          <MessageCircle size={15} />
          {d.common.contactUs}
        </a>
      </div>
    </article>
  );
}
