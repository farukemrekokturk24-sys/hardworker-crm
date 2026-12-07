"use client";

import { Fragment, useMemo, useState } from "react";
import {
  Link2, MousePointerClick, Users, TrendingUp, ChevronDown, Search, Trophy, Plus, X,
} from "lucide-react";
import { Card, CardHeader, Badge, StatCard, EmptyState, Avatar, selectClass } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { BrokerAccountForm } from "@/components/admin/broker-account-form";
import { formatPrice, formatDateTime, timeAgo, avatarTone, pct, cn, sureKisa } from "@/lib/utils";

type LinkRow = {
  id: string; label: string | null;
  /** Ana hesapta linki paylaşan ekip üyesi */
  by: string | null;
  projectId: string | null; projectName: string | null;
  clicks: number; dwellSeconds: number; lastOpenedAt: string | null;
};

export type Activity = "AKTIF" | "AZ" | "UYUYOR" | "ILK_GIRIS" | "PASIF";

export type MemberRow = {
  id: string; name: string; email: string; active: boolean;
  lastLogin: string | null; waitingFirstLogin: boolean; activity: Activity;
  linkCount: number; clicks: number; dwellSeconds: number; leadCount: number; won: number;
};

export type BrokerRow = {
  id: string; name: string; company: string | null; email: string;
  phone: string | null; active: boolean;
  /** Tekil emlakçı, acente ana hesap ya da ana hesabı listede olmayan alt kullanıcı */
  kind: "SINGLE" | "OWNER" | "MEMBER";
  accountManagerName: string | null;
  introducedByName: string | null;
  lastLogin: string | null;
  activity: Activity;
  leadCount: number; won: number; lost: number; revenue: number;
  /** Ana hesapta: kendisi + alt kullanıcılar */
  members: MemberRow[];
  links: LinkRow[];
  byProject: { projectId: string; name: string; leads: number }[];
};

const AKTIFLIK: Record<Activity, { label: string; tone: string }> = {
  AKTIF: { label: "Aktif", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  AZ: { label: "Az aktif", tone: "bg-amber-50 text-amber-800 ring-amber-200" },
  UYUYOR: { label: "Uyuyor", tone: "bg-slate-100 text-slate-600 ring-slate-200" },
  ILK_GIRIS: { label: "İlk giriş bekleniyor", tone: "bg-sky-50 text-sky-700 ring-sky-200" },
  PASIF: { label: "Kapalı", tone: "bg-slate-100 text-slate-500 ring-slate-200" },
};

const TUR_ETIKET: Record<BrokerRow["kind"], string> = {
  SINGLE: "Tekil",
  OWNER: "Ana hesap",
  MEMBER: "Danışman",
};

export function BrokerPerformance({
  brokers,
  projects,
  canCreate,
  staffOptions,
  owners,
  fixedManager,
}: {
  brokers: BrokerRow[];
  projects: { id: string; name: string }[];
  canCreate: boolean;
  staffOptions: { id: string; name: string }[];
  owners: { id: string; name: string; company: string | null }[];
  fixedManager?: { id: string; name: string };
}) {
  const [q, setQ] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const ekleme = canCreate && (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={() => setAdding((v) => !v)} variant={adding ? "ghost" : "primary"}>
          {adding ? <X size={16} /> : <Plus size={16} />}
          {adding ? "Kapat" : "Emlakçı ekle"}
        </Button>
      </div>
      {adding && (
        <Card>
          <CardHeader
            title="Yeni emlakçı / acente"
            subtitle="Geçici şifre üretilir; giriş bilgilerini kopyalayıp emlakçıya iletin."
          />
          <div className="p-5 pt-0">
            <BrokerAccountForm
              key={formKey}
              staffOptions={staffOptions}
              owners={owners}
              fixedManager={fixedManager}
              onDone={() => {
                setAdding(false);
                setFormKey((k) => k + 1);
              }}
            />
          </div>
        </Card>
      )}
    </div>
  );

  const rows = useMemo(() => {
    return brokers
      .map((b) => {
        const links =
          projectFilter === "ALL"
            ? b.links
            : b.links.filter((l) => l.projectId === projectFilter);
        return {
          ...b,
          links,
          clicks: links.reduce((s, l) => s + l.clicks, 0),
          dwell: links.reduce((s, l) => s + l.dwellSeconds, 0),
          linkCount: links.length,
        };
      })
      .filter((b) => {
        if (projectFilter !== "ALL" && b.linkCount === 0) return false;
        if (!q) return true;
        return `${b.name} ${b.company ?? ""} ${b.email} ${b.members.map((m) => m.name).join(" ")}`
          .toLowerCase()
          .includes(q.toLowerCase());
      })
      .sort((a, b) => b.clicks - a.clicks || b.leadCount - a.leadCount);
  }, [brokers, q, projectFilter]);

  const totals = useMemo(
    () => ({
      brokers: rows.length,
      links: rows.reduce((s, b) => s + b.linkCount, 0),
      clicks: rows.reduce((s, b) => s + b.clicks, 0),
      dwell: rows.reduce((s, b) => s + b.dwell, 0),
      leads: rows.reduce((s, b) => s + b.leadCount, 0),
      revenue: rows.reduce((s, b) => s + b.revenue, 0),
    }),
    [rows]
  );

  if (brokers.length === 0) {
    return (
      <div className="space-y-5">
        {ekleme}
        <Card>
          <EmptyState
            icon={<Users size={22} />}
            title="Henüz emlakçı partner yok"
            description={
              canCreate
                ? "“Emlakçı ekle” ile ilk acenteyi açın."
                : "Acenteler eklendiğinde burada görünür."
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {ekleme}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Partner Acente" value={totals.brokers} icon={<Users size={20} />} />
        <StatCard
          label="Paylaşılan Link"
          value={totals.links}
          icon={<Link2 size={20} />}
          tone="violet"
        />
        <StatCard
          label="Toplam Açılma"
          value={totals.clicks}
          sub={totals.dwell ? `toplam okuma ${sureKisa(totals.dwell)}` : undefined}
          icon={<MousePointerClick size={20} />}
          tone="amber"
        />
        <StatCard
          label="Getirilen Ciro"
          value={formatPrice(totals.revenue)}
          sub={`${totals.leads} müşteri`}
          icon={<TrendingUp size={20} />}
          tone="emerald"
        />
      </div>

      <div className="flex flex-col gap-2 rounded-[var(--r-card)] border border-border bg-surface p-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Acente ara…"
            aria-label="Acente ara"
            className="h-9 w-full rounded-lg bg-transparent pl-8 pr-2 text-[0.8125rem] text-ink outline-none placeholder:text-muted"
          />
        </div>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          aria-label="Proje"
          className={cn(selectClass, "sm:max-w-[240px]")}
        >
          <option value="ALL">Tüm projeler</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden">
        <CardHeader
          title="Acente sıralaması"
          subtitle="Link açılma sayısına göre"
        />
        <div className="crm-scroll-x thin-scroll min-w-0">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-10"></th>
                <th>Acente</th>
                <th>Getiren</th>
                <th>Sorumlu</th>
                <th>Link</th>
                <th>Açılma</th>
                <th>Okuma süresi</th>
                <th>Müşteri</th>
                <th>Satış</th>
                <th>Son giriş</th>
                <th>Aktiflik</th>
                <th className="text-right">Ciro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b, i) => (
                // Fragment'e key gerekir; aksi hâlde React listede uyarı verir.
                <Fragment key={b.id}>
                  <tr
                    onClick={() => setOpen(open === b.id ? null : b.id)}
                    className={cn("cursor-pointer", !b.active && "opacity-60")}
                  >
                    <td>
                      {i < 3 && b.clicks > 0 ? (
                        <Trophy
                          size={15}
                          className={
                            i === 0 ? "text-amber-500" : i === 1 ? "text-slate-400" : "text-amber-700"
                          }
                        />
                      ) : (
                        <ChevronDown
                          size={15}
                          className={cn(
                            "text-muted transition-transform",
                            open === b.id && "rotate-180"
                          )}
                        />
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={b.name} size="sm" tone={avatarTone(b.id)} />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink truncate">
                            {b.company ?? b.name}
                            {b.kind !== "SINGLE" && (
                              <span className="ml-2 align-middle text-[0.6875rem] font-semibold text-brand">
                                {TUR_ETIKET[b.kind]}
                                {b.kind === "OWNER" && ` · ${b.members.length} kişi`}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {b.company ? b.name : b.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-[0.8125rem] text-ink-soft">
                      {b.introducedByName ?? <span className="text-muted text-xs">—</span>}
                    </td>
                    <td className="text-[0.8125rem]">
                      {b.accountManagerName ?? (
                        <span className="text-amber-600 font-medium text-xs">Atanmadı</span>
                      )}
                    </td>
                    <td className="num">{b.linkCount}</td>
                    <td>
                      <span className="num font-semibold text-ink">{b.clicks}</span>
                    </td>
                    <td className="text-[0.8125rem] text-ink-soft">{sureKisa(b.dwell)}</td>
                    <td className="num">{b.leadCount}</td>
                    <td>
                      <span className="num font-medium">{b.won}</span>
                      {b.leadCount > 0 && (
                        <span className="text-muted text-xs ml-1.5 num">
                          %{pct(b.won, b.leadCount)}
                        </span>
                      )}
                    </td>
                    <td className="text-[0.75rem] text-muted whitespace-nowrap">
                      {b.lastLogin ? timeAgo(b.lastLogin) : "Hiç"}
                    </td>
                    <td>
                      <Badge tone={AKTIFLIK[b.activity].tone}>{AKTIFLIK[b.activity].label}</Badge>
                    </td>
                    <td className="text-right num font-semibold">
                      {b.revenue > 0 ? formatPrice(b.revenue) : "—"}
                    </td>
                  </tr>

                  {open === b.id && (
                    <tr key={`${b.id}-detay`}>
                      <td colSpan={12} className="!p-0">
                        <div className="bg-surface-2/60 px-5 py-5 space-y-5">
                          {b.members.length > 0 && <TeamBreakdown members={b.members} ownerId={b.id} />}

                          {/* Link dökümü */}
                          <div>
                            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted mb-2.5">
                              Paylaşılan sunum linkleri
                            </p>
                            {b.links.length === 0 ? (
                              <p className="text-sm text-muted">Henüz link paylaşılmamış.</p>
                            ) : (
                              <ul className="space-y-1.5">
                                {b.links.map((l) => (
                                  <li
                                    key={l.id}
                                    className="flex flex-wrap items-center gap-3 rounded-lg bg-surface px-3.5 py-2.5 border border-border"
                                  >
                                    <span className="font-medium text-ink text-sm min-w-0 flex-1 truncate">
                                      {l.projectName ?? "Tüm projeler"}
                                      {l.label && (
                                        <span className="text-muted font-normal"> · {l.label}</span>
                                      )}
                                      {l.by && (
                                        <span className="text-muted font-normal"> · {l.by}</span>
                                      )}
                                    </span>
                                    <Badge tone="bg-brand-50 text-brand ring-brand/20">
                                      <span className="num">{l.clicks}</span> açılma
                                    </Badge>
                                    <span className="text-[0.6875rem] text-muted whitespace-nowrap">
                                      {l.lastOpenedAt
                                        ? `son: ${timeAgo(l.lastOpenedAt)}`
                                        : "hiç açılmadı"}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          {/* Proje bazlı müşteri dağılımı */}
                          {b.byProject.length > 0 && (
                            <div>
                              <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted mb-2.5">
                                Getirdiği müşterilerin projelere dağılımı
                              </p>
                              <ul className="space-y-2">
                                {b.byProject
                                  .sort((x, y) => y.leads - x.leads)
                                  .map((p) => (
                                    <li key={p.projectId} className="flex items-center gap-3">
                                      <span className="text-sm text-ink-soft w-44 shrink-0 truncate">
                                        {p.name}
                                      </span>
                                      <div className="flex-1 h-2 rounded-full bg-surface-3 overflow-hidden">
                                        <div
                                          className="h-full bg-brand rounded-full"
                                          style={{ width: `${pct(p.leads, b.leadCount)}%` }}
                                        />
                                      </div>
                                      <span className="num text-sm font-semibold text-ink w-8 text-right">
                                        {p.leads}
                                      </span>
                                    </li>
                                  ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/** Ana hesabın ekibi: kim kaç sunum yaptı, kaç müşteri getirdi, ne zaman girdi. */
function TeamBreakdown({ members, ownerId }: { members: MemberRow[]; ownerId: string }) {
  return (
    <div>
      <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted mb-2.5">
        Ekip — kim kaç sunum yaptı
      </p>
      <div className="crm-scroll-x thin-scroll min-w-0 rounded-lg border border-border bg-surface">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kişi</th>
              <th className="text-right">Link</th>
              <th className="text-right">Açılma</th>
              <th className="text-right">Okuma</th>
              <th className="text-right">Müşteri</th>
              <th className="text-right">Satış</th>
              <th>Son giriş</th>
              <th>Aktiflik</th>
            </tr>
          </thead>
          <tbody>
            {members
              .slice()
              .sort((a, b) => b.clicks - a.clicks || b.leadCount - a.leadCount)
              .map((m) => (
                <tr key={m.id} className={m.active ? undefined : "opacity-60"}>
                  <td>
                    <p className="font-medium text-ink">
                      {m.name}
                      {m.id === ownerId && (
                        <span className="ml-1.5 text-xs font-normal text-muted">(ana hesap)</span>
                      )}
                    </p>
                    <p className="text-xs text-muted">{m.email}</p>
                  </td>
                  <td className="text-right num">{m.linkCount}</td>
                  <td className="text-right num font-semibold text-ink">{m.clicks}</td>
                  <td className="text-right text-[0.8125rem] text-ink-soft">{sureKisa(m.dwellSeconds)}</td>
                  <td className="text-right num">{m.leadCount}</td>
                  <td className="text-right num">{m.won}</td>
                  <td className="text-[0.75rem] text-muted whitespace-nowrap">
                    {m.lastLogin ? formatDateTime(m.lastLogin) : "Hiç"}
                  </td>
                  <td>
                    <Badge tone={AKTIFLIK[m.activity].tone}>{AKTIFLIK[m.activity].label}</Badge>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
