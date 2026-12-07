import { Users, Link2, TrendingUp, Clock } from "lucide-react";
import { StatCard } from "@/components/ui/primitives";
import { BrokerDashboard } from "@/components/broker/dashboard";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { ekipIdleri } from "@/lib/lead-gizlilik";
import { siteAdresi } from "@/lib/hesaplar";
import { CLOSED_STATUSES } from "@/lib/constants";

export const dynamic = "force-dynamic";

/** Onay listesi son 60 günü gösterir. */
function gunOnce(gun: number) {
  return new Date(Date.now() - gun * 86400000);
}

export default async function BrokerHome() {
  const user = await requireSession();
  const owner = user.role === "BROKER_OWNER";
  // Ana hesap ekibinin tamamını, tekil emlakçı ve alt kullanıcı yalnızca kendini görür.
  const ekip = await ekipIdleri(user);

  const [leads, projects, links, pending, team, me] = await Promise.all([
    prisma.lead.findMany({
      where: { referredById: { in: ekip }, deletedAt: null },
      include: {
        project: { select: { name: true, slug: true } },
        referredBy: { select: { id: true, name: true } },
        notes: { orderBy: { createdAt: "desc" }, take: 1 },
        deals: {
          where: { status: { not: "CANCELLED" } },
          select: { refNo: true, status: true },
          take: 1,
        },
      },
      orderBy: { lastActivityAt: "desc" },
    }),
    prisma.project.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      select: {
        id: true, slug: true, name: true, district: true, city: true,
        coverImage: true, deliveryLabel: true, status: true,
        units: { select: { status: true } },
      },
    }),
    prisma.shareLink.findMany({
      where: { userId: user.uid },
      include: { project: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
    // Onaya düşen kayıtlar: ekleyen yalnızca durumunu görür, kime ait olduğunu görmez.
    prisma.pendingLead.findMany({
      where: {
        OR: [{ createdById: { in: ekip } }, { createdById: null, referredById: { in: ekip } }],
        createdAt: { gte: gunOnce(60) },
      },
      select: {
        id: true, name: true, phone: true, status: true, createdAt: true, decidedAt: true,
        project: { select: { name: true } },
        createdBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    owner
      ? prisma.user.findMany({
          where: { parentBrokerId: user.uid },
          select: {
            id: true, name: true, email: true, phone: true, active: true,
            lastLogin: true, mustChangePassword: true, shareCode: true,
            shareLinks: { select: { clicks: true, dwellSeconds: true } },
            _count: { select: { referredLeads: { where: { deletedAt: null } } } },
          },
          orderBy: { name: "asc" },
        })
      : Promise.resolve(null),
    prisma.user.findUnique({
      where: { id: user.uid },
      select: { shareCode: true, company: true },
    }),
  ]);

  const siteUrl = siteAdresi();
  const won = leads.filter((l) => l.status === "WON").length;
  const active = leads.filter(
    (l) => !(CLOSED_STATUSES as readonly string[]).includes(l.status)
  ).length;
  const totalClicks = links.reduce((s, l) => s + l.clicks, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="crm-h1">Merhaba, {user.name.split(" ")[0]}</h1>
        <p className="crm-sub mt-1">
          {owner
            ? "Ekibinizi yönetin, müşterilerinizi ekleyin ve sunum linklerinizi takip edin."
            : "Müşterilerinizi ekleyin, proje sunum linkinizi paylaşın ve süreci buradan takip edin."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={owner ? "Ekibin müşterileri" : "Müşterilerim"}
          value={leads.length}
          icon={<Users size={20} />}
        />
        <StatCard label="Aktif Süreç" value={active} icon={<Clock size={20} />} tone="amber" />
        <StatCard label="Kazanılan" value={won} icon={<TrendingUp size={20} />} tone="emerald" />
        <StatCard
          label="Link Tıklaması"
          value={totalClicks}
          sub={`${links.length} sunum linki`}
          icon={<Link2 size={20} />}
          tone="violet"
        />
      </div>

      <BrokerDashboard
        siteUrl={siteUrl}
        loginUrl={`${siteUrl}/emlakci/giris`}
        shareCode={me?.shareCode ?? null}
        isOwner={owner}
        leads={leads.map((l) => ({
          id: l.id,
          no: l.no,
          refNo: l.refNo,
          name: l.name,
          phone: l.phone,
          email: l.email,
          status: l.status,
          temp: l.temp,
          createdAt: l.createdAt.toISOString(),
          lastActivityAt: l.lastActivityAt.toISOString(),
          projectName: l.project?.name ?? null,
          lastNote: l.notes[0]?.body ?? null,
          dealRef: l.deals[0]?.refNo ?? null,
          dealStatus: l.deals[0]?.status ?? null,
          // Ana hesap, müşteriyi ekibinden kimin getirdiğini görür.
          addedBy: owner && l.referredBy && l.referredBy.id !== user.uid ? l.referredBy.name : null,
        }))}
        pending={pending.map((p) => ({
          id: p.id,
          name: p.name,
          phone: p.phone,
          status: p.status,
          projectName: p.project?.name ?? null,
          addedBy: owner ? p.createdBy?.name ?? null : null,
          createdAt: p.createdAt.toISOString(),
        }))}
        team={
          team?.map((t) => ({
            id: t.id,
            name: t.name,
            email: t.email,
            phone: t.phone,
            active: t.active,
            lastLogin: t.lastLogin?.toISOString() ?? null,
            waitingFirstLogin: t.mustChangePassword,
            shareUrl: t.shareCode ? `${siteUrl}/projeler?ref=${t.shareCode}` : null,
            linkCount: t.shareLinks.length,
            clicks: t.shareLinks.reduce((s, l) => s + l.clicks, 0),
            dwellSeconds: t.shareLinks.reduce((s, l) => s + l.dwellSeconds, 0),
            leadCount: t._count.referredLeads,
          })) ?? null
        }
        projects={projects.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          location: [p.district, p.city].filter(Boolean).join(", "),
          coverImage: p.coverImage,
          deliveryLabel: p.deliveryLabel,
          status: p.status,
          availableUnits: p.units.filter((u) => u.status === "AVAILABLE").length,
          reservedUnits: p.units.filter((u) => u.status === "RESERVED").length,
          totalUnits: p.units.length,
        }))}
        links={links.map((l) => ({
          id: l.id,
          token: l.token,
          label: l.label,
          projectName: l.project?.name ?? null,
          projectSlug: l.project?.slug ?? null,
          clicks: l.clicks,
          dwellSeconds: l.dwellSeconds,
          createdAt: l.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
