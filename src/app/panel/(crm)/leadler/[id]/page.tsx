import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Phone, Mail, Globe, Building2, Eye,
  Calendar, Target, Wallet,
} from "lucide-react";
import { Card, Badge, Avatar } from "@/components/ui/primitives";
import { FollowUpCard } from "@/components/admin/follow-up-card";
import { LeadDetail } from "@/components/admin/lead-detail";
import { LeadDeleteControl } from "@/components/admin/lead-delete";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { can, isDirector, isBroker, BROKER_ROLES } from "@/lib/permissions";
import {
  leadKapsami, maskele, maskeliAd, notMetni, leadNo,
} from "@/lib/lead-gizlilik";
import {
  LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS, LEAD_STATUS_COLORS,
  LEAD_TEMP_LABELS, LEAD_TEMP_TONE, PURPOSE_LABELS,
} from "@/lib/constants";
import { prettyPhone, formatPrice, formatDate, avatarTone } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params) {
  const { id } = await params;
  const user = await requireSession();
  const lead = await prisma.lead.findUnique({
    where: { id },
    select: { name: true, no: true, referredById: true, createdById: true },
  });
  // Sekme başlığı da maskelenir.
  return { title: lead ? maskeliAd(lead, user) : "Lead" };
}

export default async function LeadDetailPage({ params }: Params) {
  const { id } = await params;
  const user = await requireSession();

  const [lead, users, projects] = await Promise.all([
    // Danışman yalnızca kapsamındaki lead'i açabilir; adresi elle yazsa da.
    prisma.lead.findFirst({
      where: { id, deletedAt: null, ...leadKapsami(user) },
      include: {
        project: { select: { id: true, name: true, slug: true } },
        unit: { select: { id: true, unitNo: true, type: true } },
        assignedTo: { select: { id: true, name: true } },
        referredBy: {
          select: {
            name: true, company: true, phone: true,
            accountManager: { select: { name: true } },
            parentBroker: { select: { name: true, company: true } },
          },
        },
        deleteRequestedBy: { select: { name: true } },
        notes: {
          include: { user: { select: { name: true, role: true } } },
          orderBy: { createdAt: "desc" },
        },
        activities: {
          include: { user: { select: { name: true, role: true } } },
          orderBy: { occurredAt: "desc" },
        },
        statusHistory: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
        appointments: {
          include: { project: { select: { name: true } }, user: { select: { name: true } } },
          orderBy: { startsAt: "desc" },
        },
        deals: {
          include: {
            unit: { select: { unitNo: true, type: true } },
            project: { select: { name: true } },
          },
        },
        tasks: { orderBy: { dueDate: "asc" } },
        views: {
          include: {
            project: { select: { name: true } },
            unit: { select: { unitNo: true, type: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    }),
    prisma.user.findMany({
      where: { active: true, role: { notIn: [...BROKER_ROLES] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        name: true,
        units: {
          where: { status: { in: ["AVAILABLE", "RESERVED"] } },
          select: { id: true, unitNo: true, type: true, price: true, status: true },
          orderBy: { order: "asc" },
        },
      },
      orderBy: { order: "asc" },
    }),
  ]);

  if (!lead) notFound();

  // Kimlik ve serbest metinler sunucuda maskelenir; istemciye gitmez.
  const m = maskele(lead, user);
  const acente = lead.referredBy
    ? lead.referredBy.parentBroker?.company || lead.referredBy.company || lead.referredBy.name
    : null;

  /** Not düşüldüğü andaki aşama — gizli emlakçı notlarında metin yerine gösterilir. */
  const asamaO = (t: Date) => {
    const once = lead.statusHistory.filter((h) => h.createdAt <= t);
    return once.length ? once[0].toStatus : lead.status;
  };

  return (
    <div className="space-y-5">
      <Link
        href="/panel/leadler"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft size={15} /> Lead listesine dön
      </Link>

      {/* Başlık kartı */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-5">
          <Avatar name={m.name} size="lg" tone={avatarTone(lead.id)} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="crm-h1">{m.name}</h1>
              <Badge tone={LEAD_TEMP_TONE[lead.temp]}>{LEAD_TEMP_LABELS[lead.temp]}</Badge>
              <Badge
                className="!ring-transparent"
                tone=""
                dot=""
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: LEAD_STATUS_COLORS[lead.status] }}
                />
                <span style={{ color: LEAD_STATUS_COLORS[lead.status] }}>
                  {LEAD_STATUS_LABELS[lead.status]}
                </span>
              </Badge>
            </div>

            <p className="text-sm text-muted mt-1.5 num">
              No. {leadNo(lead.no)} · {lead.refNo} · {formatDate(lead.createdAt)} tarihinde{" "}
              {LEAD_SOURCE_LABELS[lead.source] ?? lead.source} üzerinden geldi
              {acente && ` · ${acente}`}
            </p>

            {m.gizli ? (
              <p className="mt-4 rounded-xl bg-surface-2 px-3.5 py-3 text-sm text-ink-soft leading-relaxed max-w-xl">
                <strong className="text-ink">Emlakçı müşterisi.</strong> Müşterinin
                adı ve iletişim bilgileri {acente ?? "emlakçıda"} ve direktörde
                kalır. Bu kayıt için &quot;{m.name}&quot; numarasıyla emlakçıyla
                görüşün; aşamayı ve randevuları buradan takip edebilirsiniz.
              </p>
            ) : (
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-sm">
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex items-center gap-2 font-semibold text-ink hover:text-ink transition-colors"
              >
                <Phone size={15} className="text-brand" />
                <span className="num">{prettyPhone(lead.phone)}</span>
              </a>
              {lead.email && (
                <a
                  href={`mailto:${lead.email}`}
                  className="inline-flex items-center gap-2 text-ink-soft hover:text-ink transition-colors"
                >
                  <Mail size={15} className="text-muted" />
                  {lead.email}
                </a>
              )}
              {lead.country && (
                <span className="inline-flex items-center gap-2 text-ink-soft">
                  <Globe size={15} className="text-muted" />
                  {lead.country}
                </span>
              )}
            </div>
            )}
          </div>

          {!m.gizli && (
          <div className="shrink-0 flex sm:flex-col gap-2">
            <a
              href={`https://wa.me/${lead.phone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-[0.8125rem] font-medium text-ink-soft transition-colors hover:bg-surface-2"
            >
              WhatsApp
            </a>
            <a
              href={`tel:${lead.phone}`}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-ink px-3.5 text-[0.8125rem] font-medium text-white transition-colors hover:bg-black"
            >
              <Phone size={15} /> Ara
            </a>
          </div>
          )}
        </div>

        {/* Özet bilgiler */}
        <dl className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-6 pt-5 border-t border-border">
          <Info icon={<Building2 size={14} />} label="İlgilendiği proje" value={lead.project?.name ?? "—"} />
          <Info
            icon={<Wallet size={14} />}
            label="Bütçe"
            value={
              lead.budgetMax
                ? `${lead.budgetMin ? formatPrice(lead.budgetMin) + " – " : ""}${formatPrice(lead.budgetMax)}`
                : "—"
            }
          />
          <Info
            icon={<Target size={14} />}
            label="Amaç"
            value={lead.purpose ? PURPOSE_LABELS[lead.purpose] ?? lead.purpose : "—"}
          />
          <Info icon={<Eye size={14} />} label="Sitede görüntüleme" value={String(lead.views.length)} />
          <Info
            icon={<Calendar size={14} />}
            label="Lead puanı"
            value={`${lead.score} / 100`}
          />
        </dl>
      </Card>

      <FollowUpCard
        leadId={lead.id}
        followUpAt={lead.followUpAt?.toISOString() ?? null}
        followUpNote={lead.followUpNote}
        followUpDoneAt={lead.followUpDoneAt?.toISOString() ?? null}
      />

      <LeadDetail
        lead={{
          id: lead.id,
          name: m.name,
          status: lead.status,
          temp: lead.temp,
          assignedToId: lead.assignedToId,
          message: m.message,
          projectId: lead.projectId,
          utmSource: lead.utmSource,
          utmCampaign: lead.utmCampaign,
          referrer: lead.referrer,
        }}
        notes={lead.notes.map((n) => {
          const t = notMetni({ body: n.body, yazarRol: n.user?.role ?? null }, lead, user);
          return {
            id: n.id,
            body: t.body,
            gizli: t.gizli,
            stage: t.gizli ? asamaO(n.createdAt) : null,
            userName: n.user?.name ?? "Sistem",
            createdAt: n.createdAt.toISOString(),
          };
        })}
        activities={lead.activities.map((a) => ({
          id: a.id,
          type: a.type,
          title: a.title,
          // Gizli lead'de sistem/emlakçı kayıtlarının ayrıntısı müşteri mesajı
          // içerebilir; yalnızca ofis personelinin kendi yazdıkları görünür.
          detail:
            m.gizli && (!a.user || isBroker(a.user.role)) ? null : a.detail,
          outcome: a.outcome,
          userName: a.user?.name ?? "Sistem",
          occurredAt: a.occurredAt.toISOString(),
        }))}
        statusHistory={lead.statusHistory.map((h) => ({
          id: h.id,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: h.note,
          userName: h.user?.name ?? "Sistem",
          createdAt: h.createdAt.toISOString(),
        }))}
        appointments={lead.appointments.map((a) => ({
          id: a.id,
          type: a.type,
          status: a.status,
          startsAt: a.startsAt.toISOString(),
          location: a.location,
          notes: a.notes,
          projectName: a.project?.name ?? null,
          userName: a.user?.name ?? null,
        }))}
        deals={lead.deals.map((d) => ({
          id: d.id,
          refNo: d.refNo,
          status: d.status,
          agreedPrice: d.agreedPrice,
          currency: d.currency,
          unitLabel: `${d.project.name} · ${d.unit.unitNo} (${d.unit.type})`,
        }))}
        views={lead.views.map((v) => ({
          id: v.id,
          action: v.action,
          projectName: v.project?.name ?? null,
          unitLabel: v.unit ? `${v.unit.unitNo} · ${v.unit.type}` : null,
          createdAt: v.createdAt.toISOString(),
        }))}
        users={users}
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          units: p.units.map((u) => ({
            id: u.id,
            label: `${u.unitNo} · ${u.type}${u.price ? ` · ${formatPrice(u.price)}` : ""}`,
            price: u.price,
            status: u.status,
          })),
        }))}
        canAssign={can(user.role, "leads.assign")}
      />

      <LeadDeleteControl
        leadId={lead.id}
        director={isDirector(user.role)}
        request={
          lead.deleteRequestedAt
            ? {
                at: lead.deleteRequestedAt.toISOString(),
                by: lead.deleteRequestedBy?.name ?? null,
                reason: lead.deleteReason,
              }
            : null
        }
      />
    </div>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wider text-muted">
        <span className="text-brand">{icon}</span>
        {label}
      </dt>
      <dd className="font-semibold text-ink mt-1 text-sm">{value}</dd>
    </div>
  );
}
