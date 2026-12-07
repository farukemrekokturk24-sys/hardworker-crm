"use client";

import { useEffect, useRef, useState } from "react";

/** Metni harflere böler; her harf sırayla aşağıdan yükselir. */
export function Split({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <span className="hw-split" aria-label={text}>
      {[...text].map((c, i) => (
        <span key={i} aria-hidden style={{ ["--i" as string]: i + delay }}>
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  );
}

/** Görünüme girince sayan sayaç. */
export function Count({
  to,
  suffix = "",
  prefix = "",
}: {
  to: number;
  suffix?: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      raf = requestAnimationFrame(() => setV(to));
      return () => cancelAnimationFrame(raf);
    }
    // threshold: 0 — viewport'tan uzun bloklarda oran tabanlı eşik hiç dolmaz.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (t: number) => {
          const k = Math.min((t - t0) / 1600, 1);
          setV(Math.round(to * (1 - Math.pow(1 - k, 4))));
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);
  return (
    <span ref={ref}>
      {prefix}
      {v}
      {suffix}
    </span>
  );
}

/** Bölümün altından taşan çentik ("tab") şekli. */
export function Bite({
  children,
  tone = "page",
}: {
  children?: React.ReactNode;
  tone?: "page" | "tint";
}) {
  return (
    <div className={`hw-bite hw-bite--${tone}`}>
      <span className="hw-bite__side hw-bite__side--l" />
      <div className="hw-bite__tab">{children}</div>
      <span className="hw-bite__side hw-bite__side--r" />
    </div>
  );
}

export function Asterisk({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`hw-asterisk ${className}`} aria-hidden>
      {[0, 60, 120].map((r) => (
        <rect key={r} x="17" y="2" width="6" height="36" rx="3" transform={`rotate(${r} 20 20)`} />
      ))}
    </svg>
  );
}
