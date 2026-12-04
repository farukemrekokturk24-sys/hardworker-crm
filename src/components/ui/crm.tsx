import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ==========================================================================
   Panel bileşen seti
   Tüm yönetim sayfaları bu parçaları kullanır; böylece sayfalar arasında
   tek bir görsel dil olur. Yalnızca `.crm-theme` kapsamında kullanılır.
   ========================================================================== */

/* ----------------------------------------------------------- Sayfa başlığı */

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="crm-h1">{title}</h1>
        {description && (
          <p className="crm-sub mt-1 max-w-2xl text-pretty">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Araç çubuğu */

/** Arama, filtre ve görünüm anahtarlarının toplandığı tek satır. */
export function Toolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-[var(--r-card)] border border-border bg-surface p-2",
        className
      )}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------- Segment denetimi */

export function Segmented({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: string; label: ReactNode }[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("crm-seg", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          data-active={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Sayfa değiştiren (link tabanlı) segment denetimi. */
export function SegmentedLinks({
  options,
  active,
  className,
}: {
  options: { href: string; label: ReactNode; value: string }[];
  active: string;
  className?: string;
}) {
  return (
    <div className={cn("crm-seg", className)}>
      {options.map((o) => (
        <Link key={o.value} href={o.href} data-active={active === o.value}>
          {o.label}
        </Link>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- Sparkline */

/**
 * Küçük eğilim çizgisi. Yalnızca gerçek veriyle çağrılır; veri yoksa
 * hiçbir şey çizilmez (uydurma grafik üretilmez).
 */
export function Sparkline({
  points,
  className,
  width = 72,
  height = 24,
}: {
  points: number[];
  className?: string;
  width?: number;
  height?: number;
}) {
  if (points.length < 2) return null;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const aralik = max - min || 1;
  const adim = width / (points.length - 1);
  const d = points
    .map((p, i) => {
      const x = i * adim;
      const y = height - ((p - min) / aralik) * (height - 2) - 1;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={cn("shrink-0 overflow-visible", className)}
      aria-hidden
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------ Ölçüm kartı */

export function MetricCard({
  label,
  value,
  sub,
  trend,
  spark,
  href,
  className,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  trend?: { value: number; label?: string };
  spark?: number[];
  href?: string;
  className?: string;
}) {
  const govde = (
    <>
      <p className="crm-label">{label}</p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="crm-metric">{value}</p>
        {spark && spark.length > 1 && (
          <Sparkline points={spark} className="text-ink/25 mb-1" />
        )}
      </div>
      {(sub || trend) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
          {trend && (
            <span
              className={cn(
                "font-medium",
                trend.value >= 0 ? "text-[var(--ok)]" : "text-[var(--danger)]"
              )}
            >
              {trend.value >= 0 ? "+" : "−"}%{Math.abs(trend.value)}
              {trend.label && <span className="text-muted font-normal"> {trend.label}</span>}
            </span>
          )}
          {sub && <span>{sub}</span>}
        </p>
      )}
    </>
  );

  const sinif = cn(
    "card p-5 transition-colors",
    href && "hover:border-border-strong",
    className
  );

  return href ? (
    <Link href={href} className={cn(sinif, "block")}>
      {govde}
    </Link>
  ) : (
    <div className={sinif}>{govde}</div>
  );
}

/* ------------------------------------------------------------ Durum nokta */

const DURUM_TON: Record<string, string> = {
  ok: "bg-[var(--ok)]",
  warn: "bg-[var(--warn)]",
  danger: "bg-[var(--danger)]",
  info: "bg-[var(--info)]",
  neutral: "bg-border-strong",
};

/** Ölçülü durum etiketi — parlak dolgu yerine nokta + metin. */
export function StatusPill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: keyof typeof DURUM_TON;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-[0.1875rem] text-[0.6875rem] font-medium text-ink-soft whitespace-nowrap",
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", DURUM_TON[tone])} />
      {children}
    </span>
  );
}

/* ------------------------------------------------------------- İskeletler */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("crm-skel", className)} aria-hidden />;
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4" aria-label="Yükleniyor">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-11 w-full" />
      ))}
    </div>
  );
}

export function SkeletonMetrics({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-4 h-8 w-24" />
          <Skeleton className="mt-3 h-3 w-28" />
        </div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------- Bölüm başlığı */

export function SectionTitle({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="crm-h2">{title}</h2>
        {description && <p className="crm-sub mt-0.5">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
