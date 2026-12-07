import Link from "next/link";
import {
  Users, CalendarDays, CheckSquare, ArrowRight,
  Phone, Plus,
} from "lucide-react";
import { Card, CardHeader, Badge, EmptyState, Avatar } from "@/components/ui/primitives";
import { MetricCard, StatusPill } from "@/components/ui/crm";
import { Button } from "@/components/ui/button";
import { LeadTrendChart, SourceRankBars } from "@/components/admin/charts";
import { requireSession } from "@/lib/auth";
import { getDashboardData } from "@/lib/crm-queries";
import {
  LEAD_STATUS_LABELS, LEAD_SOURCE_LABELS, LEAD_TEMP_TONE,
  LEAD_TEMP_LABELS, APPOINTMENT_TYPE_LABELS,
} from "@/lib/constants";
import { formatPrice, formatDateTime, timeAgo, prettyPhone, avatarTone, cn } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireSession();
  const d = await getDashboardData(user);

  const firstName = user.name.split(" ")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Günaydın" : hour < 18 ? "İyi günler" : "İyi akşamlar";
  const bugun = new Intl.DateTimeFormat("tr-TR", {
    weekday: "long", day: "numeric", month: "long",
  }).format(new Date());

  // "Neye bakmalıyım?" satırı — yalnızca gerçekten bekleyen işler listelenir.
  const dikkat: { label: string; href: string; tone: "warn" | "danger" | "info" }[] = [];
  if (d.newLeads > 0)
    dikkat.push({ label: `${d.newLeads} yeni lead aranmadı`, href: "/panel/leadler?status=NEW", tone: "warn" });
  if (d.overdueTasks > 0)
    dikkat.push({ label: `${d.overdueTasks} gecikmiş görev`, href: "/panel/gorevler", tone: "danger" });
  if (d.todayAppointments.length > 0)
    dikkat.push({ label: `Bugün ${d.todayAppointments.length} randevu`, href: "/panel/randevular", tone: "info" });

  const haftalik = d.weekly.map((w) => w.leads);

  return (
    <div className="space-y-5">
      {/* ——————————————————————————————— Karşılama */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs text-muted">{bugun}</p>
          <h1 className="crm-h1 mt-1">
            {greeting}, {firstName}
          </h1>
          {dikkat.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {dikkat.map((x) => (
                <Link key={x.href} href={x.href} className="transition-opacity hover:opacity-70">
                  <StatusPill tone={x.tone}>{x.label}</StatusPill>
                </Link>
              ))}
            </div>
          ) : (
            <p className="crm-sub mt-1.5">Bekleyen iş yok. Her şey güncel.</p>
          )}
        </div>
        <Button href="/panel/leadler/yeni" size="sm" className="shrink-0">
          <Plus size={15} /> Yeni Lead
        </Button>
      </div>

      {/* ——————————————————————————————— Ölçümler */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Toplam lead"
          value={d.totalLeads}
          sub={`son 30 günde ${d.leadsLast30}`}
          trend={{ value: d.growth, label: "önceki 30 güne göre" }}
          spark={haftalik}
          href="/panel/leadler"
        />
        <MetricCard
          label="Sıcak lead"
          value={d.hotLeads}
          sub={`${d.newLeads} tanesi henüz aranmadı`}
          href="/panel/leadler?temp=HOT"
        />
        <MetricCard
          label="Satış hattı"
          value={formatPrice(d.pipelineValue)}
          sub={`kapanan ${formatPrice(d.closedValue)}`}
        />
        <MetricCard
          label="Dönüşüm"
          value={`%${d.conversion}`}
          sub={`${d.wonLeads} kazanıldı · ${d.lostLeads} kayıp/pasif`}
        />
      </div>

      {/* ——————————————————————————————— Envanter şeridi */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
          <div className="shrink-0">
            <p className="crm-label">Daire envanteri</p>
            <p className="crm-metric mt-1.5">{d.unitStats.total}</p>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex h-1.5 overflow-hidden rounded-full bg-surface-2">
              {[
                { n: d.unitStats.available, c: "bg-[var(--ok)]" },
                { n: d.unitStats.reserved, c: "bg-[var(--warn)]" },
                { n: d.unitStats.sold, c: "bg-[var(--danger)]" },
              ].map((s, i) => (
                <div
                  key={i}
                  className={s.c}
                  style={{ width: `${(s.n / Math.max(d.unitStats.total, 1)) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {[
                { label: "Satışta", n: d.unitStats.available, c: "bg-[var(--ok)]" },
                { label: "Rezerve", n: d.unitStats.reserved, c: "bg-[var(--warn)]" },
                { label: "Satıldı", n: d.unitStats.sold, c: "bg-[var(--danger)]" },
              ].map((s) => (
                <span key={s.label} className="inline-flex items-baseline gap-2">
                  <span className={cn("h-1.5 w-1.5 translate-y-[-2px] rounded-full", s.c)} />
                  <span className="text-[0.8125rem] text-muted">{s.label}</span>
                  <span className="text-sm font-medium tabular-nums text-ink">{s.n}</span>
                </span>
              ))}
            </div>
          </div>

          <Button href="/panel/daireler" variant="outline" size="sm" className="shrink-0 self-start lg:self-auto">
            Envanteri aç <ArrowRight size={14} />
          </Button>
        </div>
      </Card>

      {/* ——————————————————————————————— Grafikler */}
      <div className="grid gap-3 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Lead akışı"
            subtitle="Son 12 hafta"
            action={
              <span
                className={cn(
                  "text-[0.8125rem] font-medium tabular-nums",
                  d.growth >= 0 ? "text-[var(--ok)]" : "text-[var(--danger)]"
                )}
              >
                {d.growth >= 0 ? "+" : "−"}%{Math.abs(d.growth)}
              </span>
            }
          />
          <div className="p-4 pt-5">
            <LeadTrendChart data={d.weekly} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Lead kaynakları" subtitle="Tüm zamanlar" />
          <div className="p-5">
            <SourceRankBars
              data={d.bySource.map((s) => ({
                name: LEAD_SOURCE_LABELS[s.source] ?? s.source,
                value: s.count,
              }))}
            />
          </div>
        </Card>
      </div>

      {/* ——————————————————————————————— Liste bölümü */}
      <div className="grid gap-3 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Son gelen lead'ler"
            action={
              <Link
                href="/panel/leadler"
                className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-muted transition-colors hover:text-ink"
              >
                Tümü <ArrowRight size={13} />
              </Link>
            }
          />
          {d.recentLeads.length === 0 ? (
            <EmptyState icon={<Users size={20} />} title="Henüz lead yok" />
          ) : (
            <ul className="divide-y divide-border">
              {d.recentLeads.map((l) => (
                <li key={l.id}>
                  <Link
                    href={`/panel/leadler/${l.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2"
                  >
                    <Avatar name={l.name} size="sm" tone={avatarTone(l.id)} className="h-8 w-8" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.8125rem] font-medium text-ink">
                        {l.name}
                        <span className="ml-2 whitespace-nowrap text-xs font-normal tabular-nums text-muted">
                          {l.gizli ? "Emlakçı müşterisi" : prettyPhone(l.phone)}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {LEAD_SOURCE_LABELS[l.source] ?? l.source}
                        {l.project && ` · ${l.project.name}`}
                        {l.assignedTo ? ` · ${l.assignedTo.name}` : " · atanmadı"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone={LEAD_TEMP_TONE[l.temp]}>{LEAD_TEMP_LABELS[l.temp]}</Badge>
                      <span className="text-[0.6875rem] text-muted">{timeAgo(l.createdAt)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-3 lg:col-span-2">
          <Card>
            <CardHeader
              title="Yaklaşan randevular"
              action={
                <Link
                  href="/panel/randevular"
                  className="text-[0.8125rem] font-medium text-muted transition-colors hover:text-ink"
                >
                  Takvim
                </Link>
              }
            />
            {d.upcomingAppointments.length === 0 ? (
              <EmptyState icon={<CalendarDays size={20} />} title="Randevu yok" />
            ) : (
              <ul className="divide-y divide-border">
                {d.upcomingAppointments.map((a) => (
                  <li key={a.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/panel/leadler/${a.lead.id}`}
                          className="text-[0.8125rem] font-medium text-ink transition-colors hover:underline"
                        >
                          {a.lead.name}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {APPOINTMENT_TYPE_LABELS[a.type]}
                          {a.project && ` · ${a.project.name}`}
                        </p>
                        <p className="mt-1 text-[0.6875rem] tabular-nums text-ink-soft">
                          {formatDateTime(a.startsAt)}
                        </p>
                      </div>
                      {!a.lead.gizli && (
                        <a
                          href={`tel:${a.lead.phone}`}
                          aria-label={`${a.lead.name} numarasını ara`}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                        >
                          <Phone size={14} />
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Görevlerim"
              subtitle={d.overdueTasks > 0 ? `${d.overdueTasks} gecikmiş` : undefined}
              action={
                <Link
                  href="/panel/gorevler"
                  className="text-[0.8125rem] font-medium text-muted transition-colors hover:text-ink"
                >
                  Tümü
                </Link>
              }
            />
            {d.myTasks.length === 0 ? (
              <EmptyState icon={<CheckSquare size={20} />} title="Bekleyen görev yok" />
            ) : (
              <ul className="divide-y divide-border">
                {d.myTasks.slice(0, 5).map((t) => {
                  const gecikti = t.dueDate && t.dueDate < new Date();
                  return (
                    <li key={t.id} className="flex items-start gap-2.5 px-5 py-2.5">
                      <span
                        className={cn(
                          "mt-[0.4375rem] h-1.5 w-1.5 shrink-0 rounded-full",
                          gecikti ? "bg-[var(--danger)]" : "bg-border-strong"
                        )}
                      />
                      <div className="min-w-0">
                        <p className="text-[0.8125rem] leading-snug text-ink">{t.title}</p>
                        {t.dueDate && (
                          <p
                            className={cn(
                              "mt-0.5 text-[0.6875rem] tabular-nums",
                              gecikti ? "font-medium text-[var(--danger)]" : "text-muted"
                            )}
                          >
                            {formatDateTime(t.dueDate)}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* ——————————————————————————————— Satış hattı */}
      <Card>
        <CardHeader title="Satış hattı" subtitle="Lead aşamalarına göre dağılım" />
        <div className="crm-scroll-x">
          <div className="flex min-w-[42rem] divide-x divide-border">
            {Object.entries(LEAD_STATUS_LABELS).map(([key, label]) => {
              const count = d.byStatus.find((s) => s.status === key)?.count ?? 0;
              return (
                <Link
                  key={key}
                  href={`/panel/leadler?status=${key}`}
                  className="min-w-0 flex-1 px-4 py-4 transition-colors hover:bg-surface-2"
                >
                  <p className="text-xl font-semibold tabular-nums text-ink">{count}</p>
                  <p className="mt-1 truncate text-[0.6875rem] text-muted" title={label}>
                    {label}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
