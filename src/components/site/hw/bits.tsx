"use client";


/**
 * Metni harflere böler; her harf sırayla aşağıdan yükselir. `accent`
 * verilen sıradaki harf marka mavisiyle yazılır (logodaki H ve W gibi).
 */
export function Split({
  text,
  delay = 0,
  accent,
}: {
  text: string;
  delay?: number;
  accent?: number;
}) {
  return (
    <span className="hw-split" aria-label={text}>
      {[...text].map((c, i) => (
        <span
          key={i}
          aria-hidden
          className={i === accent ? "hw-acc" : undefined}
          style={{ ["--i" as string]: i + delay }}
        >
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  );
}

/**
 * Rakam. Bilinçli olarak 0'dan saymaz: değer ilk andan itibaren doğru
 * görünür; bölümün kendisi açılma animasyonuyla gelir.
 */
export function Count({
  to,
  suffix = "",
  prefix = "",
}: {
  to: number;
  suffix?: string;
  prefix?: string;
}) {
  return (
    <span>
      {prefix}
      {to}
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
