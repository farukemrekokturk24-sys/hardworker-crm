import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck, Trash2, GitCompareArrows } from "lucide-react";
import { Card, CardHeader, Badge, EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/crm";
import { PendingDecision, DeleteDecision } from "@/components/admin/approvals";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { isDirector } from "@/lib/permissions";
import { ESLESME_ETIKET } from "@/lib/leads";
import { leadEtiketi } from "@/lib/lead-gizlilik";
import { LEAD_STATUS_LABELS, LEAD_SOURCE_LABELS, ROLE_LABELS } from "@/lib/constants";
import { formatDateTime, prettyPhone, cn } from "@/lib/utils";

export const metadata = { title: "Onay Bekleyenler" };
export const dynamic = "force-dynamic";

type Kisi = { name: string; company: string | null; role: string } | null;

function kisiAdi(k: Kisi): string {
  if (!k) return "Site formu";
  return k.company ? `${k.name} · ${k.company}` : k.name;
}

/**
 * Direktör onay ekranı.
 *
 * 1. Çakışan kayıtlar: eski ve yeni kayıt yan yana — kim ekledi, ne zaman,
 *    hangi proje, neden eşleşti. Onaylanırsa ikinci kayıt ayrı lead olarak
 *    açılır (ör. "Kemal Bilgi 02"); ilk kayıt silinmez.
 * 2. Silme istekleri: danışman lead silemez, istek buraya düşer.
 */
export default async function OnaylarPage() {
  const user = await requireSession();
  if (!isDirector(user.role)) redirect("/panel");

  const kisi = { select: { name: true, company: true, role: true } } as const;

  const [bekleyenler, silmeler, sonKararlar] = await Promise.all([
    prisma.pendingLead.findMany({
      where: { status: "PENDING" },
      include: {
        project: { select: { name: true } },
        createdBy: kisi,
        referredBy: kisi,
        matchedLead: {
          include: {
            project: { select: { name: true } },
            referredBy: kisi,
            createdBy: kisi,
            assignedTo: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.lead.findMany({
      where: { deletedAt: null, deleteRequestedAt: { not: null } },
      include: {
        project: { select: { name: true } },
        deleteRequestedBy: { select: { name: true } },
        referredBy: kisi,
      },
      orderBy: { deleteRequestedAt: "asc" },
    }),
    prisma.pendingLead.findMany({
      where: { status: { not: "PENDING" } },
      include: { decidedBy: { select: { name: true } }, createdBy: kisi, referredBy: kisi },
      orderBy: { decidedAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Onay Bekleyenler"
        description="Aynı müşteri ikinci kez eklendiğinde kayıt buraya düşer; ekleyen kişi yalnızca “onaya düştü” bilgisini görür. Danışmanların silme istekleri de burada."
      />

      {/* ——————————————————————————— Çakışan kayıtlar */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <GitCompareArrows size={17} className="text-brand" /> Çakışan kayıtlar
            </span>
          }
          subtitle={`${bekleyenler.length} kayıt onay bekliyor`}
        />
        {bekleyenler.length === 0 ? (
          <EmptyState icon={<ShieldCheck size={22} />} title="Onay bekleyen kayıt yok" />
        ) : (
          <ul className="divide-y divide-border">
            {bekleyenler.map((p) => {
              const m = p.matchedLead;
              const ekleyen = p.createdBy ?? p.referredBy;
              return (
                <li key={p.id} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="bg-amber-50 text-amber-800 ring-amber-200">
                      {ESLESME_ETIKET[p.matchReason] ?? p.matchReason}
                    </Badge>
                    <span className="text-xs text-muted">
                      {formatDateTime(p.createdAt)} · {LEAD_SOURCE_LABELS[p.source] ?? p.source}
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <Taraf
                      baslik="Mevcut kayıt"
                      ton="mevcut"
                      ad={m ? m.name : "Kayıt silinmiş"}
                      telefon={m?.phone ?? null}
                      vurgu={p.matchReason}
                      satirlar={
                        m
                          ? [
                              ["Lead", `${leadEtiketi(m.no)} · ${m.refNo}`],
                              ["Aşama", LEAD_STATUS_LABELS[m.status] ?? m.status],
                              ["Proje", m.project?.name ?? "—"],
                              ["Getiren", m.referredBy ? kisiAdi(m.referredBy) : "Ofis / site"],
                              ["Ekleyen", m.createdBy ? kisiAdi(m.createdBy) : "—"],
                              ["Sorumlu", m.assignedTo?.name ?? "Atanmadı"],
                              ["Kayıt", formatDateTime(m.createdAt)],
                            ]
                          : []
                      }
                      href={m ? `/panel/leadler/${m.id}` : undefined}
                    />
                    <Taraf
                      baslik="Yeni eklenmek istenen"
                      ton="yeni"
                      ad={p.name}
                      telefon={p.phone}
                      vurgu={p.matchReason}
                      satirlar={[
                        ["Ekleyen", kisiAdi(ekleyen)],
                        ["Rol", ekleyen ? ROLE_LABELS[ekleyen.role] ?? ekleyen.role : "—"],
                        ["Getiren", p.referredBy ? kisiAdi(p.referredBy) : "—"],
                        ["Proje", p.project?.name ?? "—"],
                        ["E-posta", p.email ?? "—"],
                        ["Not", p.message ?? "—"],
                        ["Kayıt", formatDateTime(p.createdAt)],
                      ]}
                    />
                  </div>

                  <PendingDecision id={p.id} name={p.name} />
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* ——————————————————————————— Silme istekleri */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Trash2 size={17} className="text-brand" /> Silme istekleri
            </span>
          }
          subtitle="Danışmanlar lead'i direktör onayı olmadan silemez."
        />
        {silmeler.length === 0 ? (
          <EmptyState icon={<Trash2 size={22} />} title="Bekleyen silme isteği yok" />
        ) : (
          <ul className="divide-y divide-border">
            {silmeler.map((l) => (
              <li key={l.id} className="p-5 flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <Link href={`/panel/leadler/${l.id}`} className="font-semibold text-ink hover:underline">
                    {l.name}
                  </Link>
                  <span className="ml-2 text-xs text-muted num">
                    {leadEtiketi(l.no)} · {LEAD_STATUS_LABELS[l.status] ?? l.status}
                    {l.project && ` · ${l.project.name}`}
                    {l.referredBy && ` · ${kisiAdi(l.referredBy)}`}
                  </span>
                  <p className="text-sm text-ink-soft mt-1">
                    <strong className="text-ink">{l.deleteRequestedBy?.name ?? "—"}</strong>
                    {l.deleteRequestedAt && ` · ${formatDateTime(l.deleteRequestedAt)}`}
                    {l.deleteReason && ` — ${l.deleteReason}`}
                  </p>
                </div>
                <DeleteDecision leadId={l.id} label={leadEtiketi(l.no)} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {sonKararlar.length > 0 && (
        <Card>
          <CardHeader title="Son kararlar" />
          <ul className="divide-y divide-border">
            {sonKararlar.map((p) => (
              <li key={p.id} className="px-5 py-3 flex flex-wrap items-center gap-2 text-sm">
                <Badge
                  tone={
                    p.status === "APPROVED"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-slate-100 text-slate-600 ring-slate-200"
                  }
                >
                  {p.status === "APPROVED" ? "Onaylandı" : "Reddedildi"}
                </Badge>
                <span className="font-medium text-ink">{p.name}</span>
                <span className="text-muted">
                  {kisiAdi(p.createdBy ?? p.referredBy)}
                  {p.decidedBy && ` · karar: ${p.decidedBy.name}`}
                  {p.decidedAt && ` · ${formatDateTime(p.decidedAt)}`}
                </span>
                {p.resultLeadId && (
                  <Link href={`/panel/leadler/${p.resultLeadId}`} className="ml-auto text-xs font-semibold text-brand hover:underline">
                    Açılan kayıt →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Taraf({
  baslik,
  ton,
  ad,
  telefon,
  vurgu,
  satirlar,
  href,
}: {
  baslik: string;
  ton: "mevcut" | "yeni";
  ad: string;
  telefon: string | null;
  vurgu: string;
  satirlar: [string, string][];
  href?: string;
}) {
  const adEslesti = vurgu === "NAME" || vurgu === "BOTH";
  const telEslesti = vurgu === "PHONE" || vurgu === "BOTH";
  return (
    <div
      className={cn(
        "rounded-xl border p-4 min-w-0",
        ton === "yeni" ? "border-amber-200 bg-amber-50/40" : "border-border bg-surface-2/40"
      )}
    >
      <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted">{baslik}</p>
      <p className={cn("mt-1.5 font-semibold text-ink", adEslesti && "underline decoration-amber-400 decoration-2 underline-offset-4")}>
        {href ? <Link href={href} className="hover:text-brand">{ad}</Link> : ad}
      </p>
      {telefon && (
        <p className={cn("text-sm num text-ink-soft mt-0.5", telEslesti && "font-semibold text-ink")}>
          {prettyPhone(telefon)}
        </p>
      )}
      <dl className="mt-3 space-y-1.5 text-[0.8125rem]">
        {satirlar.map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-20 shrink-0 text-muted">{k}</dt>
            <dd className="min-w-0 break-words text-ink-soft">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

