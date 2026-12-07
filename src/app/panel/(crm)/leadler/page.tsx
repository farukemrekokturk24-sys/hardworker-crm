import { Plus, Download } from "lucide-react";
import { LeadsView } from "@/components/admin/leads-view";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/crm";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { can, BROKER_ROLES } from "@/lib/permissions";
import { leadKapsami, maskele } from "@/lib/lead-gizlilik";

export const metadata = { title: "Lead'ler" };

type SP = Promise<{ status?: string; q?: string; view?: string; assigned?: string }>;

export default async function LeadsPage({ searchParams }: { searchParams: SP }) {
  const user = await requireSession();
  const sp = await searchParams;

  const [leads, users, projects] = await Promise.all([
    prisma.lead.findMany({
      where: { deletedAt: null, ...leadKapsami(user) },
      include: {
        project: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
        referredBy: { select: { name: true, company: true } },
        _count: { select: { activities: true, appointments: true, views: true } },
      },
      orderBy: [{ lastActivityAt: "desc" }],
    }),
    prisma.user.findMany({
      where: { active: true, role: { notIn: [...BROKER_ROLES] } },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true },
      orderBy: { order: "asc" },
    }),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lead'ler"
        description={`${leads.length} kayıt · ${leads.filter((l) => l.status === "NEW").length} yeni`}
        actions={
          <>
            <Button href="/panel/disa-aktar?tur=leadler" variant="outline" size="sm">
              <Download size={14} /> Excel
            </Button>
            <Button href="/panel/leadler/yeni" size="sm">
              <Plus size={15} /> Yeni Lead
            </Button>
          </>
        }
      />

      <LeadsView
        leads={leads.map((raw) => {
          // Emlakçı müşterisinin kimliği sunucuda maskelenir; istemciye gitmez.
          const l = maskele(raw, user);
          return {
          id: l.id,
          refNo: l.refNo,
          no: l.no,
          gizli: l.gizli,
          brokerName: raw.referredBy ? raw.referredBy.company || raw.referredBy.name : null,
          name: l.name,
          phone: l.phone,
          email: l.email,
          country: l.country,
          source: l.source,
          status: l.status,
          temp: l.temp,
          score: l.score,
          budgetMin: l.budgetMin,
          budgetMax: l.budgetMax,
          purpose: l.purpose,
          createdAt: l.createdAt.toISOString(),
          lastActivityAt: l.lastActivityAt.toISOString(),
          projectName: l.project?.name ?? null,
          assignedToId: l.assignedToId,
          assignedToName: l.assignedTo?.name ?? null,
          activityCount: l._count.activities,
          appointmentCount: l._count.appointments,
          viewCount: l._count.views,
          };
        })}
        users={users}
        projects={projects}
        initialStatus={sp.status}
        initialQuery={sp.q}
        initialView={sp.view === "kanban" ? "kanban" : "list"}
        canAssign={can(user.role, "leads.assign")}
      />
    </div>
  );
}
