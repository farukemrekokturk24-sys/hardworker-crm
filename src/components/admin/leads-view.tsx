"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Search, LayoutList, Columns3, Phone, Flame, ChevronDown,
  Eye, CalendarDays, MessageSquare, SlidersHorizontal, X,
} from "lucide-react";
import { Badge, EmptyState, Avatar, selectClass } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/crm";
import { updateLeadStatus, assignLead } from "@/app/panel/(crm)/actions";
import {
  LEAD_STATUSES, LEAD_STATUS_LABELS, LEAD_STATUS_COLORS, LEAD_SOURCE_LABELS,
  LEAD_TEMP_LABELS, LEAD_TEMP_TONE, LEAD_SOURCES,
} from "@/lib/constants";
import { prettyPhone, timeAgo, formatPrice, avatarTone, cn } from "@/lib/utils";
import { LeadKanban } from "./leads-kanban";
import { StatusReasonDialog } from "./status-reason";
import { STATUS_REASON_ASKED } from "@/lib/constants";

export type LeadRow = {
  id: string;
  refNo: string;
  /** Kısa lead numarası — "Lead 013" */
  no: number;
  /** Emlakçı müşterisi: kimlik sunucuda maskelendi (ad = "Lead 013", telefon boş) */
  gizli: boolean;
  /** Getiren acente */
  brokerName: string | null;
  name: string;
  phone: string;
  email: string | null;
  country: string | null;
  source: string;
  status: string;
  temp: string;
  score: number;
  budgetMin: number | null;
  budgetMax: number | null;
  purpose: string | null;
  createdAt: string;
  lastActivityAt: string;
  projectName: string | null;
  assignedToId: string | null;
  assignedToName: string | null;
  activityCount: number;
  appointmentCount: number;
  viewCount: number;
};

export function LeadsView({
  leads,
  users,
  projects,
  initialStatus,
  initialQuery,
  initialView,
  canAssign,
}: {
  leads: LeadRow[];
  users: { id: string; name: string; role: string }[];
  projects: { id: string; name: string }[];
  initialStatus?: string;
  initialQuery?: string;
  initialView: "list" | "kanban";
  canAssign: boolean;
}) {
  const [view, setView] = useState<"list" | "kanban">(initialView);
  const [q, setQ] = useState(initialQuery ?? "");
  const [status, setStatus] = useState(initialStatus ?? "ALL");
  const [temp, setTemp] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [assigned, setAssigned] = useState("ALL");
  const [showFilters, setShowFilters] = useState(false);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (status !== "ALL" && l.status !== status) return false;
      if (temp !== "ALL" && l.temp !== temp) return false;
      if (source !== "ALL" && l.source !== source) return false;
      if (assigned === "NONE" && l.assignedToId) return false;
      if (assigned !== "ALL" && assigned !== "NONE" && l.assignedToId !== assigned) return false;
      if (q) {
        const no = String(l.no).padStart(3, "0");
        const hay = `${l.name} ${l.phone} ${l.email ?? ""} ${l.refNo} ${no} ${l.projectName ?? ""} ${l.brokerName ?? ""}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [leads, status, temp, source, assigned, q]);

  // Etkin filtreler kullanıcıya tek tek gösterilir ve tek tıkla kaldırılır.
  const etkin: { id: string; label: string; temizle: () => void }[] = [];
  if (status !== "ALL")
    etkin.push({ id: "s", label: LEAD_STATUS_LABELS[status] ?? status, temizle: () => setStatus("ALL") });
  if (temp !== "ALL")
    etkin.push({ id: "t", label: LEAD_TEMP_LABELS[temp] ?? temp, temizle: () => setTemp("ALL") });
  if (source !== "ALL")
    etkin.push({ id: "k", label: LEAD_SOURCE_LABELS[source] ?? source, temizle: () => setSource("ALL") });
  if (assigned !== "ALL")
    etkin.push({
      id: "a",
      label: assigned === "NONE" ? "Atanmamış" : users.find((u) => u.id === assigned)?.name ?? "Sorumlu",
      temizle: () => setAssigned("ALL"),
    });

  const hepsiniTemizle = () => {
    setStatus("ALL"); setTemp("ALL"); setSource("ALL"); setAssigned("ALL");
  };

  return (
    <div className="space-y-3">
      {/* ——————————————————————————— Tek araç çubuğu */}
      <div className="rounded-[var(--r-card)] border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-2 p-2">
          <div className="relative min-w-[12rem] flex-1">
            <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="İsim, telefon, e-posta veya referans no ara..."
              aria-label="Lead ara"
              className="h-9 w-full rounded-lg bg-transparent pl-8 pr-2 text-[0.8125rem] text-ink outline-none placeholder:text-muted"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                aria-label="Aramayı temizle"
                className="absolute right-1.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-muted hover:text-ink"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[0.8125rem] font-medium transition-colors",
              showFilters || etkin.length
                ? "border-border-strong bg-surface-2 text-ink"
                : "border-border text-ink-soft hover:bg-surface-2"
            )}
          >
            <SlidersHorizontal size={14} />
            Filtre
            {etkin.length > 0 && (
              <span className="rounded bg-ink px-1 text-[0.625rem] font-semibold tabular-nums text-white">
                {etkin.length}
              </span>
            )}
          </button>

          <Segmented
            className="shrink-0"
            value={view}
            onChange={(v) => setView(v as "list" | "kanban")}
            options={[
              { value: "list", label: (<><LayoutList size={14} /><span className="hidden sm:inline">Liste</span></>) },
              { value: "kanban", label: (<><Columns3 size={14} /><span className="hidden sm:inline">Kanban</span></>) },
            ]}
          />
        </div>

        {showFilters && (
          <div className="anim-fade grid gap-2 border-t border-border p-2 sm:grid-cols-2 lg:grid-cols-4">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass} aria-label="Aşama">
              <option value="ALL">Tüm aşamalar</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
            <select value={temp} onChange={(e) => setTemp(e.target.value)} className={selectClass} aria-label="Sıcaklık">
              <option value="ALL">Tüm sıcaklıklar</option>
              {Object.entries(LEAD_TEMP_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <select value={source} onChange={(e) => setSource(e.target.value)} className={selectClass} aria-label="Kaynak">
              <option value="ALL">Tüm kaynaklar</option>
              {LEAD_SOURCES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
            <select value={assigned} onChange={(e) => setAssigned(e.target.value)} className={selectClass} aria-label="Sorumlu">
              <option value="ALL">Tüm sorumlular</option>
              <option value="NONE">Atanmamış</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ——————————————————————————— Etkin filtreler + sayaç */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[0.8125rem] text-muted">
          <span className="font-medium tabular-nums text-ink">{filtered.length}</span> lead
        </p>
        {etkin.map((f) => (
          <button
            key={f.id}
            onClick={f.temizle}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-[0.1875rem] text-[0.6875rem] font-medium text-ink-soft transition-colors hover:border-border-strong hover:text-ink"
          >
            {f.label}
            <X size={11} />
          </button>
        ))}
        {etkin.length > 1 && (
          <button
            onClick={hepsiniTemizle}
            className="text-[0.6875rem] font-medium text-muted transition-colors hover:text-ink"
          >
            Hepsini temizle
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Search size={20} />}
            title="Sonuç bulunamadı"
            description="Arama veya filtreleri değiştirerek tekrar deneyin."
          />
        </div>
      ) : view === "list" ? (
        <LeadList leads={filtered} users={users} canAssign={canAssign} />
      ) : (
        <LeadKanban leads={filtered} />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Liste */

function LeadList({
  leads,
  users,
  canAssign,
}: {
  leads: LeadRow[];
  users: { id: string; name: string }[];
  canAssign: boolean;
}) {
  return (
    <>
      {/* Masaüstü tablosu — dikey ayraç yok, satır aralığı rahat */}
      <div className="card hidden overflow-hidden lg:block">
        <div className="crm-scroll-x thin-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="pl-5">Lead</th>
                <th>Kaynak</th>
                <th>Proje</th>
                <th className="text-right">Bütçe</th>
                <th>Aşama</th>
                <th>Sorumlu</th>
                <th className="text-right">Etkileşim</th>
                <th className="pr-5 text-right">Son hareket</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td className="pl-5">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={l.name} size="sm" tone={avatarTone(l.id)} className="h-8 w-8" />
                      <div className="min-w-0">
                        <Link
                          href={`/panel/leadler/${l.id}`}
                          className="flex items-center gap-1.5 truncate text-[0.875rem] font-medium text-ink hover:underline"
                        >
                          <span className="truncate">{l.name}</span>
                          {l.temp === "HOT" && (
                            <Flame size={12} className="shrink-0 text-[var(--danger)]" />
                          )}
                        </Link>
                        {l.gizli ? (
                          <span className="block whitespace-nowrap text-xs text-muted">
                            Emlakçı müşterisi{l.brokerName ? ` · ${l.brokerName}` : ""}
                          </span>
                        ) : (
                          <a
                            href={`tel:${l.phone}`}
                            className="block whitespace-nowrap text-xs tabular-nums text-muted transition-colors hover:text-ink"
                          >
                            {prettyPhone(l.phone)}
                          </a>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="block max-w-[9rem] truncate">
                      {LEAD_SOURCE_LABELS[l.source] ?? l.source}
                    </span>
                    {l.country && (
                      <span className="block truncate text-[0.6875rem] text-muted">{l.country}</span>
                    )}
                  </td>
                  <td>
                    <span className="block max-w-[10rem] truncate" title={l.projectName ?? undefined}>
                      {l.projectName ?? "—"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-right tabular-nums">
                    {l.budgetMax ? formatPrice(l.budgetMax) : "—"}
                  </td>
                  <td>
                    <StatusSelect leadId={l.id} value={l.status} />
                  </td>
                  <td>
                    {canAssign ? (
                      <AssignSelect leadId={l.id} value={l.assignedToId} users={users} />
                    ) : (
                      <span className="block max-w-[9rem] truncate">{l.assignedToName ?? "—"}</span>
                    )}
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-2 text-muted">
                      <span className="inline-flex items-center gap-1 text-[0.75rem] tabular-nums" title="Aktivite">
                        <MessageSquare size={12} /> {l.activityCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[0.75rem] tabular-nums" title="Randevu">
                        <CalendarDays size={12} /> {l.appointmentCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[0.75rem] tabular-nums" title="Sitede görüntüleme">
                        <Eye size={12} /> {l.viewCount}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap pr-5 text-right text-[0.75rem] text-muted">
                    {timeAgo(l.lastActivityAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobil kartları */}
      <ul className="space-y-2 lg:hidden">
        {leads.map((l) => (
          <li key={l.id} className="card p-4">
            <div className="flex items-start gap-3">
              <Avatar name={l.name} size="sm" tone={avatarTone(l.id)} className="h-9 w-9" />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/panel/leadler/${l.id}`}
                  className="flex items-center gap-1.5 text-sm font-medium text-ink"
                >
                  <span className="truncate">{l.name}</span>
                  {l.temp === "HOT" && <Flame size={12} className="shrink-0 text-[var(--danger)]" />}
                </Link>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {l.gizli
                    ? `Emlakçı müşterisi${l.brokerName ? ` · ${l.brokerName}` : ""}`
                    : prettyPhone(l.phone)}
                  {l.projectName && ` · ${l.projectName}`}
                </p>
              </div>
              {!l.gizli && (
                <a
                  href={`tel:${l.phone}`}
                  aria-label={`${l.name} numarasını ara`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border text-ink-soft"
                >
                  <Phone size={15} />
                </a>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-[0.1875rem] text-[0.6875rem] font-medium text-ink-soft">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: LEAD_STATUS_COLORS[l.status] }}
                />
                {LEAD_STATUS_LABELS[l.status]}
              </span>
              <Badge tone={LEAD_TEMP_TONE[l.temp]}>{LEAD_TEMP_LABELS[l.temp]}</Badge>
              <span className="ml-auto text-[0.6875rem] text-muted">
                {timeAgo(l.lastActivityAt)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/* --------------------------------------------------------------- Seçici */

/** Aşama seçici — zemin nötr, renk yalnızca küçük noktada. */
function StatusSelect({ leadId, value }: { leadId: string; value: string }) {
  const [pending, start] = useTransition();
  const [v, setV] = useState(value);
  // Pasif / Olumsuz ve Kaybedildi için önce neden sorulur.
  const [soru, setSoru] = useState<string | null>(null);

  return (
    <>
    {soru && (
      <StatusReasonDialog
        status={soru}
        onCancel={() => setSoru(null)}
        onConfirm={async (note) => {
          const r = await updateLeadStatus(leadId, soru, note);
          if (r?.error) return r.error;
          setV(soru);
          setSoru(null);
          return null;
        }}
      />
    )}
    <div className="relative inline-flex items-center">
      <span
        className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full"
        style={{ background: LEAD_STATUS_COLORS[v] }}
      />
      <select
        value={v}
        disabled={pending}
        aria-label="Aşama"
        onChange={(e) => {
          const next = e.target.value;
          if ((STATUS_REASON_ASKED as readonly string[]).includes(next)) {
            setSoru(next);
            return;
          }
          setV(next);
          start(() => { updateLeadStatus(leadId, next); });
        }}
        className="h-7 cursor-pointer appearance-none rounded-md border border-border bg-surface pl-5 pr-5 text-[0.6875rem] font-medium text-ink-soft transition-colors hover:border-border-strong focus:border-ink focus:outline-none disabled:opacity-60"
      >
        {LEAD_STATUSES.map((s) => (
          <option key={s.key} value={s.key}>{s.label}</option>
        ))}
      </select>
      <ChevronDown size={10} className="pointer-events-none absolute right-1.5 text-muted" />
    </div>
    </>
  );
}

function AssignSelect({
  leadId,
  value,
  users,
}: {
  leadId: string;
  value: string | null;
  users: { id: string; name: string }[];
}) {
  const [pending, start] = useTransition();
  const [v, setV] = useState(value ?? "");

  return (
    <select
      value={v}
      disabled={pending}
      aria-label="Sorumlu danışman"
      onChange={(e) => {
        const next = e.target.value;
        setV(next);
        start(() => { assignLead(leadId, next || null); });
      }}
      className="h-7 max-w-[9rem] rounded-md border border-border bg-surface px-1.5 text-[0.75rem] text-ink-soft transition-colors hover:border-border-strong focus:border-ink focus:outline-none disabled:opacity-60"
    >
      <option value="">Atanmadı</option>
      {users.map((u) => (
        <option key={u.id} value={u.id}>{u.name}</option>
      ))}
    </select>
  );
}
