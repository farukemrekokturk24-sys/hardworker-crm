import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { BrokerPerformance, type BrokerRow, type MemberRow } from "@/components/admin/broker-performance";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/crm";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { BROKER_ROLES, can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const user = await requireSession();
  return { title: user.role === "AGENT" ? "Acentelerim" : "Emlakçı Performansı" };
}

const GUN = 86400000;

/**
 * Aktiflik: son giriş, son link açılması ve son müşteri kaydından en
 * yenisine bakılır.
 */
function aktiflik(active: boolean, ilkGirisBekliyor: boolean, son: Date | null): BrokerRow["activity"] {
  if (!active) return "PASIF";
  if (ilkGirisBekliyor) return "ILK_GIRIS";
  if (!son) return "UYUYOR";
  const gun = (Date.now() - son.getTime()) / GUN;
  if (gun <= 14) return "AKTIF";
  if (gun <= 45) return "AZ";
  return "UYUYOR";
}

function enYeni(...tarihler: (Date | null | undefined)[]): Date | null {
  let s: Date | null = null;
  for (const t of tarihler) if (t && (!s || t > s)) s = t;
  return s;
}

export default async function BrokerPerformancePage() {
  const user = await requireSession();
  if (!can(user.role, "brokers") && !can(user.role, "reports")) redirect("/panel");
  const danisman = user.role === "AGENT";

  // Satış danışmanı yalnızca sorumlusu olduğu acenteleri (ve onların
  // ekiplerini) görür; yönetim tümünü görür.
  const brokers = await prisma.user.findMany({
    where: {
      role: { in: [...BROKER_ROLES] },
      ...(danisman
        ? {
            OR: [
              { accountManagerId: user.uid },
              { parentBroker: { accountManagerId: user.uid } },
            ],
          }
        : {}),
    },
    include: {
      accountManager: { select: { id: true, name: true } },
      introducedBy: { select: { id: true, name: true } },
      shareLinks: {
        include: { project: { select: { id: true, name: true } } },
        orderBy: { clicks: "desc" },
      },
      referredLeads: {
        where: { deletedAt: null },
        select: {
          id: true, status: true, createdAt: true,
          project: { select: { id: true, name: true } },
          deals: {
            where: { status: { not: "CANCELLED" } },
            select: { agreedPrice: true },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const [projects, staff] = await Promise.all([
    prisma.project.findMany({ select: { id: true, name: true }, orderBy: { order: "asc" } }),
    prisma.user.findMany({
      where: { active: true, role: { in: ["SUPER_ADMIN", "SALES_MANAGER", "AGENT"] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  type B = (typeof brokers)[number];

  const uye = (b: B): MemberRow => {
    const sonLink = b.shareLinks.reduce<Date | null>(
      (s, l) => enYeni(s, l.lastOpenedAt),
      null
    );
    const sonLead = b.referredLeads.reduce<Date | null>((s, l) => enYeni(s, l.createdAt), null);
    return {
      id: b.id,
      name: b.name,
      email: b.email,
      active: b.active,
      lastLogin: b.lastLogin?.toISOString() ?? null,
      waitingFirstLogin: b.mustChangePassword,
      activity: aktiflik(b.active, b.mustChangePassword, enYeni(b.lastLogin, sonLink, sonLead)),
      linkCount: b.shareLinks.length,
      clicks: b.shareLinks.reduce((s, l) => s + l.clicks, 0),
      dwellSeconds: b.shareLinks.reduce((s, l) => s + l.dwellSeconds, 0),
      leadCount: b.referredLeads.length,
      won: b.referredLeads.filter((l) => l.status === "WON").length,
    };
  };

  const ids = new Set(brokers.map((b) => b.id));
  const ekipler = new Map<string, B[]>();
  for (const b of brokers) {
    if (b.parentBrokerId && ids.has(b.parentBrokerId)) {
      ekipler.set(b.parentBrokerId, [...(ekipler.get(b.parentBrokerId) ?? []), b]);
    }
  }

  // Üst satırlar: tekil emlakçılar ve ana hesaplar. Alt kullanıcılar ana
  // hesabın altında açılır; ana hesabın sayıları ekibin toplamıdır.
  const rows: BrokerRow[] = brokers
    .filter((b) => !(b.parentBrokerId && ids.has(b.parentBrokerId)))
    .map((b) => {
      const ekip = ekipler.get(b.id) ?? [];
      const hepsi = [b, ...ekip];
      const leads = hepsi.flatMap((x) => x.referredLeads);
      const kendi = uye(b);
      const uyeler = ekip.map(uye);
      const son = enYeni(
        ...[kendi, ...uyeler].map((m) => (m.lastLogin ? new Date(m.lastLogin) : null)),
        ...hepsi.flatMap((x) => x.shareLinks.map((l) => l.lastOpenedAt)),
        ...leads.map((l) => l.createdAt)
      );
      const lastLogin = enYeni(...hepsi.map((x) => x.lastLogin));

      return {
        id: b.id,
        name: b.name,
        company: b.company,
        email: b.email,
        phone: b.phone,
        active: b.active,
        kind: b.role === "BROKER_OWNER" ? "OWNER" : b.parentBrokerId ? "MEMBER" : "SINGLE",
        accountManagerName: b.accountManager?.name ?? null,
        introducedByName: b.introducedBy?.name ?? null,
        lastLogin: lastLogin?.toISOString() ?? null,
        activity: aktiflik(b.active, b.mustChangePassword && !ekip.some((x) => x.lastLogin), son),
        leadCount: leads.length,
        won: leads.filter((l) => l.status === "WON").length,
        lost: leads.filter((l) => l.status === "LOST" || l.status === "PASSIVE").length,
        revenue: leads.reduce((s, l) => s + l.deals.reduce((x, d) => x + d.agreedPrice, 0), 0),
        members: b.role === "BROKER_OWNER" ? [kendi, ...uyeler] : [],
        links: hepsi.flatMap((x) =>
          x.shareLinks.map((l) => ({
            id: l.id,
            label: l.label,
            by: ekip.length > 0 ? x.name : null,
            projectId: l.project?.id ?? null,
            projectName: l.project?.name ?? null,
            clicks: l.clicks,
            dwellSeconds: l.dwellSeconds,
            lastOpenedAt: l.lastOpenedAt?.toISOString() ?? null,
          }))
        ),
        byProject: Object.values(
          leads.reduce<Record<string, { projectId: string; name: string; leads: number }>>(
            (acc, l) => {
              const key = l.project?.id ?? "none";
              acc[key] ??= { projectId: key, name: l.project?.name ?? "Belirtilmemiş", leads: 0 };
              acc[key].leads++;
              return acc;
            },
            {}
          )
        ),
      };
    });

  const owners = brokers
    .filter((b) => b.role === "BROKER_OWNER" && b.active)
    .map((b) => ({ id: b.id, name: b.name, company: b.company }));

  return (
    <div className="space-y-5">
      <PageHeader
        title={danisman ? "Acentelerim" : "Emlakçı Performansı"}
        description={
          danisman
            ? "Sorumlusu olduğunuz acenteler: müşterileri, satışları, son girişleri ve sunum linkleri."
            : "Partner acentelerin sunum linkleri, açılma sayıları, getirdikleri müşteriler ve aktiflikleri."
        }
        actions={
          <Button href="/panel/disa-aktar?tur=acenteler" variant="outline" size="sm">
            <Download size={14} /> Excel
          </Button>
        }
      />

      <BrokerPerformance
        projects={projects}
        brokers={rows}
        canCreate={can(user.role, "brokers.create")}
        staffOptions={staff}
        owners={owners}
        fixedManager={danisman ? { id: user.uid, name: user.name } : undefined}
      />
    </div>
  );
}
