"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowRight, Phone, MapPin, MessageCircle } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { SITE_IMG } from "@/lib/site-media";
import { localePath } from "@/lib/i18n";
import type { SiteProject } from "@/lib/queries";
import type { CampaignItem } from "@/lib/campaign";
import { Split, Count, Bite, Asterisk } from "./bits";
import { useSite } from "./ctx";

export type HomeStats = {
  years: number;
  projects: number;
  units: number;
};

export function HwHome({
  projects,
  interiors,
  campaign,
  stats,
}: {
  projects: SiteProject[];
  interiors: string[];
  campaign: CampaignItem[];
  stats: HomeStats;
}) {
  const { locale, d } = useSite();
  const yol = (p: string) => localePath(locale, p);

  return (
    <>
      {/* =========================================================== HERO */}
      <section className="hw-hero">
        <div className="hw-hero__frame">
          <div className="hw-hero__media">
            <video autoPlay muted loop playsInline poster="/video/hero.jpg" preload="auto">
              <source src="/video/hero-sm.mp4" type="video/mp4" media="(max-width: 767px)" />
              <source src="/video/hero.mp4" type="video/mp4" />
            </video>
          </div>
          <div className="hw-hero__shade" />

          <p className="hw-hero__note hw-fade" style={{ ["--d" as string]: "900ms" }}>
            {d.hero.note.split("\n").map((s, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {s}
              </Fragment>
            ))}
          </p>

          {/* "Hardworker" hiçbir yerde bölünmez; iki satır tek kelimenin
              tipografik kurgusudur, erişilebilir ad bitişik verilir. */}
          <h1 className="hw-hero__title" aria-label="Hardworker Construction">
            <span className="hw-hero__l1">
              <Split text="HARD" accent={0} />
            </span>
            <span className="hw-hero__sub hw-fade" lang="en" style={{ ["--d" as string]: "700ms" }}>
              Construction Ltd.
            </span>
            <span className="hw-hero__l2">
              <Split text="WORKER" delay={4} accent={0} />
            </span>
          </h1>

          <Asterisk className="hw-hero__star hw-fade" />

          <p className="hw-hero__claim hw-fade" style={{ ["--d" as string]: "1000ms" }}>
            <span>{d.hero.claimA}</span>
            <br />
            {d.hero.claimB}
            <br />
            <span>{d.hero.claimC}</span>
          </p>

          <div className="hw-hero__stats">
            <div className="hw-glass hw-fade" style={{ ["--d" as string]: "1100ms" }}>
              <strong>{stats.years}+</strong>
              <span>{d.hero.statYears}</span>
            </div>
            <div className="hw-glass hw-fade" style={{ ["--d" as string]: "1250ms" }}>
              <strong>{stats.units}</strong>
              <span>{d.hero.statUnits}</span>
            </div>
          </div>
        </div>

        <Bite>
          <a href="#projeler" className="hw-cta-pill">
            <span>{d.common.discoverProjects}</span>
            <i>
              <ArrowUpRight size={16} />
            </i>
          </a>
        </Bite>
      </section>

      {/* ====================================================== HAKKIMIZDA */}
      <section className="hw-about" id="hakkimizda">
        <div className="hw-wrap">
          <div className="hw-about__head">
            <h2 className="hw-crop" data-reveal>
              <span className="hw-crop__inner">{d.about.heading}</span>
            </h2>
            <span className="hw-about__lbl hw-about__lbl--a">{d.about.labelA}</span>
            <span className="hw-about__lbl hw-about__lbl--b">{d.about.labelB}</span>
            <div className="hw-badge" aria-hidden>
              <svg viewBox="0 0 120 120">
                <defs>
                  <path id="hw-circ" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
                </defs>
                <text>
                  <textPath href="#hw-circ">HARDWORKER • CONSTRUCTION • KIBRIS • </textPath>
                </text>
              </svg>
              <Asterisk />
            </div>
          </div>

          <Statement />

          <div className="hw-about__foot">
            <div className="hw-about__pics">
              <figure className="hw-pic" data-reveal>
                <Image src={SITE_IMG.aboutA} alt="Sunrise Platinium dış cephe" fill sizes="(max-width: 900px) 50vw, 22vw" />
              </figure>
              <figure className="hw-pic" data-reveal style={{ ["--d" as string]: "120ms" }}>
                <Image src={SITE_IMG.aboutB} alt="Luxera Salamis peyzaj alanı" fill sizes="(max-width: 900px) 50vw, 22vw" />
              </figure>
            </div>
            <p data-reveal style={{ ["--d" as string]: "160ms" }}>{d.about.textA}</p>
            <p data-reveal style={{ ["--d" as string]: "240ms" }}>{d.about.textB}</p>
          </div>
        </div>
      </section>

      {/* ======================================================== PROJELER */}
      <section className="hw-rail" id="projeler">
        <div className="hw-rail__sticky">
          <span className="hw-rail__ghost" aria-hidden>
            {d.nav.projects.toLocaleLowerCase(locale)}
          </span>

          <div className="hw-wrap hw-rail__head">
            <p className="hw-eyebrow" data-reveal>
              {d.projects.eyebrow}
            </p>
            <div data-reveal style={{ ["--d" as string]: "100ms" }}>
              <h2 className="hw-h2">
                {d.projects.headingA} <em>{d.projects.headingEmA}</em> {d.projects.headingB}
                <br />
                <em>{d.projects.headingEmB}</em> {d.projects.headingC}
              </h2>
              <p className="hw-lead">{d.projects.lead}</p>
            </div>
          </div>

          <div className="hw-rail__view">
            <div className="hw-rail__track">
              {projects.map((p, i) => (
                <Link
                  key={p.slug}
                  href={yol(`/projeler/${p.slug}`)}
                  className="hw-card"
                  data-cursor={d.common.explore}
                  style={{ ["--n" as string]: i }}
                >
                  <div className="hw-card__media">
                    {p.cover && (
                      <Image src={p.cover} alt={p.name} fill sizes="(max-width: 900px) 78vw, 30vw" />
                    )}
                    <div className="hw-card__tags">
                      <span className={p.status === "COMPLETED" ? "is-done" : ""}>{p.statusLabel}</span>
                      {p.types && <span>{p.types}</span>}
                    </div>
                    <span className="hw-card__num">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="hw-card__body">
                    <h3>{p.name}</h3>
                    <p>
                      {p.district}
                      {p.delivery && (
                        <>
                          <br />
                          {d.common.delivery} · {p.delivery}
                        </>
                      )}
                    </p>
                  </div>
                </Link>
              ))}
              <Link href={yol("/projeler")} className="hw-card hw-card--all" data-cursor={d.common.all}>
                <span className="hw-card__allin">
                  <span>{d.common.allProjects}</span>
                  <i>
                    <ArrowRight size={22} />
                  </i>
                </span>
              </Link>
            </div>
          </div>

          <div className="hw-wrap hw-rail__bar" aria-hidden>
            <span />
          </div>
        </div>
      </section>

      {/* =================================================== NEDEN BİZ */}
      <section className="hw-why">
        <div className="hw-why__frame">
          <div className="hw-why__bg" data-speed="-0.12">
            <Image src={SITE_IMG.why} alt="" fill sizes="100vw" />
          </div>
          <div className="hw-why__shade" />

          <span className="hw-slashes hw-why__slashes" aria-hidden>
            {"///"}
          </span>

          {/* "Hardworker" bölünmez: iri kurguda iki satır olarak dizilir,
              erişilebilir başlık tek parça okunur. */}
          <h2 className="hw-why__title" data-reveal aria-label={`${d.why.titleA} Hardworker`}>
            <span className="hw-why__w1" aria-hidden>{d.why.titleA}</span>
            <small aria-hidden>{d.why.titleSmall}</small>
            <span className="hw-why__w2" aria-hidden>hard</span>
            <span className="hw-why__w3" aria-hidden>worker</span>
          </h2>

          <div className="hw-why__cards">
            {d.values.map((v, i) => (
              <div
                key={v.title}
                className="hw-why__slot"
                data-speed={[0.06, -0.04, 0.1, -0.08, 0.03, -0.02][i]}
              >
                <article
                  className={`hw-vcard ${i === 2 ? "is-solid" : ""}`}
                  data-reveal
                  style={{ ["--d" as string]: `${i * 90}ms` }}
                >
                  <span className="hw-vcard__n">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{v.title}</h3>
                  <p>{v.text}</p>
                </article>
              </div>
            ))}
          </div>

          <p className="hw-why__foot">
            {d.why.foot.split("\n").map((s, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {s}
              </Fragment>
            ))}
          </p>
          <Image src="/brand/logo.png" alt="" width={40} height={46} className="hw-why__mark" aria-hidden />
        </div>
        <Bite>
          <a href="#vitrin" className="hw-mini-link">
            {d.common.highlights} <ArrowRight size={14} />
          </a>
        </Bite>
      </section>

      {/* ============================================================ VİTRİN */}
      <Spotlight projects={projects} />

      {/* =========================================================== YATIRIM */}
      <section className="hw-invest" id="yatirim">
        <div className="hw-invest__img" data-speed="-0.08">
          <Image src={SITE_IMG.invest} alt="" fill sizes="70vw" />
        </div>
        <div className="hw-wrap hw-invest__inner">
          <div className="hw-invest__head" data-reveal>
            <p className="hw-eyebrow hw-eyebrow--light">{d.invest.eyebrow}</p>
            <h2>
              {d.invest.heading.split("\n").map((s, i) => (
                <Fragment key={i}>
                  {i > 0 && <br />}
                  {s}
                </Fragment>
              ))}
            </h2>
            <Link href={yol("/neden-kibris")} className="hw-cta-pill hw-cta-pill--light">
              <span>{d.common.investmentGuide}</span>
              <i>
                <ArrowUpRight size={16} />
              </i>
            </Link>
          </div>
          <div className="hw-steps">
            {campaign.map((s, i) => (
              <div
                key={s.title}
                className="hw-step"
                data-reveal
                style={{ ["--d" as string]: `${i * 140}ms`, ["--s" as string]: i }}
              >
                <span className="hw-step__bar" />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================= İÇ MEKAN */}
      {interiors.length >= 4 && (
        <section className="hw-int">
          <span className="hw-int__ghost" data-xspeed="0.35" aria-hidden>
            {d.interiors.ghost}
          </span>
          <div className="hw-wrap hw-int__head">
            <p className="hw-eyebrow" data-reveal>
              {d.interiors.eyebrow}
            </p>
            <h2 className="hw-h2" data-reveal style={{ ["--d" as string]: "100ms" }}>
              {d.interiors.headingA} <em>{d.interiors.headingEm}</em> {d.interiors.headingB}
            </h2>
          </div>
          {[0, 1].map((row) => {
            const yarim = Math.ceil(interiors.length / 2);
            const dilim = interiors.slice(row * yarim, row * yarim + yarim);
            if (!dilim.length) return null;
            return (
              <div key={row} className={`hw-marquee ${row ? "is-rev" : ""}`}>
                <div className="hw-marquee__run">
                  {[...dilim, ...dilim].map((src, i) => (
                    <figure key={i} className="hw-marquee__item">
                      <Image src={src} alt="" fill sizes="(max-width: 900px) 60vw, 26vw" />
                    </figure>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* ========================================================= KAPANIŞ */}
      <section className="hw-end" id="iletisim">
        <div className="hw-wrap">
          <h2 className="hw-end__title">
            <span data-reveal className="hw-end__l1">
              {d.end.titleA}
            </span>
            <span
              data-reveal
              className="hw-end__l2"
              style={{ ["--d" as string]: "120ms", backgroundImage: `url("${SITE_IMG.clip}")` }}
            >
              {d.end.titleB}
            </span>
          </h2>

          <dl className="hw-stats">
            {[
              { v: stats.years, s: "+", l: d.end.statYears },
              { v: stats.projects, s: "", l: d.end.statProjects },
              { v: stats.units, s: "", l: d.end.statUnits },
            ].map((x, i) => (
              <div key={x.l} data-reveal style={{ ["--d" as string]: `${i * 90}ms` }}>
                <dt>
                  <Count to={x.v} suffix={x.s} />
                </dt>
                <dd>{x.l}</dd>
              </div>
            ))}
          </dl>

          <div className="hw-contact" data-reveal>
            <div>
              <p className="hw-eyebrow">{d.end.contactEyebrow}</p>
              <p className="hw-contact__big">
                {d.end.contactBig.split("\n").map((s, i) => (
                  <Fragment key={i}>
                    {i > 0 && <br />}
                    {s}
                  </Fragment>
                ))}
              </p>
            </div>
            <div className="hw-contact__acts">
              <Link href={yol("/iletisim")} className="hw-cta-pill">
                <span>{d.common.makeAppointment}</span>
                <i>
                  <ArrowUpRight size={16} />
                </i>
              </Link>
              <a href={`tel:${BRAND.phoneRaw}`} className="hw-line">
                <Phone size={16} /> {BRAND.phone}
              </a>
              <a href={`https://wa.me/${BRAND.whatsapp}`} target="_blank" rel="noreferrer" className="hw-line">
                <MessageCircle size={16} /> {d.common.whatsapp}
              </a>
              <a href={BRAND.mapsUrl} target="_blank" rel="noreferrer" className="hw-line">
                <MapPin size={16} /> {BRAND.address}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ==========================================================================
   Kaydırdıkça kelime kelime dolan büyük cümle (içinde hap görseller)
   ========================================================================== */

/** Cümle parçası: vurgulu kelime ya da araya giren hap görsel. */
type StatementToken = { w: string; a?: boolean } | { img: string };

function Statement() {
  const { d } = useSite();
  const tokenlar = d.statement as readonly StatementToken[];
  return (
    <p className="hw-statement" style={{ ["--n" as string]: tokenlar.length }}>
      {tokenlar.map((t, i) => (
        <Fragment key={i}>
          {"img" in t ? (
            <span className="hw-pill" style={{ ["--i" as string]: i }} aria-hidden>
              <Image src={SITE_IMG[t.img as keyof typeof SITE_IMG]} alt="" fill sizes="140px" />
            </span>
          ) : (
            <span className={`hw-w ${t.a ? "is-a" : ""}`} style={{ ["--i" as string]: i }}>
              {t.w}
            </span>
          )}{" "}
        </Fragment>
      ))}
      <span className="hw-slashes" aria-hidden>
        {"///"}
      </span>
    </p>
  );
}

/* ==========================================================================
   Çerçeveli proje vitrini (köşe braketli, otomatik dönen)
   ========================================================================== */

const SPOT_MS = 7000;

function Spotlight({ projects }: { projects: SiteProject[] }) {
  const { locale, d } = useSite();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const n = projects.length;

  useEffect(() => {
    if (paused || n < 2) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % n), SPOT_MS);
    return () => clearTimeout(t);
  }, [idx, paused, n, tick]);

  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      if (i === idx) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else v.pause();
    });
  }, [idx]);

  if (!n) return null;

  const go = (i: number) => {
    setIdx((i + n) % n);
    setTick((t) => t + 1);
  };
  const prev = projects[(idx - 1 + n) % n];
  const next = projects[(idx + 1) % n];
  const cur = projects[idx];

  return (
    <section className="hw-spot" id="vitrin">
      <div className="hw-wrap hw-spot__head">
        <div data-reveal>
          <p className="hw-eyebrow">{d.showcase.eyebrow}</p>
          <p className="hw-spot__intro">
            {d.showcase.intro} <em>&ldquo;{d.showcase.quote}&rdquo;</em>
          </p>
        </div>
        <ol className="hw-spot__tabs" data-reveal style={{ ["--d" as string]: "120ms" }}>
          {projects.map((p, i) => (
            <li key={p.slug}>
              <button
                type="button"
                onClick={() => go(i)}
                className={i === idx ? "is-on" : ""}
                aria-current={i === idx}
              >
                <span>{String(i + 1).padStart(2, "0")}</span> {p.name}
                <i
                  key={`${idx}-${tick}`}
                  style={{ animationDuration: `${SPOT_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                />
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="hw-spot__stage" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <button
          type="button"
          className="hw-side hw-side--l"
          onClick={() => go(idx - 1)}
          aria-label={`${d.common.previous}: ${prev.name}`}
        >
          {prev.cover && <Image src={prev.cover} alt="" fill sizes="25vw" />}
          <span>{prev.tagline}</span>
        </button>

        <div className="hw-frame" data-reveal>
          <span className="hw-frame__c hw-frame__c--tl" />
          <span className="hw-frame__c hw-frame__c--tr" />
          <span className="hw-frame__c hw-frame__c--bl" />
          <span className="hw-frame__c hw-frame__c--br" />
          <div className="hw-frame__in">
            {projects.map((p, i) => (
              <div key={p.slug} className={`hw-slide ${i === idx ? "is-on" : ""}`} aria-hidden={i !== idx}>
                {p.video ? (
                  <video
                    ref={(el) => {
                      vids.current[i] = el;
                    }}
                    muted
                    loop
                    playsInline
                    preload={i === 0 ? "auto" : "none"}
                    poster={p.poster ?? undefined}
                    src={p.video}
                  />
                ) : (
                  p.cover && <Image src={p.cover} alt={p.name} fill sizes="(max-width: 900px) 100vw, 60vw" />
                )}
                <div className="hw-slide__shade" />
                <h3 className="hw-slide__title">{p.short}</h3>
                <p className="hw-slide__tag">{p.tagline}</p>
                <span className="hw-slide__city">{p.district}</span>
                <span className="hw-slide__date">{p.delivery}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="hw-side hw-side--r"
          onClick={() => go(idx + 1)}
          aria-label={`${d.common.next}: ${next.name}`}
        >
          {next.cover && <Image src={next.cover} alt="" fill sizes="25vw" />}
          <span>{next.tagline}</span>
        </button>
      </div>

      <div className="hw-wrap hw-spot__info" key={cur.slug}>
        <p className="hw-spot__desc">{cur.description}</p>
        <ul className="hw-spot__feats">
          {cur.unitsLabel && <li>{cur.unitsLabel}</li>}
          {cur.features.slice(0, 3).map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <Link href={localePath(locale, `/projeler/${cur.slug}`)} className="hw-cta-pill">
          <span>{cur.name}</span>
          <i>
            <ArrowUpRight size={16} />
          </i>
        </Link>
      </div>
    </section>
  );
}
