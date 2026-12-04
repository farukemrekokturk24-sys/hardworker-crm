"use client";

import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, CartesianGrid,
} from "recharts";

/* ==========================================================================
   Panel grafikleri
   Tek renkli, sakin bir dil: ızgara çok soluk, eksen etiketleri küçük,
   süsleme yok. Renk yalnızca anlam taşıdığında kullanılır.
   ========================================================================== */

const INK = "#141414";
const MUTED = "#737373";
const GRID = "#ececea";

const axisStyle = { fontSize: 11, fill: MUTED };

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid #e8e8e5",
  boxShadow: "0 12px 32px -16px rgb(20 20 20 / 0.25)",
  fontSize: 12,
  padding: "6px 10px",
  color: INK,
};
const tooltipLabelStyle = { color: MUTED, fontSize: 11, marginBottom: 2 };

export function LeadTrendChart({
  data,
}: {
  data: { label: string; leads: number }[];
}) {
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="leadFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={INK} stopOpacity={0.1} />
              <stop offset="100%" stopColor={INK} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="label"
            tick={axisStyle}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            tick={axisStyle}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={32}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabelStyle}
            cursor={{ stroke: "#d6d6d0", strokeWidth: 1 }}
            formatter={(v) => [`${Number(v ?? 0)} lead`, ""]}
            labelFormatter={(l) => `${l} haftası`}
          />
          <Area
            type="monotone"
            dataKey="leads"
            stroke={INK}
            strokeWidth={1.75}
            fill="url(#leadFill)"
            dot={false}
            activeDot={{ r: 3, fill: INK, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Lead kaynakları — çok renkli halka yerine sıralı yatay çubuklar.
 * Okuması kolay: en çok getiren kaynak en üstte, pay yüzdesi sağda.
 */
export function SourceRankBars({
  data,
  max = 7,
}: {
  data: { name: string; value: number }[];
  max?: number;
}) {
  if (!data.length) {
    return (
      <p className="px-5 py-10 text-center text-sm text-muted">Henüz veri yok.</p>
    );
  }
  const sirali = [...data].sort((a, b) => b.value - a.value);
  const toplam = sirali.reduce((t, s) => t + s.value, 0) || 1;
  const enBuyuk = sirali[0].value || 1;
  const gosterilen = sirali.slice(0, max);
  const kalan = sirali.slice(max);
  const kalanToplam = kalan.reduce((t, s) => t + s.value, 0);

  const satir = (ad: string, deger: number, oran: number) => (
    <li key={ad} className="flex items-center gap-3">
      <span className="w-[42%] shrink-0 truncate text-[0.8125rem] text-ink-soft" title={ad}>
        {ad}
      </span>
      <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2">
        <span
          className="block h-full rounded-full bg-ink/70"
          style={{ width: `${Math.max(oran, 3)}%` }}
        />
      </span>
      <span className="w-14 shrink-0 text-right text-[0.8125rem] tabular-nums text-ink">
        {deger}
        <span className="ml-1 text-[0.6875rem] text-muted">
          %{Math.round((deger / toplam) * 100)}
        </span>
      </span>
    </li>
  );

  return (
    <ul className="space-y-2.5">
      {gosterilen.map((s) => satir(s.name, s.value, (s.value / enBuyuk) * 100))}
      {kalanToplam > 0 &&
        satir(`Diğer (${kalan.length})`, kalanToplam, (kalanToplam / enBuyuk) * 100)}
    </ul>
  );
}

export function StatusBarChart({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tick={axisStyle} tickLine={false} axisLine={false} />
          <YAxis tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} width={32} />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabelStyle}
            cursor={{ fill: "#f2f2f0" }}
          />
          <Bar dataKey="value" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueBarChart({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 6, left: 4, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tick={axisStyle} tickLine={false} axisLine={false} />
          <YAxis
            tick={axisStyle}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => `£${Math.round(v / 1000)}K`}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabelStyle}
            formatter={(v) => [`£${new Intl.NumberFormat("tr-TR").format(Number(v ?? 0))}`, "Tutar"]}
            cursor={{ fill: "#f2f2f0" }}
          />
          <Bar dataKey="value" fill="#3f7d5c" radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
