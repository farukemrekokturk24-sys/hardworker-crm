"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X, Phone, Check, Globe } from "lucide-react";
import { BRAND } from "@/lib/constants";
import {
  LOCALES,
  READY_LOCALES,
  LOCALE_LABELS,
  LOCALE_SHORT,
  localePath,
} from "@/lib/i18n";
import { useSite } from "./ctx";

/** Adresteki dil önekini atar, geri kalan yolu döndürür. */
function yolSadece(pathname: string): string {
  const parcalar = pathname.split("/");
  if ((LOCALES as readonly string[]).includes(parcalar[1])) {
    return "/" + parcalar.slice(2).join("/");
  }
  return pathname || "/";
}

export function HwNav({ solid }: { solid: boolean }) {
  const { locale, d } = useSite();
  const pathname = usePathname() || "/";
  const [menu, setMenu] = useState(false);
  const [lang, setLang] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  const nav = [
    { href: "/", label: d.nav.home },
    { href: "/projeler", label: d.nav.projects },
    { href: "/hakkimizda", label: d.nav.about },
    { href: "/neden-kibris", label: d.nav.whyCyprus },
    { href: "/iletisim", label: d.nav.contact },
  ];

  const temiz = yolSadece(pathname).replace(/\/$/, "") || "/";

  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menu]);

  useEffect(() => {
    if (!lang) return;
    const dis = (e: MouseEvent) => {
      if (!langRef.current?.contains(e.target as Node)) setLang(false);
    };
    document.addEventListener("mousedown", dis);
    return () => document.removeEventListener("mousedown", dis);
  }, [lang]);

  return (
    <>
      <header className={`hw-nav ${solid ? "is-solid" : ""}`}>
        <nav className="hw-nav__pill" aria-label={d.nav.mainMenu}>
          {nav.slice(0, 2).map((n) => (
            <Link
              key={n.href}
              href={localePath(locale, n.href)}
              className="hw-nav__link"
              aria-current={temiz === (n.href === "/" ? "/" : n.href) ? "page" : undefined}
            >
              {n.label}
            </Link>
          ))}
          <Link href={localePath(locale, "/")} className="hw-nav__logo" aria-label={d.nav.backToTop}>
            <Image src="/brand/logo.png" alt="Hardworker" width={28} height={32} />
          </Link>
          {nav.slice(2).map((n) => (
            <Link
              key={n.href}
              href={localePath(locale, n.href)}
              className="hw-nav__link"
              aria-current={temiz === n.href ? "page" : undefined}
            >
              {n.label}
            </Link>
          ))}

          {READY_LOCALES.length > 1 && (
          <div className="hw-lang" ref={langRef}>
            <button
              type="button"
              className="hw-lang__btn"
              onClick={() => setLang((v) => !v)}
              aria-expanded={lang}
              aria-label={d.nav.language}
            >
              <Globe size={13} />
              {LOCALE_SHORT[locale]}
            </button>
            {lang && (
              <ul className="hw-lang__list">
                {READY_LOCALES.map((l) => (
                  <li key={l}>
                    <Link
                      href={localePath(l, temiz)}
                      hrefLang={l}
                      lang={l}
                      onClick={() => setLang(false)}
                      className={l === locale ? "is-on" : ""}
                    >
                      <span>{LOCALE_LABELS[l]}</span>
                      {l === locale && <Check size={13} />}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          )}

          <button
            type="button"
            className="hw-nav__menu"
            onClick={() => setMenu(true)}
            aria-label={d.nav.openMenu}
          >
            <Menu size={20} />
          </button>
        </nav>
      </header>

      <div className={`hw-sheet ${menu ? "is-open" : ""}`} aria-hidden={!menu}>
        <button
          type="button"
          className="hw-sheet__close"
          onClick={() => setMenu(false)}
          aria-label={d.nav.closeMenu}
        >
          <X size={22} />
        </button>
        <ul>
          {nav.map((n, i) => (
            <li key={n.href} style={{ ["--i" as string]: i }}>
              <Link href={localePath(locale, n.href)} onClick={() => setMenu(false)}>
                <span>0{i + 1}</span>
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="hw-sheet__foot">
          <a href={`tel:${BRAND.phoneRaw}`} className="hw-sheet__phone">
            <Phone size={16} /> {BRAND.phone}
          </a>
          {READY_LOCALES.length > 1 && (
          <div className="hw-sheet__langs">
            {READY_LOCALES.map((l) => (
              <Link
                key={l}
                href={localePath(l, temiz)}
                hrefLang={l}
                lang={l}
                onClick={() => setMenu(false)}
                className={l === locale ? "is-on" : ""}
              >
                {LOCALE_SHORT[l]}
              </Link>
            ))}
          </div>
          )}
        </div>
      </div>
    </>
  );
}
