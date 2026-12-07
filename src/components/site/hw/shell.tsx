"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HwNav } from "./nav";

/**
 * Sitenin paylaşılan kabuğu.
 *
 * `.hw` kapsayıcısı, ön yükleyici, kaydırma çubuğu, imleç baloncuğu,
 * görünüme girince açılma gözlemcisi ve tek rAF döngüsünde çalışan
 * kaydırma motoru burada. Motor ana sayfaya özel öğeleri (hero, cümle,
 * proje rayı) bulamazsa sessizce atlar; iç sayfalarda da aynı kabuk çalışır.
 */
export function HwShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  // Marka açılışı yalnızca ana sayfada; iç sayfalarda içerik hemen görünür.
  const preloader = /^\/(?:[a-z]{2})?\/?$/.test(pathname);
  const rootRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(!preloader);
  const [solid, setSolid] = useState(!preloader);
  const [pct, setPct] = useState(preloader ? 0 : 100);

  /* ---------------------------------------------------------- Ön yükleyici */
  useEffect(() => {
    if (!preloader) return;
    let raf = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      raf = requestAnimationFrame(() => {
        setPct(100);
        setReady(true);
      });
      return () => cancelAnimationFrame(raf);
    }
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min((t - t0) / 1150, 1);
      setPct(Math.round(100 * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
      else setTimeout(() => setReady(true), 120);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [preloader]);


  /* ------------------------------------------------ Görünüme girince açılma */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // threshold: 0 — viewport'tan uzun bloklarda oran tabanlı eşik hiç dolmaz.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" }
    );
    root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [children]);

  /* ------------------------------------------------- Kaydırma motoru (rAF) */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia("(min-width: 900px)");

    const hero = root.querySelector<HTMLElement>(".hw-hero");
    const statement = root.querySelector<HTMLElement>(".hw-statement");
    const rail = root.querySelector<HTMLElement>(".hw-rail");
    const track = root.querySelector<HTMLElement>(".hw-rail__track");
    const cards = Array.from(root.querySelectorAll<HTMLElement>(".hw-card"));
    const par = Array.from(root.querySelectorAll<HTMLElement>("[data-speed]"));
    const parX = Array.from(root.querySelectorAll<HTMLElement>("[data-xspeed]"));
    const esik = hero ? 0.7 : 0.04;

    let dist = 0;
    const measure = () => {
      if (rail && track) {
        if (wide.matches && !reduce) {
          dist = Math.max(0, track.scrollWidth - window.innerWidth);
          rail.style.height = `${window.innerHeight + dist}px`;
        } else {
          dist = 0;
          rail.style.height = "";
          track.style.transform = "";
        }
      }
    };

    let raf = 0;
    let last = -1;
    let lastW = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const y = window.scrollY;
      const vw = window.innerWidth;
      if (y === last && vw === lastW) return;
      last = y;
      lastW = vw;
      const vh = window.innerHeight;

      setSolid(y > vh * esik);
      const docH = document.documentElement.scrollHeight - vh;
      root.style.setProperty("--sp", String(docH > 0 ? y / docH : 0));

      if (reduce) return;

      if (hero) {
        const p = Math.min(Math.max(y / hero.offsetHeight, 0), 1);
        hero.style.setProperty("--hp", p.toFixed(4));
      }

      if (statement) {
        const r = statement.getBoundingClientRect();
        const p = (vh * 0.88 - r.top) / (r.height + vh * 0.35);
        statement.style.setProperty("--p", Math.min(Math.max(p, 0), 1).toFixed(4));
      }

      for (const el of par) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const s = parseFloat(el.dataset.speed || "0");
        const off = (r.top + r.height / 2 - vh / 2) * s;
        el.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
      }
      for (const el of parX) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const s = parseFloat(el.dataset.xspeed || "0");
        const off = (r.top + r.height / 2 - vh / 2) * s;
        el.style.transform = `translate3d(${off.toFixed(1)}px, 0, 0)`;
      }

      if (rail && track && dist > 0) {
        const r = rail.getBoundingClientRect();
        const p = Math.min(Math.max(-r.top / dist, 0), 1);
        track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px, 0, 0)`;
        rail.style.setProperty("--rp", p.toFixed(4));
      }
      if (rail) {
        for (const c of cards) {
          const r = c.getBoundingClientRect();
          const dd = Math.min(Math.abs(r.left + r.width / 2 - vw / 2) / vw, 1);
          c.style.setProperty("--k", (1 - dd * 0.1).toFixed(4));
        }
      }
    };

    measure();
    raf = requestAnimationFrame(frame);
    const onResize = () => {
      measure();
      last = -1;
    };
    window.addEventListener("resize", onResize);
    wide.addEventListener("change", onResize);
    // Görseller yüklenince ray genişliği değişebilir
    const t = setTimeout(onResize, 800);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      window.removeEventListener("resize", onResize);
      wide.removeEventListener("change", onResize);
    };
  }, [children]);

  /* --------------------------------------------- "İncele" imleç baloncuğu */
  const cursorRef = useRef<HTMLDivElement>(null);
  const [cursorLabel, setCursorLabel] = useState("");
  useEffect(() => {
    const el = cursorRef.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return;
    let x = -200,
      y = -200,
      tx = -200,
      ty = -200,
      raf = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor]");
      setCursorLabel(target ? target.dataset.cursor || "" : "");
    };
    const loop = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", move);
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={rootRef} className={`hw ${ready ? "is-ready" : ""}`} id="top">
      {preloader && (
        <div className={`hw-pre ${ready ? "is-done" : ""}`} aria-hidden>
          <div className="hw-pre__inner">
            <Image src="/brand/logo.png" alt="" width={52} height={60} className="hw-pre__logo" priority />
            <span className="hw-pre__word">hardworker</span>
            <span className="hw-pre__pct">{pct}</span>
          </div>
          <span className="hw-pre__bar" style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
      )}

      <span className="hw-progress" aria-hidden />

      <div ref={cursorRef} className={`hw-cursor ${cursorLabel ? "is-on" : ""}`} aria-hidden>
        <span>{cursorLabel}</span>
      </div>

      <HwNav solid={solid} />

      {children}
    </div>
  );
}
